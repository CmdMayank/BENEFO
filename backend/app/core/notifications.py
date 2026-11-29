"""
BENEFO Notification Generation Engine
Generates durable in-app notifications for:
- Document expiry warnings
- Missing required documents for eligible schemes
- Newly matching published schemes
- Completed document processing

Guarantees:
- Deduplication via unique event_key
- Deterministic eligibility grounding
- Never fabricates payment/credit confirmations or official verification
"""
from datetime import date, datetime, timedelta, timezone
import json
import logging
from typing import Any, Dict, List, Optional
import uuid

from app.core.db import get_db_connection
from app.core.eligibility import evaluate_scheme_eligibility

logger = logging.getLogger(__name__)


def generate_document_expiry_notifications(user_id: str) -> int:
    """
    Scans citizen documents and generates warning notifications for documents
    expiring within 30 days or already expired.
    """
    now = datetime.now(timezone.utc)
    today = date.today()
    threshold = today + timedelta(days=30)
    generated = 0

    with get_db_connection(user_id=user_id, role="benefo_worker") as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT id, name, expires_on, state
                FROM benefo.documents
                WHERE user_id = %s
                  AND expires_on IS NOT NULL
                  AND expires_on <= %s
                  AND state <> 'deletion_pending';
            """, (user_id, threshold))
            rows = cur.fetchall()

            for doc_id, name, exp_date, state in rows:
                event_key = f"doc_expiry_{doc_id}_{exp_date.isoformat()}"
                title = f"Document Expiry Advisory: {name}"
                desc = (
                    f"Your {name} expired on {exp_date.isoformat()}. Please renew to avoid scheme application delays."
                    if exp_date <= today
                    else f"Your {name} expires on {exp_date.isoformat()} (within 30 days). Please renew soon."
                )

                cur.execute("""
                    INSERT INTO benefo.notifications (
                        user_id, event_key, type, title, description, document_id, created_at
                    ) VALUES (
                        %s, %s, 'warning', %s, %s, %s, %s
                    )
                    ON CONFLICT (user_id, event_key) DO NOTHING
                    RETURNING id;
                """, (user_id, event_key, title, desc, doc_id, now))
                if cur.fetchone():
                    generated += 1

    return generated


def generate_scheme_match_and_missing_doc_notifications(
    user_id: str,
    profile_dict: Dict[str, Any],
) -> int:
    """
    Evaluates citizen against published schemes and generates:
    1. Scheme match notifications for newly eligible schemes.
    2. Missing document advisory notifications for eligible schemes with unfulfilled document requirements.
    """
    now = datetime.now(timezone.utc)
    generated = 0

    # 1. Fetch published schemes
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT
                    s.id, s.public_id, pv.id, pv.name, pv.financial_benefit, pv.rules,
                    COALESCE(
                        (SELECT array_agg(pr.label) FROM benefo.policy_requirements pr WHERE pr.policy_version_id = pv.id),
                        '{}'::text[]
                    ) as req_docs,
                    COALESCE(
                        (SELECT array_agg(pr.document_type_codes) FROM benefo.policy_requirements pr WHERE pr.policy_version_id = pv.id AND pr.mandatory = true),
                        '{}'::text[][]
                    ) as mandatory_types
                FROM benefo.schemes s
                JOIN benefo.policy_versions pv ON s.current_policy_id = pv.id
                WHERE s.active = true AND pv.state = 'published'
                ORDER BY pv.name ASC;
            """)
            scheme_rows = cur.fetchall()

    # 2. Fetch user's uploaded document types
    user_doc_types = set()
    with get_db_connection(user_id=user_id) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT DISTINCT document_type
                FROM benefo.documents
                WHERE user_id = %s AND state IN ('extracted', 'uploaded', 'processing');
            """, (user_id,))
            for (dt,) in cur.fetchall():
                user_doc_types.add(dt)

    # 3. Evaluate each scheme
    with get_db_connection(user_id=user_id, role="benefo_worker") as conn:
        with conn.cursor() as cur:
            for s_id, public_id, pv_id, name, fin_benefit, rules_json, req_docs, mandatory_types in scheme_rows:
                is_flagship = public_id in ("pm-kisan", "ayushman-bharat", "pm-awas-gramin", "sukanya-samriddhi", "up-kisan-pension")
                eval_res = evaluate_scheme_eligibility(
                    rules_json=rules_json,
                    profile_dict=profile_dict,
                    scheme_metadata={"name": name},
                )

                # Definitive eligibility notifications are restricted to verified flagship policies
                if eval_res["status"] == "eligible" and is_flagship:
                    # Check if match notification already sent
                    event_key = f"scheme_match_{user_id}_{public_id}_{pv_id}"
                    title = f"New Scheme Match: {name}"
                    desc = f"Based on your citizen profile, you are eligible for {fin_benefit or 'assistance'} under {name}."

                    cur.execute("""
                        INSERT INTO benefo.notifications (
                            user_id, event_key, type, title, description, policy_version_id, created_at
                        ) VALUES (
                            %s, %s, 'scheme', %s, %s, %s, %s
                        )
                        ON CONFLICT (user_id, event_key) DO NOTHING
                        RETURNING id;
                    """, (user_id, event_key, title, desc, pv_id, now))
                    if cur.fetchone():
                        generated += 1

                    # Check for missing mandatory documents
                    missing = []
                    for doc_list in mandatory_types:
                        # doc_list is a list of acceptable types, e.g. ['identity_proof']
                        if not any(dt in user_doc_types for dt in doc_list):
                            missing.append(doc_list[0].replace('_', ' ').title())

                    if missing:
                        miss_key = f"missing_doc_{user_id}_{public_id}"
                        miss_title = f"Action Required: Documents for {name}"
                        miss_desc = f"To complete your application for {name}, please upload required documents: {', '.join(missing[:2])}."

                        cur.execute("""
                            INSERT INTO benefo.notifications (
                                user_id, event_key, type, title, description, policy_version_id, created_at
                            ) VALUES (
                                %s, %s, 'warning', %s, %s, %s, %s
                            )
                            ON CONFLICT (user_id, event_key) DO NOTHING
                            RETURNING id;
                        """, (user_id, miss_key, miss_title, miss_desc, pv_id, now))
                        if cur.fetchone():
                            generated += 1

    return generated
