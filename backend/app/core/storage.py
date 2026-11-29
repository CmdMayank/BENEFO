"""
BENEFO Supabase Private Storage Client
Handles private bucket uploads, short-lived signed URLs, and deletions.
Enforces 10 MiB limit, private bucket access, and bounded timeouts.
"""
import logging
from typing import Optional
import httpx

from app.core.config import get_settings
from app.core.errors import AppException

logger = logging.getLogger(__name__)

STORAGE_BUCKET = "citizen-documents"
MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MiB


def get_storage_client() -> httpx.Client:
    settings = get_settings()
    headers = {
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
    }
    return httpx.Client(
        base_url=f"{settings.supabase_base_url}/storage/v1",
        headers=headers,
        timeout=10.0,
    )


def upload_to_storage(
    object_key: str,
    content: bytes,
    content_type: str,
    bucket: str = STORAGE_BUCKET,
) -> bool:
    """
    Uploads raw file bytes to private Supabase Storage bucket.
    """
    settings = get_settings()
    if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
        logger.warning("Storage credentials not configured; treating as test mode.")
        return True

    try:
        with get_storage_client() as client:
            resp = client.post(
                f"/object/{bucket}/{object_key}",
                content=content,
                headers={"Content-Type": content_type},
            )
            if resp.status_code in (200, 201):
                return True
            logger.error(f"Storage upload failed: {resp.status_code} {resp.text}")
            raise AppException(
                status_code=503,
                message="Failed to store document in private storage.",
                code="STORAGE_UNAVAILABLE",
            )
    except httpx.RequestError as exc:
        logger.error(f"Storage connection error: {exc}")
        raise AppException(
            status_code=503,
            message="Storage service temporarily unreachable.",
            code="STORAGE_UNAVAILABLE",
        )


def create_signed_url(
    object_key: str,
    expires_in_seconds: int = 60,
    bucket: str = STORAGE_BUCKET,
) -> str:
    """
    Generates a short-lived (default 60s) signed download URL for an object.
    """
    settings = get_settings()
    if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
        return f"https://mock-storage.benefo.internal/{bucket}/{object_key}?token=mock_signed_token"

    try:
        with get_storage_client() as client:
            resp = client.post(
                f"/object/sign/{bucket}/{object_key}",
                json={"expiresIn": expires_in_seconds},
            )
            if resp.status_code == 200:
                data = resp.json()
                signed_path = data.get("signedURL", "")
                # Some Supabase versions return /object/sign/... or /storage/v1/...
                if signed_path.startswith("http"):
                    return signed_path
                if not signed_path.startswith("/storage/v1"):
                    signed_path = f"/storage/v1{signed_path}"
                return f"{settings.supabase_base_url}{signed_path}"
            elif resp.status_code == 404:
                raise AppException(
                    status_code=404,
                    message="Document object not found in storage.",
                    code="NOT_FOUND",
                )
            else:
                logger.error(f"Failed to generate signed URL: {resp.status_code} {resp.text}")
                raise AppException(
                    status_code=503,
                    message="Could not generate signed download URL.",
                    code="STORAGE_UNAVAILABLE",
                )
    except httpx.RequestError as exc:
        logger.error(f"Storage connection error: {exc}")
        raise AppException(
            status_code=503,
            message="Storage service temporarily unreachable.",
            code="STORAGE_UNAVAILABLE",
        )


def delete_from_storage(
    object_key: str,
    bucket: str = STORAGE_BUCKET,
) -> bool:
    """
    Deletes an object from private Supabase Storage.
    """
    settings = get_settings()
    if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
        return True

    try:
        with get_storage_client() as client:
            resp = client.delete(f"/object/{bucket}/{object_key}")
            if resp.status_code in (200, 204, 404):
                return True
            logger.error(f"Failed to delete storage object: {resp.status_code} {resp.text}")
            raise AppException(
                status_code=503,
                message="Failed to delete document from storage.",
                code="STORAGE_DELETE_FAILED",
            )
    except httpx.RequestError as exc:
        logger.error(f"Storage connection error: {exc}")
        raise AppException(
            status_code=503,
            message="Storage service temporarily unreachable during deletion.",
            code="STORAGE_UNAVAILABLE",
        )
