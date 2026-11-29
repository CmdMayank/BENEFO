import json
import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, Header, Query, status
from pydantic import BaseModel

from app.core.auth import AuthenticatedUser, get_optional_user, get_current_user
from app.core.db import get_db_connection
from app.core.eligibility import evaluate_scheme_eligibility
from app.core.errors import (
    AppException,
    ResourceNotFoundException,
)
from app.api.v1.endpoints.profile import row_to_profile_dict, COLUMNS as PROFILE_COLUMNS

router = APIRouter()

# Authoritative flagship schemes verified against official guidelines and evidence
VERIFIED_FLAGSHIP_SCHEMES = {
    "pm-kisan",
    "ayushman-bharat",
    "pm-awas-gramin",
    "sukanya-samriddhi",
    "up-kisan-pension",
}


def row_to_scheme_card(row: tuple, columns: List[str]) -> dict:
    d = dict(zip(columns, row))
    is_verified = d["public_id"] in VERIFIED_FLAGSHIP_SCHEMES
    return {
        "id": d["public_id"],
        "schemeId": d["public_id"],
        "uuid": str(d["id"]),
        "policyVersionId": str(d["policy_version_id"]),
        "name": d["name"],
        "nativeName": d["native_name"],
        "ministry": d["ministry"],
        "level": d["level"],
        "state": d["state_name"],
        "sector": d["sector"],
        "category": d["category"],
        "shortDescription": d["short_description"],
        "fullDescription": d["full_description"],
        "benefits": d.get("benefits") or [],
        "financialBenefit": d["financial_benefit"],
        "eligibleAudience": d["eligible_audience"],
        "officialUrl": d["official_url"],
        "sourcePortal": d["source_portal"],
        "tags": d.get("tags") or [],
        "criteriaSummary": d.get("criteria_summary") or [],
        "requiredDocuments": d.get("required_documents") or [],
        "isVerified": is_verified,
        "policyStatus": "verified" if is_verified else "provisional",
        "rules": d.get("rules"),
    }


SCHEME_QUERY_COLS = [
    "s.id", "s.public_id", "pv.id as policy_version_id", "pv.name", "pv.native_name",
    "pv.ministry", "pv.level", "pv.state_name", "pv.sector", "pv.category",
    "pv.short_description", "pv.full_description", "pv.benefits", "pv.financial_benefit",
    "pv.eligible_audience", "pv.official_url", "pv.source_portal", "pv.tags",
    "pv.criteria_summary", "pv.rules",
]


@router.get("/schemes")
async def list_schemes(
    category: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    eligibleOnly: bool = Query(False),
    current_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
):
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            sql = f"""
                SELECT
                    s.id, s.public_id, pv.id, pv.name, pv.native_name,
                    pv.ministry, pv.level, pv.state_name, pv.sector, pv.category,
                    pv.short_description, pv.full_description, pv.benefits, pv.financial_benefit,
                    pv.eligible_audience, pv.official_url, pv.source_portal, pv.tags,
                    pv.criteria_summary, pv.rules,
                    COALESCE(
                        (SELECT array_agg(pr.label) FROM benefo.policy_requirements pr WHERE pr.policy_version_id = pv.id),
                        '{{}}'::text[]
                    ) as required_documents
                FROM benefo.schemes s
                JOIN benefo.policy_versions pv ON s.current_policy_id = pv.id
                WHERE s.active = true AND pv.state = 'published'
            """
            params = []

            if category and category.lower() != "all":
                sql += " AND (LOWER(pv.sector) = LOWER(%s) OR LOWER(pv.category) LIKE LOWER(%s))"
                params.extend([category, f"%{category}%"])

            if state and state != "All India":
                sql += " AND (pv.state_name = 'All India' OR pv.state_name = %s)"
                params.append(state)

            if search:
                sql += " AND (pv.name ILIKE %s OR pv.short_description ILIKE %s OR pv.sector ILIKE %s)"
                params.extend([f"%{search}%", f"%{search}%", f"%{search}%"])

            sql += " ORDER BY pv.name ASC;"
            cur.execute(sql, params)
            rows = cur.fetchall()

    cols = [
        "id", "public_id", "policy_version_id", "name", "native_name",
        "ministry", "level", "state_name", "sector", "category",
        "short_description", "full_description", "benefits", "financial_benefit",
        "eligible_audience", "official_url", "source_portal", "tags",
        "criteria_summary", "rules", "required_documents",
    ]
    schemes = [row_to_scheme_card(r, cols) for r in rows]

    return {
        "success": True,
        "schemes": schemes,
        "count": len(schemes),
    }


@router.get("/schemes/{scheme_id}")
async def get_scheme(scheme_id: str):
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT
                    s.id, s.public_id, pv.id, pv.name, pv.native_name,
                    pv.ministry, pv.level, pv.state_name, pv.sector, pv.category,
                    pv.short_description, pv.full_description, pv.benefits, pv.financial_benefit,
                    pv.eligible_audience, pv.official_url, pv.source_portal, pv.tags,
                    pv.criteria_summary, pv.rules,
                    COALESCE(
                        (SELECT array_agg(pr.label) FROM benefo.policy_requirements pr WHERE pr.policy_version_id = pv.id),
                        '{}'::text[]
                    ) as required_documents
                FROM benefo.schemes s
                JOIN benefo.policy_versions pv ON s.current_policy_id = pv.id
                WHERE (s.public_id = %s OR s.id::text = %s)
                  AND s.active = true AND pv.state = 'published';
            """, (scheme_id, scheme_id))
            row = cur.fetchone()
            if not row:
                raise ResourceNotFoundException(f"Scheme '{scheme_id}' was not found or is not published.")

    cols = [
        "id", "public_id", "policy_version_id", "name", "native_name",
        "ministry", "level", "state_name", "sector", "category",
        "short_description", "full_description", "benefits", "financial_benefit",
        "eligible_audience", "official_url", "source_portal", "tags",
        "criteria_summary", "rules", "required_documents",
    ]
    scheme = row_to_scheme_card(row, cols)

    return {
        "success": True,
        "scheme": scheme,
    }


@router.get("/schemes/{scheme_id}/document-checklist")
async def get_document_checklist(
    scheme_id: str,
    current_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
):
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT pr.id, pr.position, pr.label, pr.document_type_codes, pr.mandatory
                FROM benefo.schemes s
                JOIN benefo.policy_versions pv ON s.current_policy_id = pv.id
                JOIN benefo.policy_requirements pr ON pr.policy_version_id = pv.id
                WHERE (s.public_id = %s OR s.id::text = %s)
                  AND s.active = true AND pv.state = 'published'
                ORDER BY pr.position ASC;
            """, (scheme_id, scheme_id))
            rows = cur.fetchall()
            if not rows:
                raise ResourceNotFoundException(f"Checklist for scheme '{scheme_id}' not found.")

    # Cross-reference user documents if authenticated
    user_docs_by_type = {}
    if current_user:
        with get_db_connection(user_id=str(current_user.id)) as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT document_type, state, id, name
                    FROM benefo.documents
                    WHERE user_id = %s AND deleted_at IS NULL AND state <> 'deletion_pending';
                """, (current_user.id,))
                for dt, st, d_id, d_name in cur.fetchall():
                    user_docs_by_type[dt] = {"id": str(d_id), "name": d_name, "state": st}

    requirements = []
    for r in rows:
        r_id, pos, label, doc_type_codes, mandatory = r
        status_val = "pending_upload"
        matched_doc = None
        for code in (doc_type_codes or []):
            if code in user_docs_by_type:
                matched_doc = user_docs_by_type[code]
                status_val = "verified" if matched_doc["state"] == "extracted" else matched_doc["state"]
                break

        requirements.append({
            "id": str(r_id),
            "position": pos,
            "label": label,
            "documentTypeCodes": doc_type_codes,
            "mandatory": mandatory,
            "status": status_val,
            "matchedDocument": matched_doc,
        })

    return {
        "success": True,
        "schemeId": scheme_id,
        "requirements": requirements,
    }


class EligibilityCheckRequest(BaseModel):
    schemeId: str
    profile: Optional[Dict[str, Any]] = None


@router.post("/catalog/batch-publish-all")
async def batch_publish_all_catalog_bypass(
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    """
    Unauthorized publication bypass disabled across all catalog endpoints.
    Batch publishing candidate policies is strictly forbidden.
    """
    raise AppException(
        status_code=403,
        message="Batch publishing candidate policies is disabled. Each policy requires individual official gazette verification and authorized review.",
        code="UNAUTHORIZED_BYPASS_DISABLED",
    )


@router.post("/eligibility/check")
@router.post("/schemes/{scheme_id}/check")
async def check_eligibility(
    body: Optional[EligibilityCheckRequest] = None,
    scheme_id: Optional[str] = None,
    current_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
):
    target_id = scheme_id or (body.schemeId if body else None)
    if not target_id:
        raise AppException(status_code=400, code="INVALID_REQUEST", message="schemeId is required.")

    # 1. Fetch scheme and published policy version
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT s.id, s.public_id, pv.id, pv.name, pv.financial_benefit, pv.official_url, pv.rules,
                       COALESCE(
                           (SELECT array_agg(pr.label) FROM benefo.policy_requirements pr WHERE pr.policy_version_id = pv.id),
                           '{}'::text[]
                       ) as req_docs
                FROM benefo.schemes s
                JOIN benefo.policy_versions pv ON s.current_policy_id = pv.id
                WHERE (s.public_id = %s OR s.id::text = %s)
                  AND s.active = true AND pv.state = 'published';
            """, (target_id, target_id))
            row = cur.fetchone()
            if not row:
                raise ResourceNotFoundException(f"Scheme '{target_id}' not found or not published.")

    s_uuid, s_public_id, pv_uuid, name, fin_benefit, official_url, rules_json, req_docs = row

    # 2. Resolve profile facts: from DB if authenticated, else from request body
    profile_facts = {}
    profile_version = 1
    if current_user:
        with get_db_connection(user_id=str(current_user.id)) as conn:
            with conn.cursor() as cur:
                cur.execute(f"SELECT {', '.join(PROFILE_COLUMNS)} FROM benefo.profiles WHERE user_id = %s;", (current_user.id,))
                p_row = cur.fetchone()
                if p_row:
                    profile_facts = row_to_profile_dict(p_row, PROFILE_COLUMNS)
                    profile_version = profile_facts.get("version", 1)
    elif body and body.profile:
        profile_facts = body.profile
        if "age" not in profile_facts and "dateOfBirth" in profile_facts:
            from app.api.v1.endpoints.profile import compute_age
            profile_facts["age"] = compute_age(profile_facts["dateOfBirth"])

    # 3. Execute deterministic canonical DSL v2 evaluation
    eval_result = evaluate_scheme_eligibility(
        rules_json=rules_json,
        profile_dict=profile_facts,
        scheme_metadata={"name": name},
    )

    is_verified = s_public_id in VERIFIED_FLAGSHIP_SCHEMES
    if not is_verified:
        # Prevent provisional policies from producing definitive eligibility verdicts
        if eval_result["status"] in ("eligible", "not_eligible"):
            raw_verdict = eval_result["status"]
            eval_result["status"] = "needs_information"
            eval_result["explanation"] = (
                f"Provisional Policy Notice: '{name}' is a provisional policy specification awaiting official gazette "
                f"verification and manual human review. Preliminary criteria check indicated '{raw_verdict}', but definitive "
                "eligibility determinations (eligible/not_eligible) are strictly reserved for verified flagship schemes. "
                "Official status remains 'needs_information' pending official human verification."
            )
        else:
            eval_result["explanation"] = (
                f"Provisional Policy Notice: '{name}' is a provisional policy specification awaiting official gazette "
                f"verification. {eval_result['explanation']}"
            )

    # 4. If authenticated, persist evaluation in benefo.eligibility_evaluations and check for outcome changes
    evaluation_id = None
    if current_user:
        eval_uuid = uuid.uuid4()
        new_outcome = eval_result["status"]
        with get_db_connection(user_id=str(current_user.id)) as conn:
            with conn.cursor() as cur:
                # Check previous evaluation outcome
                cur.execute("""
                    SELECT outcome FROM benefo.eligibility_evaluations
                    WHERE user_id = %s AND policy_version_id = %s
                    ORDER BY evaluated_at DESC LIMIT 1;
                """, (current_user.id, pv_uuid))
                prev_row = cur.fetchone()
                prev_outcome = prev_row[0] if prev_row else None

                # Persist new evaluation snapshot
                cur.execute("""
                    INSERT INTO benefo.eligibility_evaluations (
                        id, user_id, policy_version_id, evaluation_valid_until, availability_revision,
                        source_checked_at, profile_version, evaluation_date, evaluated_at,
                        engine_version, input_schema_version, input_facts, input_digest,
                        outcome, checks, explanation_en
                    ) VALUES (
                        %s, %s, %s, now() + INTERVAL '7 days', 1,
                        now(), %s, CURRENT_DATE, now(),
                        'v2.0', 1, %s, %s,
                        %s, %s, %s
                    )
                    RETURNING id;
                """, (
                    eval_uuid, current_user.id, pv_uuid, profile_version,
                    json.dumps(profile_facts, default=str), eval_result["inputDigest"],
                    new_outcome, json.dumps(eval_result["checks"]), eval_result["explanation"]
                ))
                evaluation_id = str(eval_uuid)

                # Generate notification if outcome changed
                if prev_outcome and prev_outcome != new_outcome:
                    notif_type = "scheme" if new_outcome == "eligible" else "warning"
                    notif_title = f"Eligibility Update: {name}" if new_outcome == "eligible" else f"Eligibility Advisory: {name}"
                    notif_desc = (
                        f"Your status for {name} has updated to Eligible based on your latest citizen facts."
                        if new_outcome == "eligible"
                        else f"Your status for {name} is now {new_outcome.replace('_', ' ').title()} based on your latest citizen facts."
                    )
                    today_str = date.today().isoformat()
                    change_event_key = f"elig_change_{current_user.id}_{pv_uuid}_{new_outcome}_{today_str}"
                    cur.execute("""
                        INSERT INTO benefo.notifications (
                            user_id, event_key, type, title, description, policy_version_id, created_at
                        ) VALUES (
                            %s, %s, %s, %s, %s, %s, now()
                        )
                        ON CONFLICT (user_id, event_key) DO NOTHING;
                    """, (current_user.id, change_event_key, notif_type, notif_title, notif_desc, pv_uuid))

    return {
        "success": True,
        "evaluationId": evaluation_id,
        "status": eval_result["status"],
        "isVerified": is_verified,
        "policyStatus": "verified" if is_verified else "provisional",
        "schemeId": s_public_id,
        "schemeName": name,
        "financialBenefit": fin_benefit,
        "satisfiedConditions": eval_result["satisfiedConditions"],
        "unsatisfiedConditions": eval_result["unsatisfiedConditions"],
        "missingConditions": eval_result["missingConditions"],
        "missingFields": eval_result["missingFields"],
        "requiredDocuments": req_docs,
        "officialUrl": official_url,
        "explanation": eval_result["explanation"],
    }
