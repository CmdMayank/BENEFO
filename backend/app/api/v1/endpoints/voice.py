import hashlib
import json
import logging
import uuid
from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple
from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.db import get_db_connection
from app.core.eligibility import compute_sha256, evaluate_scheme_eligibility
from app.core.llm import LLMPlan, plan_conversation_turn
from app.core.scheme_catalog_data import TRUSTED_GOVERNMENT_SCHEMES_REGISTRY

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/voice", tags=["voice"])


def resolve_user_id(current_user: Any) -> str:
    if hasattr(current_user, "id"):
        return str(current_user.id)
    if isinstance(current_user, dict):
        return str(current_user.get("sub") or current_user.get("id"))
    return str(current_user)



class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    language: Optional[str] = None
    conversationId: Optional[uuid.UUID] = None
    clientMessageId: uuid.UUID
    conversationVersion: Optional[int] = None


class ResetRequest(BaseModel):
    version: int


def calculate_age_from_dob(dob_str: Optional[str]) -> Optional[int]:
    if not dob_str:
        return None
    try:
        if isinstance(dob_str, str):
            dob = date.fromisoformat(dob_str)
        else:
            dob = dob_str
        today = date.today()
        return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
    except Exception:
        return None


def fetch_citizen_profile_dict(cur, user_id: str) -> Tuple[int, dict]:
    cur.execute("""
        SELECT profile_version, full_name, date_of_birth, gender, state,
               residence_type, annual_family_income, primary_occupation,
               land_holding_acres, has_cultivable_land, has_pucca_house,
               is_income_tax_payee, is_government_employee, bank_account_linked,
               social_category, marital_status
        FROM benefo.profiles
        WHERE user_id = %s;
    """, (user_id,))
    row = cur.fetchone()
    if not row:
        return 1, {}

    profile_version = row[0]
    pdict = {
        "fullName": row[1],
        "dateOfBirth": str(row[2]) if row[2] else None,
        "age": calculate_age_from_dob(row[2]),
        "gender": row[3],
        "state": row[4],
        "residenceType": row[5],
        "annualFamilyIncome": float(row[6]) if row[6] is not None else None,
        "primaryOccupation": row[7],
        "landHoldingAcres": float(row[8]) if row[8] is not None else None,
        "hasCultivableLand": row[9],
        "hasPuccaHouse": row[10],
        "isIncomeTaxPayee": row[11],
        "isGovernmentEmployee": row[12],
        "bankAccountLinked": row[13],
        "socialCategory": row[14],
        "maritalStatus": row[15],
    }
    return profile_version, pdict


@router.post("/chat")
async def voice_chat(
    payload: ChatRequest,
    current_user: Any = Depends(get_current_user),
    idempotency_key: Optional[uuid.UUID] = Header(None, alias="Idempotency-Key")
):
    user_id = resolve_user_id(current_user)
    conv_id = payload.conversationId
    client_msg_id = payload.clientMessageId
    req_message = payload.message.strip()
    req_lang = payload.language

    with get_db_connection(user_id=user_id) as conn:
        with conn.cursor() as cur:
            # 1. Deduplication / Idempotency check on clientMessageId
            cur.execute("""
                SELECT id, text_body, status, created_at
                FROM benefo.messages
                WHERE user_id = %s AND client_message_id = %s;
            """, (user_id, client_msg_id))
            existing_user_msg = cur.fetchone()
            if existing_user_msg:
                # If exact same client_message_id reuse with conflicting message -> 409
                if existing_user_msg[1] != req_message:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail={"code": "IDEMPOTENCY_CONFLICT", "message": "Reused clientMessageId with conflicting message body."}
                    )
                # If same message: replay prior bot reply
                cur.execute("""
                    SELECT id, text_body, language, created_at, grounding
                    FROM benefo.messages
                    WHERE user_id = %s AND reply_to_id = %s
                    LIMIT 1;
                """, (user_id, existing_user_msg[0]))
                prior_bot_msg = cur.fetchone()
                if prior_bot_msg:
                    grounding = prior_bot_msg[4] or {}
                    return {
                        "success": True,
                        "conversationId": str(conv_id) if conv_id else str(uuid.uuid4()),
                        "conversationVersion": payload.conversationVersion or 1,
                        "messageId": str(prior_bot_msg[0]),
                        "userMessageId": str(existing_user_msg[0]),
                        "clientMessageId": str(client_msg_id),
                        "text": prior_bot_msg[1],
                        "language": prior_bot_msg[2],
                        "timestamp": prior_bot_msg[3].isoformat(),
                        "matchedScheme": grounding.get("matchedScheme"),
                        "recommendations": grounding.get("recommendations", []),
                        "sources": grounding.get("sources", []),
                        "evaluation": grounding.get("evaluation"),
                        "missingProfileInformation": grounding.get("missingProfileInformation", []),
                        "suggestedProfileUpdates": grounding.get("suggestedProfileUpdates", []),
                    }

            # 2. Fetch profile and plan turn with LLM adapter
            profile_ver, citizen_profile = fetch_citizen_profile_dict(cur, user_id)
            plan: LLMPlan = await plan_conversation_turn(
                user_message=req_message,
                requested_language=req_lang,
                citizen_profile=citizen_profile
            )
            detected_lang = plan.detected_language

            # 3. Conversation resolution
            if conv_id:
                cur.execute("""
                    SELECT version, epoch, language, next_sequence
                    FROM benefo.conversations
                    WHERE id = %s AND user_id = %s;
                """, (conv_id, user_id))
                conv_row = cur.fetchone()
                if not conv_row:
                    raise HTTPException(
                        status_code=status.HTTP_404_NOT_FOUND,
                        detail={"code": "RESOURCE_NOT_FOUND", "message": "Conversation not found or not owned by user."}
                    )
                conv_version, conv_epoch, conv_lang, next_seq = conv_row
                if payload.conversationVersion is not None and payload.conversationVersion != conv_version:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail={"code": "VERSION_CONFLICT", "message": f"Conversation version conflict. Expected {conv_version}."}
                    )
            else:
                conv_id = uuid.uuid4()
                conv_version = 1
                conv_epoch = 1
                conv_lang = detected_lang
                next_seq = 1
                cur.execute("""
                    INSERT INTO benefo.conversations (
                        id, user_id, version, epoch, language, next_sequence, created_at, updated_at
                    ) VALUES (%s, %s, 1, 1, %s, 1, now(), now());
                """, (conv_id, user_id, conv_lang))

            # 4. Record operation for user message
            user_op_id = uuid.uuid4()
            msg_hash = compute_sha256(req_message)
            cur.execute("""
                INSERT INTO benefo.operation_requests (
                    id, user_id, operation, idempotency_key, client_message_id,
                    request_hash, status, response_status, completed_at, created_at
                ) VALUES (%s, %s, 'voice_chat_user', %s, %s, %s, 'completed', 200, now(), now());
            """, (user_op_id, user_id, idempotency_key or uuid.uuid4(), client_msg_id, msg_hash))

            # 5. Insert user message
            user_msg_id = uuid.uuid4()
            cur.execute("""
                INSERT INTO benefo.messages (
                    id, user_id, conversation_id, epoch, sequence, client_message_id,
                    sender, language, text_body, status, operation_id, created_at
                ) VALUES (
                    %s, %s, %s, %s, %s, %s,
                    'user', %s, %s, 'completed', %s, now()
                );
            """, (user_msg_id, user_id, conv_id, conv_epoch, next_seq, client_msg_id, detected_lang, req_message, user_op_id))

            matched_scheme_card = None
            evaluation = None
            recommendations = []
            sources = []
            missing_profile_info = []

            # 6. Scheme Matching & Deterministic Eligibility Verification
            if plan.target_scheme_id:
                # Find scheme definition
                scheme_def = next((s for s in TRUSTED_GOVERNMENT_SCHEMES_REGISTRY if s["public_id"] == plan.target_scheme_id), None)
                if scheme_def:
                    # Deterministic eligibility evaluation - engine makes the decision, never the LLM!
                    eval_res = evaluate_scheme_eligibility(
                        rules_json=scheme_def["rules"],
                        profile_dict=citizen_profile,
                        scheme_metadata=scheme_def
                    )
                    evaluation = eval_res
                    missing_profile_info = eval_res.get("missingFields", [])

                    matched_scheme_card = {
                        "id": scheme_def["public_id"],
                        "name": scheme_def["name"],
                        "sector": scheme_def["sector"],
                        "shortDescription": scheme_def["short_description"],
                        "financialBenefit": scheme_def["financial_benefit"],
                        "officialUrl": scheme_def["official_url"],
                        "schemeVersion": 1,
                        "contentLanguage": plan.detected_language,
                    }
                    sources = [{
                        "id": str(uuid.uuid4()),
                        "url": scheme_def["official_url"],
                        "title": scheme_def["source"]["name"],
                        "retrievedAt": datetime.now(timezone.utc).isoformat(),
                    }]

                    # Formulate speech-ready grounded reply
                    is_flagship_verified = scheme_def["public_id"] in ("pm-kisan", "ayushman-bharat", "pm-awas-gramin", "sukanya-samriddhi", "up-kisan-pension")
                    matched_scheme_card["isVerified"] = is_flagship_verified
                    matched_scheme_card["policyStatus"] = "verified" if is_flagship_verified else "provisional"

                    if not is_flagship_verified:
                        eval_res["status"] = "needs_information"
                        if plan.detected_language == "hi":
                            reply_text = (
                                f"कृपया ध्यान दें कि {scheme_def['name']} एक अनंतिम (provisional) योजना है जिसकी राजपत्र सत्यापन प्रक्रिया लंबित है। "
                                f"अंतिम पात्रता निर्णय केवल सत्यापित फ्लैगशिप योजनाओं के लिए दिया जा सकता है। कृपया आधिकारिक पोर्टल {scheme_def['official_url']} पर दिशानिर्देश देखें।"
                            )
                        else:
                            reply_text = (
                                f"Please note that {scheme_def['name']} is a provisional scheme awaiting official gazette verification. "
                                f"Definitive eligibility decisions are restricted to verified flagship policies. "
                                f"Please consult the official portal at {scheme_def['official_url']}."
                            )
                    elif plan.detected_language == "hi":
                        if eval_res["status"] == "eligible":
                            reply_text = (
                                f"आधिकारिक सरकारी नियमों के अनुसार, आप {scheme_def['name']} ({scheme_def['financial_benefit']}) के लिए पूरी तरह पात्र हैं। "
                                f"आवेदन करने के लिए आधिकारिक पोर्टल {scheme_def['official_url']} पर जाएं।"
                            )
                        elif eval_res["status"] == "needs_information":
                            conds = "; ".join(eval_res.get("missingConditions", [])[:2])
                            reply_text = (
                                f"{scheme_def['name']} के लिए आपकी पात्रता की पुष्टि हेतु हमें कुछ अतिरिक्त जानकारी चाहिए: {conds}। "
                                f"अधिक विवरण आधिकारिक पोर्टल {scheme_def['official_url']} पर देखें।"
                            )
                        else:
                            unmet = "; ".join(eval_res.get("unsatisfiedConditions", [])[:2])
                            reply_text = (
                                f"आधिकारिक नीति के अनुसार, आप वर्तमान में {scheme_def['name']} की शर्तों को पूरा नहीं करते हैं: {unmet}। "
                                f"आधिकारिक पोर्टल: {scheme_def['official_url']}"
                            )
                    else:
                        if eval_res["status"] == "eligible":
                            reply_text = (
                                f"Based on official government rules, you meet the eligibility criteria for {scheme_def['name']} ({scheme_def['financial_benefit']}). "
                                f"You can apply on the official portal at {scheme_def['official_url']}."
                            )
                        elif eval_res["status"] == "needs_information":
                            conds = "; ".join(eval_res.get("missingConditions", [])[:2])
                            reply_text = (
                                f"To confirm your eligibility for {scheme_def['name']}, we still need additional details: {conds}. "
                                f"Review guidelines on the official portal at {scheme_def['official_url']}."
                            )
                        else:
                            unmet = "; ".join(eval_res.get("unsatisfiedConditions", [])[:2])
                            reply_text = (
                                f"Based on official policy rules, you do not currently meet the criteria for {scheme_def['name']}: {unmet}. "
                                f"Official portal: {scheme_def['official_url']}."
                            )
                else:
                    reply_text = plan.direct_reply or "Could not locate the requested scheme in reviewed government records."
            elif plan.intent == "discover":
                # Provide top relevant schemes as recommendations
                top_schemes = TRUSTED_GOVERNMENT_SCHEMES_REGISTRY[:3]
                recommendations = [
                    {
                        "id": s["public_id"],
                        "name": s["name"],
                        "sector": s["sector"],
                        "shortDescription": s["short_description"],
                        "financialBenefit": s["financial_benefit"],
                        "officialUrl": s["official_url"],
                        "schemeVersion": 1,
                        "contentLanguage": plan.detected_language,
                    }
                    for s in top_schemes
                ]
                if plan.detected_language == "hi":
                    names = ", ".join(s["name"] for s in top_schemes)
                    reply_text = f"नमस्ते! BENEFO में आपका स्वागत है। हमने आपके लिए शीर्ष आधिकारिक सरकारी योजनाएं खोजी हैं: {names}। आप किसी भी योजना के बारे में विस्तार से पूछ सकते हैं।"
                else:
                    names = ", ".join(s["name"] for s in top_schemes)
                    reply_text = f"Welcome to BENEFO! Here are prominent government schemes that may help you: {names}. Ask me about any scheme to check your deterministic eligibility."
            else:
                reply_text = plan.direct_reply or "I am here to assist with official government schemes and eligibility checks."

            # 7. Safe Profile Suggestions (Requires explicit confirmation, no automatic writes!)
            suggestions = []
            if plan.suggested_profile_facts:
                suggestion_id = uuid.uuid4()
                suggestions.append({
                    "id": str(suggestion_id),
                    "target": "profile",
                    "memberId": None,
                    "baseProfileVersion": profile_ver,
                    "changes": plan.suggested_profile_facts,
                    "reason": "Citizen mentioned in voice conversation.",
                    "confirmationRequired": True,
                    "expiresAt": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat(),
                })

            # 8. Record bot operation and message
            bot_op_id = uuid.uuid4()
            grounding_payload = {
                "matchedScheme": matched_scheme_card,
                "recommendations": recommendations,
                "sources": sources,
                "evaluation": evaluation,
                "missingProfileInformation": missing_profile_info,
                "suggestedProfileUpdates": suggestions,
                "providerMode": plan.provider_mode,
                "isLiveAI": plan.is_live_ai,
                "modelUsed": plan.model_used,
            }
            cur.execute("""
                INSERT INTO benefo.operation_requests (
                    id, user_id, operation, idempotency_key,
                    request_hash, status, response_status, completed_at, created_at
                ) VALUES (%s, %s, 'voice_chat_bot', %s, %s, 'completed', 200, now(), now());
            """, (bot_op_id, user_id, uuid.uuid4(), compute_sha256(reply_text)))

            bot_msg_id = uuid.uuid4()
            cur.execute("""
                INSERT INTO benefo.messages (
                    id, user_id, conversation_id, epoch, sequence,
                    sender, language, text_body, status, operation_id,
                    reply_to_id, grounding, created_at
                ) VALUES (
                    %s, %s, %s, %s, %s,
                    'bot', %s, %s, 'completed', %s,
                    %s, %s, now()
                );
            """, (bot_msg_id, user_id, conv_id, conv_epoch, next_seq + 1, plan.detected_language, reply_text, bot_op_id, user_msg_id, json.dumps(grounding_payload)))

            # 9. Update conversation version and sequence
            new_version = conv_version + 1
            cur.execute("""
                UPDATE benefo.conversations
                SET version = %s, next_sequence = %s, updated_at = now()
                WHERE id = %s AND user_id = %s;
            """, (new_version, next_seq + 2, conv_id, user_id))

            conn.commit()

            return {
                "success": True,
                "conversationId": str(conv_id),
                "conversationVersion": new_version,
                "messageId": str(bot_msg_id),
                "userMessageId": str(user_msg_id),
                "clientMessageId": str(client_msg_id),
                "text": reply_text,
                "language": plan.detected_language,
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "providerMode": plan.provider_mode,
                "isLiveAI": plan.is_live_ai,
                "modelUsed": plan.model_used,
                "matchedScheme": matched_scheme_card,
                "recommendations": recommendations,
                "sources": sources,
                "evaluation": evaluation,
                "missingProfileInformation": missing_profile_info,
                "suggestedProfileUpdates": suggestions,
            }


@router.get("/conversations")
def list_conversations(current_user: Any = Depends(get_current_user)):
    user_id = resolve_user_id(current_user)
    with get_db_connection(user_id=user_id) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT id, version, epoch, language, created_at, updated_at
                FROM benefo.conversations
                WHERE user_id = %s
                ORDER BY updated_at DESC;
            """, (user_id,))
            rows = cur.fetchall()
            convs = [
                {
                    "id": str(r[0]),
                    "version": r[1],
                    "epoch": r[2],
                    "language": r[3],
                    "createdAt": r[4].isoformat() if r[4] else None,
                    "updatedAt": r[5].isoformat() if r[5] else None,
                }
                for r in rows
            ]
            return {"success": True, "conversations": convs}


@router.get("/conversations/{conversation_id}/messages")
def get_conversation_messages(
    conversation_id: uuid.UUID,
    current_user: Any = Depends(get_current_user)
):
    user_id = resolve_user_id(current_user)
    with get_db_connection(user_id=user_id) as conn:
        with conn.cursor() as cur:
            # Verify ownership
            cur.execute("""
                SELECT version, epoch FROM benefo.conversations
                WHERE id = %s AND user_id = %s;
            """, (conversation_id, user_id))
            conv = cur.fetchone()
            if not conv:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail={"code": "RESOURCE_NOT_FOUND", "message": "Conversation not found or not owned by user."}
                )
            conv_version, conv_epoch = conv

            # Return messages for active epoch only
            cur.execute("""
                SELECT id, client_message_id, sender, language, text_body, sequence, created_at, status, error_code
                FROM benefo.messages
                WHERE conversation_id = %s AND user_id = %s AND epoch = %s
                ORDER BY sequence ASC;
            """, (conversation_id, user_id, conv_epoch))
            rows = cur.fetchall()

            messages = [
                {
                    "id": str(r[0]),
                    "clientMessageId": str(r[1]) if r[1] else None,
                    "sender": r[2],
                    "language": r[3],
                    "text": r[4],
                    "sequence": r[5],
                    "createdAt": r[6].isoformat() if r[6] else None,
                    "status": r[7],
                    "errorCode": r[8],
                }
                for r in rows
            ]

            return {
                "success": True,
                "conversationId": str(conversation_id),
                "conversationVersion": conv_version,
                "messages": messages,
                "page": {"nextCursor": None, "hasMore": False}
            }


@router.post("/conversations/{conversation_id}/reset")
def reset_conversation(
    conversation_id: uuid.UUID,
    payload: ResetRequest,
    current_user: Any = Depends(get_current_user)
):
    """
    CO3: Reset conversation. Increments epoch & version, resetting visible history
    while preserving immutable audit tombstones.
    """
    user_id = resolve_user_id(current_user)
    with get_db_connection(user_id=user_id) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT version, epoch FROM benefo.conversations
                WHERE id = %s AND user_id = %s;
            """, (conversation_id, user_id))
            conv = cur.fetchone()
            if not conv:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail={"code": "RESOURCE_NOT_FOUND", "message": "Conversation not found."}
                )
            conv_version, conv_epoch = conv
            if payload.version != conv_version:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={"code": "VERSION_CONFLICT", "message": f"Version conflict. Expected {conv_version}."}
                )

            new_version = conv_version + 1
            new_epoch = conv_epoch + 1
            cur.execute("""
                UPDATE benefo.conversations
                SET epoch = %s, version = %s, next_sequence = 1, updated_at = now()
                WHERE id = %s AND user_id = %s;
            """, (new_epoch, new_version, conversation_id, user_id))
            conn.commit()

            return {
                "success": True,
                "conversationId": str(conversation_id),
                "conversationVersion": new_version,
                "messages": []
            }
