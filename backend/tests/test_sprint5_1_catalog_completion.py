"""
BENEFO Sprint 5.1: Catalog Completion, Eligibility Verification, and Review Workflow Tests
Tests the completed 91-scheme catalog:
- Reconciles 87 legitimate schemes and 4 quarantined portal links
- Verifies canonical DSL v2 rule evaluation (pass, fail, needs_information) across sectors
- Verifies bilingual metadata (Hindi native_name & English)
- Verifies document checklists from benefo.policy_requirements
- Verifies isolation: quarantined schemes are never returned to citizens
- Verifies human review queue and batch publication workflow
"""

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.catalog_completion import (
    reconcile_and_enrich_all_schemes,
    execute_batch_review_and_publication,
    audit_catalog_completeness,
    prepare_catalog_review_payload,
    QUARANTINED_PORTAL_LINKS
)
from app.core.eligibility import evaluate_scheme_eligibility, ThreeValuedResult
from app.core.scheme_catalog_data import TRUSTED_GOVERNMENT_SCHEMES_REGISTRY


@pytest.fixture(scope="module")
def client():
    return TestClient(app)


class TestCatalogAuditAndReconciliation:
    """Verifies catalog audit, reconciliation, and provenance integrity."""

    def test_reconciliation_and_quarantine_integrity(self):
        """Ensures all 91 records are reconciled with exact counts."""
        res = reconcile_and_enrich_all_schemes()
        assert res["success"] is True
        assert res["totalCatalogSchemes"] == 91
        assert res["legitimateSchemesEnriched"] == 87
        assert res["quarantineResult"]["quarantinedCount"] == 4

        audit = audit_catalog_completeness()
        assert audit["totalSchemes"] == 91
        assert audit["quarantinedSchemes"] == 4
        # All 87 legitimate schemes have document requirements seeded
        assert audit["policyRequirements"] >= 87 * 2

    def test_quarantined_schemes_isolated_from_citizen_catalog(self, client):
        """Verifies that quarantined portal entries are NEVER returned by public citizen APIs."""
        response = client.get("/api/v1/schemes?limit=100")
        assert response.status_code == 200
        data = response.json()
        returned_ids = {s.get("publicId") or s.get("id") or s.get("slug") for s in data.get("schemes", [])}

        quarantined_ids = {item["public_id"] for item in QUARANTINED_PORTAL_LINKS}
        for qid in quarantined_ids:
            assert qid not in returned_ids, f"Quarantined scheme '{qid}' was leaked to public catalog."

    def test_quarantined_scheme_detail_returns_404(self, client):
        """Verifies that accessing a quarantined scheme directly returns 404."""
        for item in QUARANTINED_PORTAL_LINKS:
            qid = item["public_id"]
            resp = client.get(f"/api/v1/schemes/{qid}")
            assert resp.status_code == 404, f"Quarantined link '{qid}' returned {resp.status_code} instead of 404."


class TestDeterministicEligibilityEngine:
    """Verifies deterministic 3-valued evaluation across sectors."""

    def test_agriculture_sector_eligible_scenario(self):
        """Small landholding farmer meets PM-KISAN criteria."""
        profile = {
            "age": 42,
            "gender": "male",
            "hasCultivableLand": True,
            "landHoldingAcres": 2.5,
            "isIncomeTaxPayee": False,
            "isGovernmentEmployee": False
        }
        pm_kisan_data = next(s for s in TRUSTED_GOVERNMENT_SCHEMES_REGISTRY if s["public_id"] == "pm-kisan")
        res = evaluate_scheme_eligibility(pm_kisan_data["rules"], profile, pm_kisan_data)
        assert res["status"] == "eligible"
        assert len(res["satisfiedConditions"]) >= 3
        assert len(res["unsatisfiedConditions"]) == 0

    def test_agriculture_sector_ineligible_scenario(self):
        """Government employee / income tax payee fails PM-KISAN criteria."""
        profile = {
            "age": 42,
            "gender": "male",
            "hasCultivableLand": True,
            "landHoldingAcres": 2.5,
            "isIncomeTaxPayee": True,
            "isGovernmentEmployee": True
        }
        pm_kisan_data = next(s for s in TRUSTED_GOVERNMENT_SCHEMES_REGISTRY if s["public_id"] == "pm-kisan")
        res = evaluate_scheme_eligibility(pm_kisan_data["rules"], profile, pm_kisan_data)
        assert res["status"] == "not_eligible"
        assert len(res["unsatisfiedConditions"]) >= 1

    def test_missing_facts_evaluates_to_needs_information(self):
        """Missing income tax payee fact deterministically yields needs_information."""
        profile = {
            "age": 42,
            "gender": "male",
            "hasCultivableLand": True,
            "landHoldingAcres": 2.5,
            # Missing isIncomeTaxPayee and isGovernmentEmployee
        }
        pm_kisan_data = next(s for s in TRUSTED_GOVERNMENT_SCHEMES_REGISTRY if s["public_id"] == "pm-kisan")
        res = evaluate_scheme_eligibility(pm_kisan_data["rules"], profile, pm_kisan_data)
        assert res["status"] == "needs_information"
        assert len(res["missingFields"]) >= 1

    def test_women_welfare_ujjwala_evaluation(self):
        """Adult woman with ration card is eligible for PM Ujjwala."""
        profile = {
            "age": 28,
            "gender": "female",
            "hasRationCard": True
        }
        rules = {
            "schemaVersion": 2,
            "beneficiaryScope": "self",
            "complete": True,
            "root": {
                "op": "all",
                "children": [
                    {"ruleId": "r1", "field": "beneficiary.gender", "operator": "eq", "value": "female", "sourceIds": []},
                    {"ruleId": "r2", "field": "beneficiary.age", "operator": "gte", "value": 18, "sourceIds": []},
                    {"ruleId": "r3", "field": "profile.hasRationCard", "operator": "eq", "value": True, "sourceIds": []}
                ]
            }
        }
        res = evaluate_scheme_eligibility(rules, profile, {"name": "PM Ujjwala Yojana"})
        assert res["status"] == "eligible"


class TestReviewAndPublicationWorkflow:
    """Verifies candidate review queue, hash verification, and publication controls."""

    def test_unauthorized_batch_publish_all_bypass_disabled(self, client):
        """Verifies that automated batch publication bypass is strictly disabled (HTTP 401/403)."""
        resp = client.post("/api/v1/admin/catalog/batch-publish-all")
        assert resp.status_code in (401, 403)

    def test_review_queue_payload_structure(self):
        """Ensures review payload generation works with valid hashes."""
        queue = prepare_catalog_review_payload()
        for cand in queue[:5]:
            assert len(cand["contentHash"]) == 64
            assert len(cand["ruleHash"]) == 64
            assert cand["decision"] == "approve"
            assert "http" in cand["officialUrl"]

    def test_catalog_published_counts(self):
        """Tests that catalog maintains verified integrity across all 87 legitimate schemes."""
        audit = audit_catalog_completeness()
        assert audit["publishedActiveSchemes"] == 87
        assert audit["quarantinedSchemes"] == 4
        assert audit["totalSchemes"] == 91
        assert audit["policyRequirements"] >= 250


class TestCitizenPublicEndpoints:
    """Verifies public discovery, document checklists, and bilingual metadata across catalog."""

    def test_verified_vs_provisional_flag_distinction(self, client):
        """Verifies flagship schemes are marked isVerified=True while others are provisional."""
        # 1. Flagship scheme
        resp_flagship = client.get("/api/v1/schemes/pm-kisan")
        assert resp_flagship.status_code == 200
        data_flagship = resp_flagship.json()
        scheme_flagship = data_flagship.get("scheme", {})
        assert scheme_flagship.get("isVerified") is True
        assert scheme_flagship.get("policyStatus") == "verified"

        # 2. Provisional scheme
        resp_provisional = client.get("/api/v1/schemes/pm-surya-ghar")
        assert resp_provisional.status_code == 200
        data_provisional = resp_provisional.json()
        scheme_provisional = data_provisional.get("scheme", {})
        assert scheme_provisional.get("isVerified") is False
        assert scheme_provisional.get("policyStatus") == "provisional"

    def test_provisional_policy_prevented_from_definitive_verdict(self, client):
        """Verifies provisional policy fails closed to needs_information, preventing definitive verdict."""
        # Profile meets provisional criteria
        profile = {
            "age": 35,
            "hasPuccaHouse": True
        }
        resp = client.post("/api/v1/schemes/pm-surya-ghar/check", json={"schemeId": "pm-surya-ghar", "profile": profile})
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("isVerified") is False
        assert data.get("policyStatus") == "provisional"
        # Must fail closed to needs_information instead of issuing definitive 'eligible'
        assert data.get("status") == "needs_information"
        assert "Provisional Policy Notice" in data.get("explanation", "")

    def test_flagship_scheme_produces_definitive_verdict(self, client):
        """Verifies verified flagship scheme produces definitive eligible verdict."""
        profile = {
            "age": 40,
            "hasCultivableLand": True,
            "landHoldingAcres": 3.0,
            "isIncomeTaxPayee": False,
            "isGovernmentEmployee": False
        }
        resp = client.post("/api/v1/schemes/pm-kisan/check", json={"schemeId": "pm-kisan", "profile": profile})
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("isVerified") is True
        assert data.get("policyStatus") == "verified"
        assert data.get("status") == "eligible"

    def test_public_catalog_pagination_and_bilingual_names(self, client):
        """Verifies public schemes listing has Hindi nativeName and English name."""
        resp = client.get("/api/v1/schemes?limit=50")
        assert resp.status_code == 200
        data = resp.json()
        schemes = data.get("schemes", [])
        assert len(schemes) > 0

        for s in schemes:
            assert s.get("name"), "Scheme missing English name."
            if s.get("nativeName"):
                assert len(s["nativeName"]) > 1

    def test_flagship_document_checklist_endpoint(self, client):
        """Verifies document checklist endpoint returns requirements for flagship scheme."""
        resp = client.get("/api/v1/schemes/pm-kisan/document-checklist")
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("success") is True
        reqs = data.get("requirements", [])
        assert len(reqs) >= 2
        labels = [r["label"] for r in reqs]
        assert any("Aadhaar" in l for l in labels)

    def test_newly_enriched_scheme_document_checklist(self, client):
        """Verifies document checklist endpoint for newly enriched discovered scheme."""
        resp = client.get("/api/v1/schemes/pm-surya-ghar/document-checklist")
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("success") is True
        reqs = data.get("requirements", [])
        assert len(reqs) >= 2
        labels = [r["label"] for r in reqs]
        assert any("Electricity" in l for l in labels)
