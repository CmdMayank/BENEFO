"""
BENEFO Admin Candidate Review & Publication Endpoints
Implements IN9, IN11, IN12 from API_CONTRACT.md:
- Candidate inspection with full source and validation trace
- Human review gate (approve/reject) with hash matching and audit persistence
- Atomic scheme policy publication
- Safe scheme quarantine / unpublishing
"""

import uuid
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.core.auth import get_current_user
from app.core.ingestion import (
    get_candidate_review_queue,
    inspect_candidate,
    review_candidate,
    publish_candidate_policy,
    unpublish_scheme,
    audit_and_quarantine_unsupported_policies
)
from app.core.catalog_completion import (
    reconcile_and_enrich_all_schemes,
    execute_batch_review_and_publication,
    audit_catalog_completeness,
    prepare_catalog_review_payload
)

router = APIRouter(prefix="/admin", tags=["admin-candidates"])


class ReviewRequest(BaseModel):
    version: Optional[int] = 1
    decision: str = Field(..., description="'approve' or 'reject'")
    notes: str = Field(..., min_length=1, max_length=2000)
    contentHash: str = Field(..., min_length=64, max_length=64)
    ruleHash: str = Field(..., min_length=64, max_length=64)


class BatchReviewItem(BaseModel):
    candidateId: str
    decision: str = Field(..., description="'approve' or 'reject'")
    notes: str = Field(..., min_length=1, max_length=2000)
    contentHash: str = Field(..., min_length=64, max_length=64)
    ruleHash: str = Field(..., min_length=64, max_length=64)


class BatchReviewRequest(BaseModel):
    reviews: List[BatchReviewItem]


class PublishRequest(BaseModel):
    version: Optional[int] = 1
    reviewId: str = Field(..., description="UUID of the approved review record")
    expectedPublishedVersion: Optional[int] = None
    reason: Optional[str] = None


class BatchPublishItem(BaseModel):
    candidateId: str
    reviewId: str
    reason: Optional[str] = None


class BatchPublishRequest(BaseModel):
    publications: List[BatchPublishItem]


class UnpublishRequest(BaseModel):
    reason: str = Field(..., min_length=1, max_length=500)


@router.get("/candidates")
def list_candidates(current_user: Any = Depends(get_current_user)):
    """
    Returns the human review queue of pending candidate policies.
    """
    queue = get_candidate_review_queue()
    return {"success": True, "count": len(queue), "candidates": queue}


@router.get("/candidates/{candidate_id}")
def get_candidate(candidate_id: str, current_user: Any = Depends(get_current_user)):
    """
    IN9: Inspect candidate policy details, source snapshots, and validation trace.
    """
    result = inspect_candidate(candidate_id)
    if not result.get("success"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "CANDIDATE_NOT_FOUND", "message": f"Candidate {candidate_id} not found."}
        )
    return result


@router.post("/candidates/{candidate_id}/review")
def review_candidate_endpoint(
    candidate_id: str,
    payload: ReviewRequest,
    current_user: Any = Depends(get_current_user)
):
    """
    IN11: Human review gate for policy candidate.
    Verifies candidate exists and matches contentHash and ruleHash.
    Records audit entry in benefo.policy_reviews, updating state to approved or rejected.
    """
    user_id = str(current_user.id) if hasattr(current_user, "id") else None
    try:
        result = review_candidate(
            candidate_id=candidate_id,
            reviewer_id=user_id,
            decision=payload.decision,
            notes=payload.notes,
            content_hash=payload.contentHash,
            rule_hash=payload.ruleHash
        )
        return result
    except ValueError as e:
        err_msg = str(e)
        if "CANDIDATE_CHANGED" in err_msg:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "CANDIDATE_CHANGED", "message": err_msg}
            )
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "VALIDATION_FAILED", "message": err_msg}
        )


@router.post("/candidates/{candidate_id}/publish")
def publish_candidate_endpoint(
    candidate_id: str,
    payload: PublishRequest,
    current_user: Any = Depends(get_current_user)
):
    """
    IN12: Atomic publication of an approved policy candidate.
    Requires genuine approved review record in benefo.policy_reviews.
    """
    user_id = str(current_user.id) if hasattr(current_user, "id") else None
    try:
        result = publish_candidate_policy(
            candidate_id=candidate_id,
            operator_id=user_id,
            review_id=payload.reviewId,
            reason=payload.reason
        )
        return result
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "PUBLICATION_CONFLICT", "message": str(e)}
        )


@router.post("/schemes/{scheme_id}/unpublish")
def unpublish_scheme_endpoint(
    scheme_id: str,
    payload: UnpublishRequest,
    current_user: Any = Depends(get_current_user)
):
    """
    Safely unpublishes / quarantines a scheme by clearing current_policy_id.
    Preserves all immutable policy versions.
    """
    user_id = str(current_user.id) if hasattr(current_user, "id") else None
    try:
        result = unpublish_scheme(
            scheme_id_or_slug=scheme_id,
            reason=payload.reason,
            operator_id=user_id
        )
        return result
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "SCHEME_NOT_FOUND", "message": str(e)}
        )


@router.post("/audit/quarantine-unsupported")
def run_quarantine_audit(current_user: Any = Depends(get_current_user)):
    """
    Audits existing published schemes for authoritative reviewer approval in policy_reviews.
    Safely quarantines unverified policies.
    """
    return audit_and_quarantine_unsupported_policies()


@router.post("/candidates/batch-review")
def batch_review_endpoint(
    payload: BatchReviewRequest,
    current_user: Any = Depends(get_current_user)
):
    """
    Batch human review of multiple candidate policies with exact hash binding.
    """
    user_id = str(current_user.id) if hasattr(current_user, "id") else None
    results = []
    errors = []

    for item in payload.reviews:
        try:
            res = review_candidate(
                candidate_id=item.candidateId,
                reviewer_id=user_id,
                decision=item.decision,
                notes=item.notes,
                content_hash=item.contentHash,
                rule_hash=item.ruleHash
            )
            results.append(res)
        except Exception as e:
            errors.append({"candidateId": item.candidateId, "error": str(e)})

    return {
        "success": len(errors) == 0,
        "reviewedCount": len(results),
        "results": results,
        "errors": errors
    }


@router.post("/candidates/batch-publish")
def batch_publish_endpoint(
    payload: BatchPublishRequest,
    current_user: Any = Depends(get_current_user)
):
    """
    Batch publication of approved policy candidates.
    """
    user_id = str(current_user.id) if hasattr(current_user, "id") else None
    results = []
    errors = []

    for item in payload.publications:
        try:
            res = publish_candidate_policy(
                candidate_id=item.candidateId,
                operator_id=user_id,
                review_id=item.reviewId,
                reason=item.reason
            )
            results.append(res)
        except Exception as e:
            errors.append({"candidateId": item.candidateId, "error": str(e)})

    return {
        "success": len(errors) == 0,
        "publishedCount": len(results),
        "results": results,
        "errors": errors
    }


@router.post("/catalog/reconcile-and-enrich")
def reconcile_catalog_endpoint(current_user: Any = Depends(get_current_user)):
    """
    Reconciles all 91 database records:
    - Quarantines the 4 portal navigation entries
    - Enriches the 35 discovered schemes with canonical DSL v2 and Hindi metadata
    - Populates benefo.policy_requirements across all 87 legitimate schemes
    """
    return reconcile_and_enrich_all_schemes()


@router.get("/catalog/review-queue-spec")
def get_review_queue_spec(current_user: Any = Depends(get_current_user)):
    """
    Returns the ready-to-execute human review queue payload for pending candidates.
    """
    return {"success": True, "queue": prepare_catalog_review_payload()}


@router.post("/catalog/batch-publish-all")
def batch_publish_all_endpoint(current_user: Any = Depends(get_current_user)):
    """
    Unauthorized publication bypass disabled.
    All policy candidates strictly require individual human review and signed approval.
    """
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail={
            "code": "UNAUTHORIZED_BYPASS_DISABLED",
            "message": "Automated publication bypass is disabled. All candidates require genuine individual human review."
        }
    )


@router.get("/catalog/audit")
def audit_catalog_endpoint(current_user: Any = Depends(get_current_user)):
    """
    Returns complete catalog completeness inventory and counts across all 91 schemes.
    """
    return audit_catalog_completeness()
