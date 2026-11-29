import base64
import hashlib
import json
import logging
import uuid
from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple
from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, status
from pydantic import BaseModel, Field

from app.core.auth import AuthenticatedUser, get_current_user, get_optional_user
from app.core.config import get_settings
from app.core.db import get_db_connection
from app.core.eligibility import compute_sha256, evaluate_scheme_eligibility
from app.core.llm import LLMPlan, plan_conversation_turn
from app.core.scheme_catalog_data import TRUSTED_GOVERNMENT_SCHEMES_REGISTRY
from app.api.v1.endpoints.documents import parse_multipart_body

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


class SynthesizeRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=3000)
    language: Optional[str] = "en"
    sessionId: Optional[str] = None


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


def fetch_published_schemes_for_chat(cur) -> List[Dict[str, Any]]:
    """
    Loads all active published schemes (and their required documents) from PostgreSQL,
    merged with TRUSTED_GOVERNMENT_SCHEMES_REGISTRY as fallback definitions.
    """
    cur.execute("""
        SELECT
            s.public_id,
            pv.name,
            pv.sector,
            pv.category,
            pv.short_description,
            pv.financial_benefit,
            pv.eligible_audience,
            pv.official_url,
            pv.source_portal,
            pv.rules,
            COALESCE(
                (SELECT array_agg(pr.label ORDER BY pr.position)
                 FROM benefo.policy_requirements pr
                 WHERE pr.policy_version_id = pv.id),
                '{}'::text[]
            ) AS req_docs
        FROM benefo.schemes s
        JOIN benefo.policy_versions pv ON s.current_policy_id = pv.id
        WHERE s.active = true AND pv.state = 'published'
        ORDER BY pv.name ASC;
    """)
    db_schemes: Dict[str, Dict[str, Any]] = {}
    for row in cur.fetchall():
        pub_id, name, sector, category, short_desc, benefit, audience, official_url, source_portal, rules_raw, req_docs = row
        parsed_rules = rules_raw if isinstance(rules_raw, dict) else (json.loads(rules_raw) if rules_raw else {"schemaVersion": 2, "rules": []})
        db_schemes[pub_id] = {
            "public_id": pub_id,
            "name": name,
            "sector": sector or "",
            "category": category or "",
            "short_description": short_desc or "",
            "financial_benefit": benefit or "",
            "eligible_audience": audience or "",
            "official_url": official_url or "",
            "source": {"name": source_portal or "Official Government Portal"},
            "rules": parsed_rules,
            "required_documents": list(req_docs or []),
            "tags": [],
        }

    for reg in TRUSTED_GOVERNMENT_SCHEMES_REGISTRY:
        pid = reg["public_id"]
        if pid not in db_schemes:
            db_schemes[pid] = reg
        elif not db_schemes[pid].get("required_documents") and reg.get("required_documents"):
            db_schemes[pid]["required_documents"] = reg["required_documents"]

    return list(db_schemes.values())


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

            # 2. Fetch profile, published schemes catalog, and plan turn with LLM adapter
            profile_ver, citizen_profile = fetch_citizen_profile_dict(cur, user_id)
            all_schemes = fetch_published_schemes_for_chat(cur)
            plan: LLMPlan = await plan_conversation_turn(
                user_message=req_message,
                requested_language=req_lang,
                citizen_profile=citizen_profile,
                available_schemes=all_schemes,
            )
            detected_lang = plan.detected_language
            db_lang = "hi" if detected_lang in ("hi", "hinglish") else "en"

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
                conv_lang = db_lang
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
            """, (user_msg_id, user_id, conv_id, conv_epoch, next_seq, client_msg_id, db_lang, req_message, user_op_id))

            matched_scheme_card = None
            evaluation = None
            recommendations = []
            sources = []
            missing_profile_info = []

            # 6. Scheme Matching, Requirements, Profile Recommendations & Eligibility Verification
            scheme_by_id = {s["public_id"]: s for s in all_schemes}

            if plan.intent == "requirements":
                target_def = scheme_by_id.get(plan.target_scheme_id) if plan.target_scheme_id else None
                if not target_def:
                    # Try matching scheme name in query
                    q_low = req_message.lower()
                    target_def = next(
                        (s for s in all_schemes if s["public_id"].lower() in q_low or s["name"].lower() in q_low),
                        None,
                    )
                if target_def:
                    docs = target_def.get("required_documents") or []
                    matched_scheme_card = {
                        "id": target_def["public_id"],
                        "name": target_def["name"],
                        "sector": target_def["sector"],
                        "shortDescription": target_def["short_description"],
                        "financialBenefit": target_def["financial_benefit"],
                        "officialUrl": target_def["official_url"],
                        "requiredDocuments": docs,
                        "schemeVersion": 1,
                        "contentLanguage": plan.detected_language,
                    }
                    doc_list_text = ", ".join(docs) if docs else "standard identity and address proof (see official portal)"
                    if plan.detected_language == "hi":
                        reply_text = f"{target_def['name']} के लिए आवश्यक दस्तावेज़: {doc_list_text}।"
                    elif plan.detected_language == "hinglish":
                        reply_text = f"{target_def['name']} ke liye zaroori documents: {doc_list_text}."
                    else:
                        reply_text = f"Required documents for {target_def['name']}: {doc_list_text}."
                else:
                    reply_text = plan.direct_reply or (
                        "Please specify which scheme you want the document checklist for (e.g., PM-KISAN, Ayushman Bharat, or Post Matric Scholarship)."
                    )
            elif plan.intent == "profile_recommendations":
                eligible_matches = []
                near_matches = []
                for s in all_schemes:
                    if not s.get("rules"):
                        continue
                    res = evaluate_scheme_eligibility(
                        rules_json=s["rules"],
                        profile_dict=citizen_profile,
                        scheme_metadata=s,
                    )
                    if res.get("status") == "eligible":
                        eligible_matches.append((s, res))
                    elif res.get("status") == "needs_information":
                        near_matches.append((s, res))

                chosen = (eligible_matches + near_matches)[:3]
                if chosen:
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
                        for s, _ in chosen
                    ]
                    names = ", ".join(s["name"] for s, _ in chosen)
                    if plan.is_live_ai and plan.direct_reply:
                        reply_text = plan.direct_reply
                    elif eligible_matches:
                        reply_text = (
                            f"Based on your profile ({citizen_profile.get('primaryOccupation') or 'Citizen'}, {citizen_profile.get('state') or 'India'}), "
                            f"you qualify or closely match: {names}. Ask about any of these for full eligibility details or required documents."
                        )
                    else:
                        reply_text = (
                            f"To give exact scheme recommendations from your profile, complete a few missing profile details. Potential matches include: {names}."
                        )
                else:
                    reply_text = plan.direct_reply or "Please update your profile details (age, occupation, annual income, state) so I can recommend matching schemes."
            elif plan.target_scheme_id and plan.intent in ("check_eligibility", "explain"):
                # Find scheme definition in DB or registry
                scheme_def = scheme_by_id.get(plan.target_scheme_id)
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
                # Score schemes against user message keywords + domain synonyms
                query_lower = req_message.lower()
                raw_tokens = [t.strip(".,?!'\"") for t in query_lower.split() if len(t.strip(".,?!'\"")) >= 3]
                synonym_map = {
                    "scholarship": ["education", "student", "fellowship", "school", "college", "merit", "tuition", "nsp"],
                    "student": ["education", "scholarship", "fellowship", "school", "college", "youth", "skill"],
                    "study": ["education", "scholarship", "fellowship"],
                    "farmer": ["kisan", "agriculture", "crop", "land", "irrigation"],
                    "kisan": ["farmer", "agriculture", "crop"],
                    "health": ["medical", "hospital", "ayushman", "insurance", "treatment"],
                    "house": ["awas", "housing", "home", "shelter", "kutcha"],
                    "housing": ["awas", "house", "home"],
                    "girl": ["woman", "women", "daughter", "beti", "sukanya", "maternity"],
                    "daughter": ["sukanya", "girl", "women", "education"],
                    "pension": ["elderly", "senior", "old age", "retirement"],
                }
                expanded_terms = set(raw_tokens)
                for tok in raw_tokens:
                    for syn in synonym_map.get(tok, []):
                        expanded_terms.add(syn)

                scored_candidates = []
                for s in all_schemes:
                    haystack = " ".join([
                        str(s.get("name") or ""),
                        str(s.get("sector") or ""),
                        str(s.get("category") or ""),
                        str(s.get("short_description") or ""),
                        str(s.get("eligible_audience") or ""),
                        " ".join(s.get("tags") or []),
                    ]).lower()
                    score = sum(1 for term in expanded_terms if term in haystack)
                    if score > 0:
                        scored_candidates.append((score, s))

                scored_candidates.sort(key=lambda pair: pair[0], reverse=True)
                matched_schemes = [pair[1] for pair in scored_candidates[:3]]

                if matched_schemes:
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
                        for s in matched_schemes
                    ]
                    names = ", ".join(s["name"] for s in matched_schemes)
                    if plan.is_live_ai and plan.direct_reply:
                        reply_text = plan.direct_reply
                    elif plan.detected_language == "hi":
                        reply_text = f"आपके प्रश्न के आधार पर ये संबंधित सरकारी योजनाएं मिली हैं: {names}। किसी भी योजना की पात्रता जांचने के लिए उसका नाम पूछें।"
                    elif plan.detected_language == "hinglish":
                        reply_text = f"Aapke sawal ke hisab se yeh sarkari yojanaayein mili hain: {names}. Kisi bhi yojana ki eligibility check karne ke liye uska naam poochein."
                    else:
                        reply_text = f"Based on your query, here are relevant government schemes: {names}. Ask about any of these to check your eligibility."
                elif plan.direct_reply:
                    reply_text = plan.direct_reply
                elif plan.detected_language == "hi":
                    reply_text = "मुझे आपके प्रश्न से मेल खाने वाली कोई विशिष्ट योजना नहीं मिली। कृपया अधिक जानकारी दें या योजना कैटलॉग देखें।"
                elif plan.detected_language == "hinglish":
                    reply_text = "Mujhe aapke sawal se match karne wali koi specific yojana nahi mili. Kripya thoda aur detail batayein ya Schemes page dekhein."
                else:
                    reply_text = "I couldn't find a direct scheme match for that query in the current catalog. Try mentioning a specific sector (e.g., education, scholarship, agriculture, health, housing) or browse the Schemes page."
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
            """, (bot_msg_id, user_id, conv_id, conv_epoch, next_seq + 1, db_lang, reply_text, bot_op_id, user_msg_id, json.dumps(grounding_payload)))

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


@router.post("/transcribe")
async def transcribe_speech(
    request: Request,
    current_user: Optional[Any] = Depends(get_optional_user),
):
    """
    Transcribes recorded browser audio (WebM/WAV/MP3) into text using Gemini multimodal audio
    so the widget places the transcript in the input box for user verification.
    """
    import httpx

    s = get_settings()
    if not s.GEMINI_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "ASR_UNCONFIGURED",
                "message": "GEMINI_API_KEY is not configured for speech transcription.",
                "retryable": False,
            },
        )

    content_type_header = request.headers.get("content-type", "")
    body_bytes = await request.body()
    if not body_bytes or "multipart/form-data" not in content_type_header:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "AUDIO_REQUIRED", "message": "Multipart audio upload is required."},
        )

    form_data = parse_multipart_body(body_bytes, content_type_header)
    audio_bytes = form_data.get("file_bytes") or b""
    mime_type = (form_data.get("content_type") or "audio/webm").split(";")[0].strip()
    lang_raw = (form_data.get("language") or "en").strip().lower()
    lang = "hi" if lang_raw.startswith("hi") or lang_raw == "hinglish" else "en"

    if not audio_bytes:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "EMPTY_AUDIO", "message": "No audio data was received."},
        )

    b64_audio = base64.b64encode(audio_bytes).decode("ascii")
    lang_label = "Hindi (or Hinglish in Devanagari/Latin as spoken)" if lang == "hi" else "English"
    prompt = (
        f"Transcribe the exact speech in this audio clip in {lang_label}. "
        "Return ONLY valid JSON with a single key 'transcript' containing the spoken text (empty string if silent). "
        "Do not add explanations or extra commentary."
    )

    model = s.GEMINI_MODEL or "gemini-2.5-flash"
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={s.GEMINI_API_KEY}"
    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [
                    {"text": prompt},
                    {"inlineData": {"mimeType": mime_type, "data": b64_audio}},
                ],
            }
        ],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.0},
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(url, json=payload)
        if resp.status_code != 200:
            logger.warning("Gemini ASR error %s: %s", resp.status_code, resp.text[:200])
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail={"code": "ASR_FAILED", "message": "Unable to transcribe audio right now.", "retryable": True},
            )
        data = resp.json()
        raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
        parsed = json.loads(raw_text)
        transcript = str(parsed.get("transcript") or "").strip()
        return {
            "success": True,
            "transcript": transcript,
            "language": lang,
            "provider": "gemini-asr",
        }
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning("Transcription failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={"code": "ASR_FAILED", "message": "Unable to transcribe audio right now.", "retryable": True},
        )


@router.post("/synthesize")
async def synthesize_speech(
    payload: SynthesizeRequest,
    current_user: Optional[Any] = Depends(get_optional_user),
):
    """
    Synthesizes spoken MP3 audio for the BENEFO widget using Edge Neural TTS.
    """
    try:
        import edge_tts
    except ImportError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "TTS_UNAVAILABLE",
                "message": "edge-tts is not installed on the backend server.",
                "retryable": False,
            },
        )

    lang_raw = (payload.language or "en").strip().lower()
    lang = "hi" if lang_raw.startswith("hi") or lang_raw == "hinglish" else "en"
    voice_name = "hi-IN-SwaraNeural" if lang == "hi" else "en-IN-NeerjaNeural"

    clean_text = payload.text.strip()
    if not clean_text:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "EMPTY_TEXT", "message": "Text is required for speech synthesis."},
        )

    try:
        communicate = edge_tts.Communicate(clean_text, voice=voice_name)
        audio_chunks = []
        async for chunk in communicate.stream():
            if chunk.get("type") == "audio" and chunk.get("data"):
                audio_chunks.append(chunk["data"])
        audio_bytes = b"".join(audio_chunks)
        if not audio_bytes:
            raise RuntimeError("Empty audio stream returned from TTS provider.")

        encoded = base64.b64encode(audio_bytes).decode("ascii")
        return {
            "success": True,
            "audio": encoded,
            "mimeType": "audio/mpeg",
            "language": lang,
            "provider": "edge-tts",
        }
    except Exception as exc:
        logger.warning("TTS synthesis failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={
                "code": "TTS_FAILED",
                "message": "Unable to generate spoken audio right now.",
                "retryable": True,
            },
        )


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
