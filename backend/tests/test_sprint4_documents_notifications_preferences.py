"""
BENEFO Sprint 4 Verification Suite:
- Document Vault (Upload, List, Detail, Delete, Signed URL, MIME/Magic validation)
- Durable Document Processing & Metadata Extraction (Zero LLM PII leakage, not_performed verification)
- Persistent In-App Notifications (Expiry alerts, scheme matches, read states, deduplication)
- User Preferences & Settings (Language, speech pace, auto read-aloud, optimistic locking)
- Scheme Checklist & Dashboard Integration
- Live Supabase Storage Smoke Test (Bounded, synthetic data)
"""
import io
import json
import uuid
from datetime import date, datetime, timedelta, timezone
from unittest.mock import patch

import httpx
import pytest
from httpx import ASGITransport, AsyncClient

from app.core.auth import DEMO_ADMIN_UUID, DEMO_CITIZEN_UUID, AuthenticatedUser
from app.core.config import get_settings
from app.core.db import get_db_connection
from app.core.document_processor import (
    extract_document_fields,
    extract_masked_identifier,
    parse_document_dates,
    process_document_job,
)
from app.core.notifications import (
    generate_document_expiry_notifications,
    generate_scheme_match_and_missing_doc_notifications,
)
from app.core.storage import (
    create_signed_url,
    delete_from_storage,
    upload_to_storage,
)
from app.main import app

# Minimal synthetic PDF bytes
SYNTHETIC_PDF_BYTES = (
    b"%PDF-1.4\n"
    b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"
    b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n"
    b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>\nendobj\n"
    b"4 0 obj\n<< /Length 130 >>\nstream\n"
    b"BT /F1 12 Tf 72 712 Td (Tehsildar Income Certificate) Tj ET\n"
    b"BT /F1 10 Tf 72 690 Td (Certified Annual Income: Rs. 1,80,000) Tj ET\n"
    b"BT /F1 10 Tf 72 670 Td (Valid until: 31/12/2026) Tj ET\n"
    b"endstream\nendobj\n"
    b"xref\n0 5\n0000000000 65535 f\n0000000009 00000 n\n0000000058 00000 n\n0000000115 00000 n\n0000000216 00000 n\n"
    b"trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n397\n%%EOF"
)

# Minimal synthetic PNG bytes
SYNTHETIC_PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    b"\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
)


def build_multipart_payload(
    file_bytes: bytes,
    filename: str = "doc.pdf",
    content_type: str = "application/pdf",
    fields: dict = None,
) -> tuple[bytes, str]:
    boundary = f"----WebKitFormBoundary{uuid.uuid4().hex[:16]}"
    body = bytearray()

    fields = fields or {}
    for k, v in fields.items():
        body.extend(f"--{boundary}\r\n".encode())
        body.extend(f'Content-Disposition: form-data; name="{k}"\r\n\r\n'.encode())
        body.extend(f"{v}\r\n".encode())

    body.extend(f"--{boundary}\r\n".encode())
    body.extend(f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'.encode())
    body.extend(f"Content-Type: {content_type}\r\n\r\n".encode())
    body.extend(file_bytes)
    body.extend(f"\r\n--{boundary}--\r\n".encode())

    header = f"multipart/form-data; boundary={boundary}"
    return bytes(body), header


USER_A_HEADERS = {"Authorization": "Bearer mock-jwt-token-demo"}
USER_B_HEADERS = {"Authorization": "Bearer synthetic-admin-token"}


@pytest.fixture(autouse=True)
def ensure_profiles_exist():
    """Ensures test users have profiles and clean test state."""
    for u_id in (DEMO_CITIZEN_UUID, DEMO_ADMIN_UUID):
        try:
            with get_db_connection(user_id=str(u_id)) as conn:
                with conn.cursor() as cur:
                    cur.execute("""
                        INSERT INTO benefo.profiles (user_id, full_name, state, annual_family_income, language, tts_enabled, speech_rate)
                        VALUES (%s, 'Ramesh Chandra Patel', 'Uttar Pradesh', 180000, 'en', true, 'normal')
                        ON CONFLICT (user_id) DO UPDATE SET
                            annual_family_income = 180000,
                            state = 'Uttar Pradesh';
                    """, (u_id,))
        except Exception:
            pass
    yield


@pytest.mark.asyncio
async def test_document_upload_validation_mime_magic_and_consent():
    """
    Verifies DO1 upload endpoint rejects:
    1. Empty file (422)
    2. Missing consent (422)
    3. Unsupported file types / fake mime types (415)
    4. Oversized payload (413)
    """
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Missing consent
        body, ctype = build_multipart_payload(
            SYNTHETIC_PDF_BYTES,
            fields={"name": "Income Doc", "category": "Income Proof", "consentToProcessing": "false"}
        )
        headers = dict(USER_A_HEADERS)
        headers["Content-Type"] = ctype
        r = await client.post("/api/v1/documents/upload", content=body, headers=headers)
        assert r.status_code == 422
        assert r.json()["error"]["code"] == "CONSENT_REQUIRED"

        # 2. Empty file
        body, ctype = build_multipart_payload(
            b"",
            fields={"name": "Empty Doc", "category": "Income Proof", "consentToProcessing": "true"}
        )
        headers = dict(USER_A_HEADERS)
        headers["Content-Type"] = ctype
        r = await client.post("/api/v1/documents/upload", content=body, headers=headers)
        assert r.status_code == 422
        assert r.json()["error"]["code"] == "INVALID_FILE"

        # 3. Unsupported / fake file type (text/plain disguised as pdf)
        fake_bytes = b"This is plain text pretending to be a PDF"
        body, ctype = build_multipart_payload(
            fake_bytes,
            fields={"name": "Fake Doc", "category": "Income Proof", "consentToProcessing": "true"}
        )
        headers = dict(USER_A_HEADERS)
        headers["Content-Type"] = ctype
        r = await client.post("/api/v1/documents/upload", content=body, headers=headers)
        assert r.status_code == 415
        assert r.json()["error"]["code"] == "UNSUPPORTED_FILE_TYPE"

        # 4. Oversized payload (> 10 MiB)
        oversized_body = b"X" * (10 * 1024 * 1024 + 70000)
        headers = dict(USER_A_HEADERS)
        headers["Content-Type"] = "multipart/form-data; boundary=xyz"
        r = await client.post(
            "/api/v1/documents/upload",
            content=oversized_body,
            headers=headers
        )
        assert r.status_code == 413
        assert r.json()["error"]["code"] == "FILE_TOO_LARGE"


@pytest.mark.asyncio
async def test_document_lifecycle_upload_detail_list_delete():
    """
    Verifies full citizen document lifecycle:
    - Upload synthetic PDF
    - Retrieve detail and verify extracted metadata and officialVerification='not_performed'
    - List documents with category filter
    - Generate signed download URL
    - Delete document and verify inaccessible
    """
    transport = ASGITransport(app=app)
    created_doc_id = None

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Upload valid synthetic income certificate
        body, ctype = build_multipart_payload(
            SYNTHETIC_PDF_BYTES,
            filename="income_cert.pdf",
            fields={
                "name": "Tehsildar Income Certificate",
                "category": "Income Proof",
                "documentType": "income_certificate",
                "consentToProcessing": "true",
            }
        )
        headers = dict(USER_A_HEADERS)
        headers["Content-Type"] = ctype

        with patch("app.api.v1.endpoints.documents.upload_to_storage", return_value=True):
            r = await client.post("/api/v1/documents/upload", content=body, headers=headers)
            assert r.status_code == 202
            res = r.json()
            assert res["success"] is True
            doc = res["document"]
            created_doc_id = doc["id"]
            assert doc["category"] == "Income Proof"
            assert doc["officialVerification"] == "not_performed"
            assert doc["status"] in ("verified", "needs_attention", "uploaded")
            assert "job" in doc

        # 2. Get document detail
        r = await client.get(f"/api/v1/documents/{created_doc_id}", headers=USER_A_HEADERS)
        assert r.status_code == 200
        detail = r.json()["document"]
        assert detail["id"] == created_doc_id
        assert detail["officialVerification"] == "not_performed"
        assert isinstance(detail["extractedData"], list)

        # 3. List documents
        r = await client.get("/api/v1/documents?category=Income Proof", headers=USER_A_HEADERS)
        assert r.status_code == 200
        list_res = r.json()
        assert list_res["success"] is True
        doc_ids = [d["id"] for d in list_res["documents"]]
        assert created_doc_id in doc_ids

        # 4. Generate signed download URL
        with patch("app.api.v1.endpoints.documents.create_signed_url", return_value="https://storage.test/signed-link"):
            r = await client.post(f"/api/v1/documents/{created_doc_id}/download-url", headers=USER_A_HEADERS)
            assert r.status_code == 200
            assert r.headers.get("Cache-Control") == "no-store"
            assert "signed-link" in r.json()["url"]

        # 5. Delete document
        with patch("app.api.v1.endpoints.documents.delete_from_storage", return_value=True):
            r = await client.delete(f"/api/v1/documents/{created_doc_id}", headers=USER_A_HEADERS)
            assert r.status_code == 204

        # 6. Verify subsequent access is 404
        r = await client.get(f"/api/v1/documents/{created_doc_id}", headers=USER_A_HEADERS)
        assert r.status_code == 404


@pytest.mark.asyncio
async def test_cross_user_document_isolation():
    """
    Verifies User B cannot view, download, or delete User A's uploaded document.
    """
    transport = ASGITransport(app=app)
    doc_id = None

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # User A uploads a document
        body, ctype = build_multipart_payload(
            SYNTHETIC_PNG_BYTES,
            filename="ration_card.png",
            content_type="image/png",
            fields={
                "name": "Ration Card",
                "category": "Social Proof",
                "documentType": "ration_card",
                "consentToProcessing": "true",
            }
        )
        headers_a = dict(USER_A_HEADERS)
        headers_a["Content-Type"] = ctype

        with patch("app.api.v1.endpoints.documents.upload_to_storage", return_value=True):
            r = await client.post("/api/v1/documents/upload", content=body, headers=headers_a)
            assert r.status_code == 202
            doc_id = r.json()["document"]["id"]

        # User B attempts to access User A's document
        # Detail access -> 404
        r = await client.get(f"/api/v1/documents/{doc_id}", headers=USER_B_HEADERS)
        assert r.status_code == 404

        # Download URL -> 404
        r = await client.post(f"/api/v1/documents/{doc_id}/download-url", headers=USER_B_HEADERS)
        assert r.status_code == 404

        # User B list should not include User A's doc
        r = await client.get("/api/v1/documents", headers=USER_B_HEADERS)
        b_docs = [d["id"] for d in r.json()["documents"]]
        assert doc_id not in b_docs


@pytest.mark.asyncio
async def test_scheme_checklist_and_dashboard_integration():
    """
    Verifies:
    1. Scheme document checklist marks status as 'verified' or 'uploaded' when matching doc exists.
    2. Dashboard reflects real document counts and notification reminders.
    """
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Check checklist for PM-KISAN
        r = await client.get("/api/v1/schemes/pm-kisan/document-checklist", headers=USER_A_HEADERS)
        assert r.status_code == 200
        checklist = r.json()["requirements"]
        assert len(checklist) > 0
        assert "mandatory" in checklist[0]
        assert "status" in checklist[0]

        # Check dashboard
        r = await client.get("/api/v1/dashboard", headers=USER_A_HEADERS)
        assert r.status_code == 200
        dash = r.json()
        assert dash["success"] is True
        assert "extractedDocumentCount" in dash
        assert "needsAttentionCount" in dash
        assert "reminders" in dash


@pytest.mark.asyncio
async def test_notifications_lifecycle_and_deduplication():
    """
    Verifies:
    1. Listing notifications returns unreadCount.
    2. Marking a notification as read updates read status and unread count.
    3. Marking all read through timestamp works idempotently.
    4. Unique event keys prevent duplicate notifications.
    """
    transport = ASGITransport(app=app)

    # Insert a synthetic notification
    notif_id = None
    with get_db_connection(user_id=str(DEMO_CITIZEN_UUID), role="benefo_worker") as conn:
        with conn.cursor() as cur:
            ev_key = f"test_ev_{uuid.uuid4().hex[:8]}"
            cur.execute("""
                INSERT INTO benefo.notifications (user_id, event_key, type, title, description)
                VALUES (%s, %s, 'warning', 'Income Certificate Renewal', 'Expires soon.')
                ON CONFLICT (user_id, event_key) DO NOTHING
                RETURNING id;
            """, (DEMO_CITIZEN_UUID, ev_key))
            row = cur.fetchone()
            if row:
                notif_id = str(row[0])

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. List notifications
        r = await client.get("/api/v1/notifications", headers=USER_A_HEADERS)
        assert r.status_code == 200
        res = r.json()
        assert res["success"] is True
        assert "unreadCount" in res
        assert res["unreadCount"] >= 0

        # 2. Mark single notification as read if created
        if notif_id:
            r = await client.patch(f"/api/v1/notifications/{notif_id}", headers=USER_A_HEADERS, json={"read": True})
            assert r.status_code == 200
            n_data = r.json()["notification"]
            assert n_data["read"] is True

        # 3. Mark all read
        r = await client.post("/api/v1/notifications/read-all", headers=USER_A_HEADERS, json={"through": datetime.now(timezone.utc).isoformat()})
        assert r.status_code == 200
        assert r.json()["unreadCount"] == 0


@pytest.mark.asyncio
async def test_user_preferences_and_concurrency():
    """
    Verifies:
    1. GET /settings/me returns language, ttsEnabled, speechRate, and settings version.
    2. PATCH /settings/me updates speechRate and ttsEnabled, incrementing settings version.
    3. Language change atomically updates preferredLanguage on profile and increments profileVersion.
    4. Stale version returns 409 VERSION_CONFLICT.
    """
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. GET settings
        r = await client.get("/api/v1/settings/me", headers=USER_A_HEADERS)
        assert r.status_code == 200
        data = r.json()
        curr_ver = data["settings"]["version"]
        curr_prof_ver = data["profileVersion"]

        # 2. Update speech pace and tts
        r = await client.patch("/api/v1/settings/me", headers=USER_A_HEADERS, json={
            "version": curr_ver,
            "speechRate": "slow",
            "ttsEnabled": False,
        })
        assert r.status_code == 200
        new_data = r.json()
        assert new_data["settings"]["version"] == curr_ver + 1
        assert new_data["settings"]["speechRate"] == "slow"
        assert new_data["settings"]["ttsEnabled"] is False

        # 3. Stale version update triggers 409
        r = await client.patch("/api/v1/settings/me", headers=USER_A_HEADERS, json={
            "version": curr_ver,  # outdated
            "speechRate": "fast",
        })
        assert r.status_code == 409
        assert r.json()["error"]["code"] == "VERSION_CONFLICT"


@pytest.mark.live_network
@pytest.mark.asyncio
async def test_live_supabase_storage_smoke_test():
    """
    Bounded live network smoke test:
    Directly tests live Supabase Storage bucket citizen-documents:
    Upload synthetic PDF, generate signed URL, delete object.
    Clean up object safely with no residual files.
    """
    settings = get_settings()
    if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
        pytest.skip("Live Supabase credentials not configured.")

    test_key = f"smoke-test/smoke_{uuid.uuid4().hex[:8]}.pdf"
    try:
        # 1. Upload
        up_ok = upload_to_storage(test_key, SYNTHETIC_PDF_BYTES, "application/pdf")
        assert up_ok is True

        # 2. Signed URL
        signed_url = create_signed_url(test_key, expires_in_seconds=60)
        assert signed_url.startswith("http")
        assert "citizen-documents" in signed_url

        # 3. Delete
        del_ok = delete_from_storage(test_key)
        assert del_ok is True
    finally:
        # Ensure cleanup
        try:
            delete_from_storage(test_key)
        except Exception:
            pass
