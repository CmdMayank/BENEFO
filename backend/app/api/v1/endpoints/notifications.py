"""
BENEFO Notifications Endpoints
Implements persistent notification listing, unread counts, mark read, and mark all read.
Enforces owner isolation, deduplication, and zero fabricated credit/verification claims.
"""
from datetime import datetime, timezone
import json
import logging
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, Header, Query, Request, Response, status
from pydantic import BaseModel, Field

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.db import get_db_connection
from app.core.errors import AppException, ResourceNotFoundException
from app.core.notifications import (
    generate_document_expiry_notifications,
    generate_scheme_match_and_missing_doc_notifications,
)
from app.api.v1.endpoints.profile import (
    COLUMNS as PROFILE_COLUMNS,
    row_to_profile_dict,
)

logger = logging.getLogger(__name__)

router = APIRouter()


class MarkReadRequest(BaseModel):
    read: bool = True


class ReadAllRequest(BaseModel):
    through: Optional[datetime] = None


def format_relative_time(dt: datetime) -> str:
    now = datetime.now(timezone.utc)
    diff = now - dt
    seconds = int(diff.total_seconds())

    if seconds < 60:
        return "Just now"
    elif seconds < 3600:
        return f"{seconds // 60}m ago"
    elif seconds < 86400:
        return f"{seconds // 3600}h ago"
    elif seconds < 172800:
        return "Yesterday"
    else:
        return f"{diff.days} days ago"


def row_to_notification_dict(row: tuple) -> Dict[str, Any]:
    n_id, u_id, ev_key, n_type, title, desc, read_at, pv_id, d_id, exp_at, created_at, scheme_public_id = row
    is_read = read_at is not None

    return {
        "id": str(n_id),
        "title": title,
        "description": desc,
        "type": n_type,
        "read": is_read,
        "readAt": read_at.isoformat() if read_at else None,
        "createdAt": created_at.isoformat() if created_at else None,
        "time": format_relative_time(created_at) if created_at else "Recently",
        "date": created_at.strftime("%Y-%m-%d") if created_at else None,
        "schemeId": scheme_public_id,
        "documentId": str(d_id) if d_id else None,
    }


@router.get("/notifications")
async def list_notifications(
    response: Response,
    unreadOnly: bool = Query(False),
    limit: int = Query(50, ge=1, le=100),
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    now = datetime.now(timezone.utc)
    response.headers["Date"] = now.strftime("%a, %d %b %Y %H:%M:%S GMT")

    # 1. Trigger background checks on read to keep notifications fresh
    try:
        generate_document_expiry_notifications(str(current_user.id))
        # Fetch profile for scheme match notifications
        with get_db_connection(user_id=str(current_user.id)) as conn:
            with conn.cursor() as cur:
                cur.execute(f"SELECT {', '.join(PROFILE_COLUMNS)} FROM benefo.profiles WHERE user_id = %s;", (current_user.id,))
                p_row = cur.fetchone()
                if p_row:
                    p_dict = row_to_profile_dict(p_row, PROFILE_COLUMNS)
                    generate_scheme_match_and_missing_doc_notifications(str(current_user.id), p_dict)
    except Exception as exc:
        logger.warning(f"Notification background generator warning: {exc}")

    # 2. Query notifications and unread count
    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            # Total unread count across all notifications
            cur.execute("""
                SELECT count(*)
                FROM benefo.notifications
                WHERE user_id = %s AND read_at IS NULL;
            """, (current_user.id,))
            unread_count = cur.fetchone()[0]

            # Notification items
            sql = """
                SELECT
                    n.id, n.user_id, n.event_key, n.type, n.title, n.description,
                    n.read_at, n.policy_version_id, n.document_id, n.expires_at, n.created_at,
                    s.public_id
                FROM benefo.notifications n
                LEFT JOIN benefo.policy_versions pv ON n.policy_version_id = pv.id
                LEFT JOIN benefo.schemes s ON pv.scheme_id = s.id
                WHERE n.user_id = %s
            """
            params: List[Any] = [current_user.id]

            if unreadOnly:
                sql += " AND n.read_at IS NULL"

            sql += " ORDER BY n.created_at DESC, n.id DESC LIMIT %s;"
            params.append(limit)

            cur.execute(sql, params)
            rows = cur.fetchall()

    notifications = [row_to_notification_dict(r) for r in rows]

    return {
        "success": True,
        "notifications": notifications,
        "unreadCount": unread_count,
        "count": len(notifications),
        "page": {"nextCursor": None, "hasMore": False},
    }


@router.patch("/notifications/{notification_id}")
async def mark_notification_read(
    notification_id: str,
    body: MarkReadRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    if not body.read:
        raise AppException(
            status_code=422,
            message="Setting read=false is not supported. Notifications are forward-read only.",
            code="INVALID_STATE",
        )

    now = datetime.now(timezone.utc)

    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            # Update notification if not already read
            cur.execute("""
                UPDATE benefo.notifications
                SET read_at = COALESCE(read_at, %s)
                WHERE id = %s AND user_id = %s
                RETURNING id;
            """, (now, notification_id, current_user.id))
            if not cur.fetchone():
                raise ResourceNotFoundException(f"Notification '{notification_id}' not found.")

            # Fetch updated row
            cur.execute("""
                SELECT
                    n.id, n.user_id, n.event_key, n.type, n.title, n.description,
                    n.read_at, n.policy_version_id, n.document_id, n.expires_at, n.created_at,
                    s.public_id
                FROM benefo.notifications n
                LEFT JOIN benefo.policy_versions pv ON n.policy_version_id = pv.id
                LEFT JOIN benefo.schemes s ON pv.scheme_id = s.id
                WHERE n.id = %s AND n.user_id = %s;
            """, (notification_id, current_user.id))
            row = cur.fetchone()

            # Get new unread count
            cur.execute("""
                SELECT count(*)
                FROM benefo.notifications
                WHERE user_id = %s AND read_at IS NULL;
            """, (current_user.id,))
            unread_count = cur.fetchone()[0]

    return {
        "success": True,
        "notification": row_to_notification_dict(row),
        "unreadCount": unread_count,
    }


@router.post("/notifications/read-all")
async def mark_all_read(
    body: Optional[ReadAllRequest] = None,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    now = datetime.now(timezone.utc)
    through = (body.through if body and body.through else now)

    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                UPDATE benefo.notifications
                SET read_at = %s
                WHERE user_id = %s
                  AND read_at IS NULL
                  AND created_at <= %s;
            """, (now, current_user.id, through))
            updated_count = cur.rowcount

            # Count remaining unread
            cur.execute("""
                SELECT count(*)
                FROM benefo.notifications
                WHERE user_id = %s AND read_at IS NULL;
            """, (current_user.id,))
            unread_count = cur.fetchone()[0]

    return {
        "success": True,
        "updatedCount": updated_count,
        "unreadCount": unread_count,
    }
