import json
from datetime import datetime, timezone
from typing import Any, Dict, List
from fastapi import APIRouter, Depends

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.db import get_db_connection
from app.core.eligibility import evaluate_scheme_eligibility
from app.api.v1.endpoints.profile import (
    calculate_completion_score,
    row_to_profile_dict,
    COLUMNS as PROFILE_COLUMNS,
)

router = APIRouter()

VERIFIED_FLAGSHIP_SCHEMES = {
    "pm-kisan",
    "ayushman-bharat",
    "pm-awas-gramin",
    "sukanya-samriddhi",
    "up-kisan-pension",
}


@router.get("/dashboard")
async def get_dashboard(
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    # 1. Fetch citizen profile
    profile_dict = {}
    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            cur.execute(f"SELECT {', '.join(PROFILE_COLUMNS)} FROM benefo.profiles WHERE user_id = %s;", (current_user.id,))
            p_row = cur.fetchone()
            if p_row:
                profile_dict = row_to_profile_dict(p_row, PROFILE_COLUMNS)

    profile_completion = calculate_completion_score(profile_dict) if profile_dict else 0
    profile_version = profile_dict.get("version", 1)

    # 2. Fetch all published active schemes
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT
                    s.id, s.public_id, pv.name, pv.short_description, pv.category, pv.sector,
                    pv.state_name, pv.financial_benefit, pv.official_url, pv.rules,
                    COALESCE(
                        (SELECT array_agg(pr.label) FROM benefo.policy_requirements pr WHERE pr.policy_version_id = pv.id),
                        '{}'::text[]
                    ) as req_docs
                FROM benefo.schemes s
                JOIN benefo.policy_versions pv ON s.current_policy_id = pv.id
                WHERE s.active = true AND pv.state = 'published'
                ORDER BY pv.name ASC;
            """)
            scheme_rows = cur.fetchall()

    approved_scheme_count = len(scheme_rows)

    # 3. Evaluate citizen against active catalog to compute real counts and recommendations
    matched_schemes = []
    eligible_count = 0
    needs_info_count = 0
    recommended_schemes = []

    user_state = profile_dict.get("state")

    for s in scheme_rows:
        s_id, public_id, name, short_desc, category, sector, state_name, fin_benefit, official_url, rules_json, req_docs = s

        # Match check
        state_match = (state_name == "All India" or not user_state or user_state == "All India" or state_name == user_state)

        eval_res = evaluate_scheme_eligibility(
            rules_json=rules_json,
            profile_dict=profile_dict,
            scheme_metadata={"name": name},
        )
        status = eval_res["status"]

        is_verified = public_id in VERIFIED_FLAGSHIP_SCHEMES
        if not is_verified:
            # Restrict provisional schemes from definitive eligibility decisions
            if status in ("eligible", "not_eligible"):
                status = "needs_information"

        if status == "eligible" and is_verified:
            eligible_count += 1
        elif status == "needs_information":
            needs_info_count += 1

        # Match score calculation
        match_score = 95 if (status == "eligible" and is_verified) else (75 if status == "needs_information" else 40)
        if state_match:
            match_score = min(match_score + 5, 100)

        card = {
            "id": public_id,
            "name": name,
            "sector": sector,
            "category": category,
            "shortDescription": short_desc,
            "financialBenefit": fin_benefit,
            "status": status,
            "matchScore": match_score,
            "requiredDocuments": req_docs,
            "officialUrl": official_url,
            "isVerified": is_verified,
            "policyStatus": "verified" if is_verified else "provisional",
        }

        if state_match:
            matched_schemes.append(card)
        if status in ("eligible", "needs_information") and len(recommended_schemes) < 4:
            recommended_schemes.append(card)

    matched_count = len(matched_schemes)

    # 4. Fetch document and notification counts from DB
    doc_extracted_count = 0
    doc_needs_attention_count = 0
    reminders = []
    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            # Document counts
            cur.execute("""
                SELECT state, count(*)
                FROM benefo.documents
                WHERE user_id = %s
                  AND deleted_at IS NULL
                  AND state <> 'deletion_pending'
                GROUP BY state;
            """, (current_user.id,))
            for d_state, count in cur.fetchall():
                if d_state in ("extracted", "uploaded"):
                    doc_extracted_count += count
                elif d_state == "needs_attention":
                    doc_needs_attention_count += count

            # Evaluated scheme count
            cur.execute("""
                SELECT count(DISTINCT policy_version_id)
                FROM benefo.eligibility_evaluations
                WHERE user_id = %s;
            """, (current_user.id,))
            eval_count_row = cur.fetchone()
            evaluated_scheme_count = eval_count_row[0] if eval_count_row else 0

            # Notifications / reminders
            cur.execute("""
                SELECT id, title, description, type, created_at
                FROM benefo.notifications
                WHERE user_id = %s AND read_at IS NULL
                ORDER BY created_at DESC
                LIMIT 5;
            """, (current_user.id,))
            for n_id, title, desc, n_type, created_at in cur.fetchall():
                reminders.append({
                    "id": str(n_id),
                    "title": title,
                    "description": desc,
                    "type": n_type,
                    "createdAt": created_at.isoformat() if created_at else None,
                })

    return {
        "success": True,
        "profileCompletion": profile_completion,
        "profileVersion": profile_version,
        "approvedSchemeCount": approved_scheme_count,
        "matchedSchemeCount": matched_count,
        "eligibleSchemeCount": eligible_count,
        "needsInformationCount": needs_info_count,
        "evaluatedSchemeCount": evaluated_scheme_count,
        "extractedDocumentCount": doc_extracted_count,
        "needsAttentionCount": doc_needs_attention_count,
        "recommendedSchemes": recommended_schemes,
        "reminders": reminders,
        "asOf": datetime.now(timezone.utc).isoformat(),
    }
