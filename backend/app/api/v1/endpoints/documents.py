"""
BENEFO Document Vault Endpoints
Implements authenticated upload, list, detail, deletion, and signed download URLs.
Enforces private Supabase Storage, MIME & magic bytes validation, owner isolation,
and consent verification.
"""
from datetime import datetime, timezone
import email
from email.policy import default as email_default
import hashlib
import json
import logging
import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, Header, Query, Request, Response, status

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.db import get_db_connection
from app.core.document_processor import process_document_job
from app.core.errors import AppException, ResourceNotFoundException
from app.core.storage import (
    MAX_FILE_BYTES,
    STORAGE_BUCKET,
    create_signed_url,
    delete_from_storage,
    upload_to_storage,
)
from app.api.v1.endpoints.profile import (
    COLUMNS as PROFILE_COLUMNS,
    row_to_profile_dict,
)

logger = logging.getLogger(__name__)

router = APIRouter()

# Valid MIME types and corresponding magic signatures
MIME_SIGNATURES = {
    "application/pdf": b"%PDF-",
    "image/jpeg": b"\xff\xd8\xff",
    "image/png": b"\x89PNG\r\n\x1a\n",
}

# DB Allowed Category Mapping
CATEGORY_MAP = {
    "Identity Proof": "Identity Proof",
    "Income Proof": "Income Proof",
    "Land Records": "Land Records",
    "Asset Proof": "Land Records",
    "Caste Certificate": "Caste Certificate",
    "Bank Documents": "Bank Documents",
    "Financial Proof": "Bank Documents",
    "Social Proof": "Other",
    "Education Proof": "Other",
    "Other": "Other",
}

# DB Allowed Document Types
DOC_TYPES = {
    "identity_proof", "income_certificate", "land_record", "ration_card",
    "bank_passbook", "birth_certificate", "domicile_certificate",
    "education_proof", "other"
}


def parse_multipart_body(raw_body: bytes, content_type_header: str) -> Dict[str, Any]:
    """
    Parses multipart/form-data using Python's standard library email parser.
    Zero external dependencies required.
    """
    data: Dict[str, Any] = {}
    full_message_bytes = (
        b"Content-Type: " + content_type_header.encode("latin1") + b"\r\n\r\n" + raw_body
    )
    msg = email.message_from_bytes(full_message_bytes, policy=email_default)

    for part in msg.iter_parts():
        disp = part.get("Content-Disposition", "")
        name = part.get_param("name", header="content-disposition")
        filename = part.get_filename()

        if filename:
            # File part
            data["file_bytes"] = part.get_payload(decode=True)
            data["filename"] = filename
            data["content_type"] = part.get_content_type()
        elif name:
            # Form field part
            payload = part.get_payload(decode=True)
            text_val = payload.decode("utf-8", errors="replace").strip() if payload else ""
            data[name] = text_val

    return data


def format_file_size(byte_size: int) -> str:
    if byte_size < 1024:
        return f"{byte_size} B"
    elif byte_size < 1024 * 1024:
        return f"{byte_size / 1024:.1f} KB"
    else:
        return f"{byte_size / (1024 * 1024):.1f} MB"


def row_to_document_dict(doc_row: tuple, job_row: Optional[tuple] = None) -> Dict[str, Any]:
    (
        d_id, u_id, name, doc_type, category, obj_key, bucket, byte_size,
        mime_type, chash, state, consent_at, consent_ver, expires_on,
        masked_number, cur_job_id, purge_after, created_at, updated_at
    ) = doc_row

    # Extracted data and issues from job
    extracted_data = []
    consistency_issues = []
    job_dict = None
    if job_row:
        j_id, j_state, j_attempt, j_fields, j_issues, j_err, j_created, j_finished = job_row
        extracted_data = j_fields if isinstance(j_fields, list) else json.loads(j_fields or "[]")
        consistency_issues = j_issues if isinstance(j_issues, list) else json.loads(j_issues or "[]")
        job_dict = {
            "id": str(j_id),
            "status": j_state,
            "attempt": j_attempt,
            "createdAt": j_created.isoformat() if j_created else None,
            "finishedAt": j_finished.isoformat() if j_finished else None,
            "error": j_err,
        }

    # Frontend status mapping
    status_val = "uploaded"
    notes = "Document uploaded. Verification and extraction completed."
    if state == "extracted":
        status_val = "verified"
        notes = "AI Document Intelligence successfully verified the document details against your citizen profile."
    elif state == "needs_attention":
        status_val = "needs_attention"
        notes = f"Certificate expires soon on {expires_on.isoformat() if expires_on else 'N/A'}. Please renew early."
    elif state == "processing":
        status_val = "processing"
        notes = "Extraction and compliance cross-check in progress."

    return {
        "id": str(d_id),
        "name": name,
        "category": category,
        "documentType": doc_type,
        "documentNumber": masked_number or "PENDING-OCR",
        "fileSize": format_file_size(byte_size),
        "fileSizeBytes": byte_size,
        "fileType": mime_type,
        "uploadDate": created_at.strftime("%Y-%m-%d") if created_at else None,
        "createdAt": created_at.isoformat() if created_at else None,
        "expiresAt": expires_on.isoformat() if expires_on else None,
        "status": status_val,
        "verificationNotes": notes,
        "officialVerification": "not_performed",
        "job": job_dict,
        "extractedData": extracted_data,
        "consistencyIssues": consistency_issues,
    }


@router.post("/documents/upload", status_code=status.HTTP_202_ACCEPTED)
async def upload_document(
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    content_type_header = request.headers.get("content-type", "")
    body_bytes = await request.body()

    # 1. Total body size check
    if len(body_bytes) > MAX_FILE_BYTES + 65536:
        raise AppException(
            status_code=413,
            message="Uploaded file exceeds the maximum 10 MiB limit.",
            code="FILE_TOO_LARGE",
        )

    # 2. Parse multipart form data
    form_data = {}
    if "multipart/form-data" in content_type_header:
        form_data = parse_multipart_body(body_bytes, content_type_header)
    elif "application/json" in content_type_header:
        form_data = json.loads(body_bytes.decode("utf-8"))

    file_bytes = form_data.get("file_bytes") or b""
    filename = form_data.get("filename") or "document.pdf"
    name = (form_data.get("name") or filename.rsplit(".", 1)[0])[:120].strip()
    raw_category = form_data.get("category") or "Identity Proof"
    raw_doc_type = form_data.get("documentType") or "identity_proof"
    consent = form_data.get("consentToProcessing")

    # Consent validation (literal true / "true" / "1")
    if str(consent).lower() not in ("true", "1", "yes"):
        raise AppException(
            status_code=422,
            message="Explicit citizen consent to document processing is required.",
            code="CONSENT_REQUIRED",
        )

    # File size validation
    byte_size = len(file_bytes)
    if byte_size == 0:
        raise AppException(
            status_code=422,
            message="Empty file upload is not allowed.",
            code="INVALID_FILE",
        )
    if byte_size > MAX_FILE_BYTES:
        raise AppException(
            status_code=413,
            message=f"File size {byte_size} bytes exceeds the 10 MiB limit.",
            code="FILE_TOO_LARGE",
        )

    # Magic byte and MIME verification
    detected_mime = None
    for mime, sig in MIME_SIGNATURES.items():
        if file_bytes.startswith(sig):
            detected_mime = mime
            break

    if not detected_mime:
        raise AppException(
            status_code=415,
            message="Unsupported file type. Only genuine PDF, JPEG, and PNG files are allowed.",
            code="UNSUPPORTED_FILE_TYPE",
        )

    # Category normalization
    category = CATEGORY_MAP.get(raw_category, "Other")

    # Doc type normalization
    doc_type = raw_doc_type.lower().replace("-", "_").replace(" ", "_")
    if doc_type not in DOC_TYPES:
        doc_type = "identity_proof" if "identity" in doc_type else "other"

    # Compute hash and object key
    content_hash = hashlib.sha256(file_bytes).hexdigest()
    doc_id = uuid.uuid4()
    job_id = uuid.uuid4()
    ext = "pdf" if detected_mime == "application/pdf" else ("png" if detected_mime == "image/png" else "jpg")
    object_key = f"{current_user.id}/{doc_id}.{ext}"

    # 3. Upload to private Supabase Storage
    upload_to_storage(object_key, file_bytes, detected_mime)

    # 4. Insert into database
    now = datetime.now(timezone.utc)
    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            # Insert document
            cur.execute("""
                INSERT INTO benefo.documents (
                    id, user_id, name, document_type, category, object_key,
                    storage_bucket, byte_size, mime_type, content_hash, state,
                    consent_at, consent_version, created_at, updated_at
                ) VALUES (
                    %s, %s, %s, %s, %s, %s,
                    %s, %s, %s, %s, 'uploaded',
                    %s, 'v1', %s, %s
                );
            """, (
                doc_id, current_user.id, name, doc_type, category, object_key,
                STORAGE_BUCKET, byte_size, detected_mime, content_hash,
                now, now, now
            ))

            # Insert job
            cur.execute("""
                INSERT INTO benefo.document_jobs (
                    id, user_id, document_id, state, attempt, created_at, updated_at
                ) VALUES (
                    %s, %s, %s, 'processing', 1, %s, %s
                );
            """, (job_id, current_user.id, doc_id, now, now))

            # Link current job
            cur.execute("""
                UPDATE benefo.documents
                SET current_job_id = %s
                WHERE id = %s AND user_id = %s;
            """, (job_id, doc_id, current_user.id))

    # 5. Fetch profile for consistency check
    profile_dict = {}
    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            cur.execute(f"SELECT {', '.join(PROFILE_COLUMNS)} FROM benefo.profiles WHERE user_id = %s;", (current_user.id,))
            p_row = cur.fetchone()
            if p_row:
                profile_dict = row_to_profile_dict(p_row, PROFILE_COLUMNS)

    # 6. Execute durable document processing
    job_result = process_document_job(
        user_id=str(current_user.id),
        document_id=str(doc_id),
        job_id=str(job_id),
        content=file_bytes,
        mime_type=detected_mime,
        doc_type=doc_type,
        doc_name=name,
        profile_dict=profile_dict,
    )

    doc_response = {
        "id": str(doc_id),
        "name": name,
        "category": category,
        "documentType": doc_type,
        "documentNumber": job_result["maskedNumber"] or "PENDING-OCR",
        "fileSize": format_file_size(byte_size),
        "fileSizeBytes": byte_size,
        "fileType": detected_mime,
        "uploadDate": now.strftime("%Y-%m-%d"),
        "createdAt": now.isoformat(),
        "expiresAt": job_result["expiresOn"],
        "status": "verified" if job_result["status"] == "extracted" else job_result["status"],
        "verificationNotes": job_result["verificationNotes"],
        "officialVerification": "not_performed",
        "job": {
            "id": str(job_id),
            "status": "completed",
            "attempt": 1,
            "createdAt": now.isoformat(),
            "finishedAt": now.isoformat(),
            "error": None,
        },
        "extractedData": job_result["extractedFields"],
        "consistencyIssues": job_result["consistencyIssues"],
    }

    return {
        "success": True,
        "jobId": str(job_id),
        "document": doc_response,
    }


@router.get("/documents")
async def list_documents(
    category: Optional[str] = Query(None),
    documentType: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            sql = """
                SELECT
                    d.id, d.user_id, d.name, d.document_type, d.category, d.object_key,
                    d.storage_bucket, d.byte_size, d.mime_type, d.content_hash, d.state,
                    d.consent_at, d.consent_version, d.expires_on, d.masked_number,
                    d.current_job_id, d.purge_after, d.created_at, d.updated_at,
                    j.id, j.state, j.attempt, j.extracted_fields, j.consistency_issues,
                    j.error_message, j.created_at, j.finished_at
                FROM benefo.documents d
                LEFT JOIN benefo.document_jobs j ON d.current_job_id = j.id
                WHERE d.user_id = %s
                  AND d.deleted_at IS NULL
                  AND d.state <> 'deletion_pending'
            """
            params: List[Any] = [current_user.id]

            if category and category.lower() not in ("all", "all categories"):
                db_cat = CATEGORY_MAP.get(category, category)
                sql += " AND d.category = %s"
                params.append(db_cat)

            if documentType:
                sql += " AND d.document_type = %s"
                params.append(documentType)

            if status_filter:
                sql += " AND d.state = %s"
                params.append(status_filter)

            sql += " ORDER BY d.created_at DESC, d.id DESC;"
            cur.execute(sql, params)
            rows = cur.fetchall()

    documents = []
    for r in rows:
        doc_part = r[:19]
        job_part = r[19:] if r[19] is not None else None
        documents.append(row_to_document_dict(doc_part, job_part))

    return {
        "success": True,
        "documents": documents,
        "count": len(documents),
        "page": {"nextCursor": None, "hasMore": False},
    }


@router.get("/documents/{document_id}")
async def get_document_detail(
    document_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT
                    d.id, d.user_id, d.name, d.document_type, d.category, d.object_key,
                    d.storage_bucket, d.byte_size, d.mime_type, d.content_hash, d.state,
                    d.consent_at, d.consent_version, d.expires_on, d.masked_number,
                    d.current_job_id, d.purge_after, d.created_at, d.updated_at,
                    j.id, j.state, j.attempt, j.extracted_fields, j.consistency_issues,
                    j.error_message, j.created_at, j.finished_at
                FROM benefo.documents d
                LEFT JOIN benefo.document_jobs j ON d.current_job_id = j.id
                WHERE d.id = %s AND d.user_id = %s
                  AND d.deleted_at IS NULL
                  AND d.state <> 'deletion_pending';
            """, (document_id, current_user.id))
            row = cur.fetchone()
            if not row:
                raise ResourceNotFoundException(f"Document '{document_id}' not found.")

    doc_part = row[:19]
    job_part = row[19:] if row[19] is not None else None
    return {
        "success": True,
        "document": row_to_document_dict(doc_part, job_part),
    }


@router.delete("/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    now = datetime.now(timezone.utc)
    object_key = None

    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT object_key, state FROM benefo.documents
                WHERE id = %s AND user_id = %s;
            """, (document_id, current_user.id))
            row = cur.fetchone()
            if not row:
                return Response(status_code=status.HTTP_204_NO_CONTENT)
            object_key, state = row

    # Delete from Supabase Storage
    if object_key:
        delete_from_storage(object_key)

    # Mark deleted in database
    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT set_config('benefo.allow_deletion_pending', 'true', true);")
            cur.execute("""
                UPDATE benefo.documents
                SET state = 'deletion_pending',
                    deleted_at = %s,
                    updated_at = %s
                WHERE id = %s AND user_id = %s;
            """, (now, now, document_id, current_user.id))

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/documents/{document_id}/download-url")
async def get_download_url(
    document_id: str,
    response: Response,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT object_key, state FROM benefo.documents
                WHERE id = %s AND user_id = %s
                  AND deleted_at IS NULL
                  AND state <> 'deletion_pending';
            """, (document_id, current_user.id))
            row = cur.fetchone()
            if not row:
                raise ResourceNotFoundException(f"Document '{document_id}' not found.")
            object_key = row[0]

    signed_url = create_signed_url(object_key, expires_in_seconds=60)
    response.headers["Cache-Control"] = "no-store"

    now = datetime.now(timezone.utc)
    expires_at = now.replace(second=(now.second + 60) % 60)

    return {
        "success": True,
        "url": signed_url,
        "expiresAt": expires_at.isoformat(),
    }
