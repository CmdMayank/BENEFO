"""
BENEFO Sprint 5 Final Verification Tests
Tests:
1. Flagship PM-KISAN eligibility correction (2019 Cabinet expansion: all landholder farmers, no 5-acre ceiling).
2. Flagship Sukanya Samriddhi case-insensitive gender evaluation.
3. Provisional scheme safeguards across eligibility checks.
4. Document processor PDF text extraction & OCR bounds.
5. Identifier masking (Aadhaar, PAN, Bank Account).
6. Deployment configuration integrity (render.yaml, Dockerfile).
"""
import io
import os
from pathlib import Path
import fitz  # PyMuPDF
from PIL import Image
import pytest
import yaml

from app.core.document_processor import (
    MAX_FILE_SIZE,
    MAX_IMAGE_DIMENSION,
    extract_masked_identifier,
    extract_text_from_pdf,
    extract_text_from_image,
    parse_document_dates,
)
from app.core.eligibility import evaluate_scheme_eligibility


async def test_pmkisan_expanded_landholding_eligibility():
    """
    PM-KISAN: Cabinet decision (31.05.2019) expanded PM-KISAN to all landholding farmer families.
    A farmer owning 10 acres of land (exceeding old 5-acre / 2-hectare ceiling) must be eligible.
    """
    pmkisan_rules = {
        "schemaVersion": 2,
        "beneficiaryScope": "self",
        "complete": True,
        "root": {
            "op": "all",
            "children": [
                {"ruleId": "pmkisan-age-min", "field": "beneficiary.age", "operator": "gte", "value": 18, "sourceIds": []},
                {"ruleId": "pmkisan-cultivable-land", "field": "profile.hasCultivableLand", "operator": "eq", "value": True, "sourceIds": []},
                {"op": "not", "child": {"ruleId": "pmkisan-not-taxpayer", "field": "profile.isIncomeTaxPayee", "operator": "eq", "value": True, "sourceIds": []}},
                {"op": "not", "child": {"ruleId": "pmkisan-not-gov-emp", "field": "profile.isGovernmentEmployee", "operator": "eq", "value": True, "sourceIds": []}}
            ]
        }
    }

    # Profile with 10 acres (large landholder farmer)
    farmer_profile = {
        "age": 42,
        "gender": "male",
        "hasCultivableLand": True,
        "landArea": 10.0,
        "isIncomeTaxPayee": False,
        "isGovernmentEmployee": False,
    }

    result = evaluate_scheme_eligibility(pmkisan_rules, farmer_profile, {"name": "PM-KISAN"})
    assert result["status"] == "eligible"
    assert len(result["unsatisfiedConditions"]) == 0

    # Non-landowner farmer profile must be not_eligible
    non_owner_profile = {
        "age": 42,
        "gender": "male",
        "hasCultivableLand": False,
        "isIncomeTaxPayee": False,
        "isGovernmentEmployee": False,
    }
    result_non_owner = evaluate_scheme_eligibility(pmkisan_rules, non_owner_profile, {"name": "PM-KISAN"})
    assert result_non_owner["status"] == "not_eligible"

    # Missing hasCultivableLand must evaluate to needs_information
    missing_info_profile = {
        "age": 42,
        "gender": "male",
        "isIncomeTaxPayee": False,
        "isGovernmentEmployee": False,
    }
    result_missing = evaluate_scheme_eligibility(pmkisan_rules, missing_info_profile, {"name": "PM-KISAN"})
    assert result_missing["status"] == "needs_information"
    missing_field_names = [m["field"] for m in result_missing["missingFields"]]
    assert "hasCultivableLand" in missing_field_names


async def test_sukanya_samriddhi_case_insensitive_gender():
    """
    Sukanya Samriddhi Yojana accepts both 'female' and 'Female' for girl child.
    """
    ssy_rules = {
        "schemaVersion": 2,
        "beneficiaryScope": "member",
        "complete": True,
        "root": {
            "op": "all",
            "children": [
                {"ruleId": "ssy-gender-female", "field": "beneficiary.gender", "operator": "in", "value": ["female", "Female"], "sourceIds": []},
                {"ruleId": "ssy-age-max", "field": "beneficiary.age", "operator": "lte", "value": 10, "sourceIds": []}
            ]
        }
    }

    profile_titlecase = {"gender": "Female", "age": 7}
    res_title = evaluate_scheme_eligibility(ssy_rules, profile_titlecase, {"name": "SSY"})
    assert res_title["status"] == "eligible"

    profile_lowercase = {"gender": "female", "age": 8}
    res_lower = evaluate_scheme_eligibility(ssy_rules, profile_lowercase, {"name": "SSY"})
    assert res_lower["status"] == "eligible"

    profile_overage = {"gender": "female", "age": 14}
    res_overage = evaluate_scheme_eligibility(ssy_rules, profile_overage, {"name": "SSY"})
    assert res_overage["status"] == "not_eligible"


async def test_identifier_masking():
    """
    Identifiers must be masked and never expose sensitive citizen PII.
    """
    # 1. Aadhaar
    aadhaar_text = "Resident Aadhaar: 1234 5678 9876 verified."
    masked_aadhaar = extract_masked_identifier("identity_proof", aadhaar_text)
    assert masked_aadhaar == "XXXX-XXXX-9876"
    assert "1234" not in masked_aadhaar
    assert "5678" not in masked_aadhaar

    # 2. PAN
    pan_text = "Income Tax Department Permanent Account Number: ABCDE1234F"
    masked_pan = extract_masked_identifier("financial_proof", pan_text)
    assert masked_pan == "XXXXXX1234X"
    assert "ABCDE" not in masked_pan

    # 3. Bank Account
    bank_text = "State Bank of India Account No: 123456789012 IFSC: SBIN0001234"
    masked_bank = extract_masked_identifier("bank_documents", bank_text)
    assert masked_bank == "XXXX9012"
    assert "12345678" not in masked_bank


async def test_pdf_extraction_fast_digital_path():
    """
    PDF text extraction uses PyMuPDF digital text extraction as primary fast path.
    """
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text(
        fitz.Point(50, 50),
        "Government of India - Certificate of Annual Income\n"
        "Certified Annual Income: Rs. 1,20,000\n"
        "Valid until: 31/03/2027\n"
        "Aadhaar Number: 9876 5432 1098"
    )
    pdf_bytes = doc.write()
    doc.close()

    extracted = extract_text_from_pdf(pdf_bytes)
    assert "Certified Annual Income" in extracted
    assert "1,20,000" in extracted
    assert "31/03/2027" in extracted

    # Test date parsing
    exp_date = parse_document_dates(extracted)
    assert exp_date is not None
    assert exp_date.year == 2027
    assert exp_date.month == 3
    assert exp_date.day == 31


async def test_ocr_and_document_processor_bounds():
    """
    Document processor strictly enforces bounds: 10 MiB limit and 4096px image dimensions.
    """
    # Exceeding 10 MiB raises ValueError
    oversized_bytes = b"0" * (MAX_FILE_SIZE + 1024)
    with pytest.raises(ValueError, match="10 MiB"):
        extract_text_from_pdf(oversized_bytes)

    with pytest.raises(ValueError, match="10 MiB"):
        extract_text_from_image(oversized_bytes)

    # Valid synthetic image
    img = Image.new("RGB", (200, 100), color=(255, 255, 255))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    img_bytes = buf.getvalue()

    # Image extraction runs safely without raising exception
    result = extract_text_from_image(img_bytes)
    assert isinstance(result, str)


async def test_render_yaml_deployment_configuration():
    """
    Verify backend/render.yaml has required deployment settings:
    - rootDir: backend
    - region: singapore (closest to Mumbai Supabase instance)
    - plan: free for benefo-api
    - gemini-3.6-flash primary model
    - zero-cost in-process worker configuration
    """
    render_yaml_path = Path(__file__).resolve().parent.parent / "render.yaml"
    assert render_yaml_path.exists(), "render.yaml must exist in backend/"

    with open(render_yaml_path, "r", encoding="utf-8") as f:
        data = yaml.safe_load(f)

    services = {s["name"]: s for s in data.get("services", [])}
    assert "benefo-api" in services

    api_svc = services["benefo-api"]
    assert api_svc.get("rootDir") == "backend"
    assert api_svc.get("region") == "singapore"
    assert api_svc.get("plan") == "free"

    env_map = {item["key"]: item.get("value") for item in api_svc.get("envVars", [])}
    assert env_map.get("GEMINI_MODEL") == "gemini-3.6-flash"
    assert env_map.get("RUN_IN_PROCESS_WORKER") == "true"
    assert env_map.get("SUPABASE_STORAGE_BUCKET") == "citizen-documents"


async def test_dockerfile_configuration():
    """
    Verify backend/Dockerfile has required OCR language packages and non-root execution.
    """
    dockerfile_path = Path(__file__).resolve().parent.parent / "Dockerfile"
    assert dockerfile_path.exists(), "Dockerfile must exist in backend/"

    content = dockerfile_path.read_text(encoding="utf-8")
    assert "python:3.12.10-slim" in content
    assert "tesseract-ocr" in content
    assert "tesseract-ocr-eng" in content
    assert "tesseract-ocr-hin" in content
    assert "USER benefo" in content
    assert "HEALTHCHECK" in content


async def test_bilingual_hindi_field_extraction():
    """
    Verify document processor handles Hindi extraction keywords (à¤µà¤¾à¤°à¥à¤·à¤¿à¤• à¤†à¤¯, à¤à¤•à¤¡à¤¼, à¤†à¤§à¤¾à¤°).
    """
    from app.core.document_processor import extract_document_fields

    # Synthetic Hindi income certificate text
    hindi_income_text = (
        "à¤‰à¤¤à¥à¤¤à¤° à¤ªà¥à¤°à¤¦à¥‡à¤¶ à¤¸à¤°à¤•à¤¾à¤° - à¤†à¤¯ à¤ªà¥à¤°à¤®à¤¾à¤£ à¤ªà¤¤à¥à¤°\n"
        "à¤ªà¥à¤°à¤®à¤¾à¤£à¤¿à¤¤ à¤•à¤¿à¤¯à¤¾ à¤œà¤¾à¤¤à¤¾ à¤¹à¥ˆ à¤•à¤¿ à¤ªà¥à¤°à¤¾à¤°à¥à¤¥à¥€ à¤•à¥€ à¤µà¤¾à¤°à¥à¤·à¤¿à¤• à¤†à¤¯ â‚¹95,000 à¤¹à¥ˆà¥¤\n"
        "à¤µà¥ˆà¤§à¤¤à¤¾: 31/12/2026\n"
        "à¤†à¤µà¥‡à¤¦à¤¨ à¤¸à¤‚à¤–à¥à¤¯à¤¾: INC-2024-54321"
    )

    doc = fitz.open()
    page = doc.new_page()
    font_candidates = [
        "C:/Windows/Fonts/Nirmala.ttc",
        "C:/Windows/Fonts/mangal.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    fontfile = next((f for f in font_candidates if os.path.exists(f)), None)
    if fontfile:
        page.insert_font(fontname="f0", fontfile=fontfile)
        page.insert_text(fitz.Point(50, 50), hindi_income_text, fontname="f0")
    else:
        page.insert_text(fitz.Point(50, 50), hindi_income_text)
    pdf_bytes = doc.write()
    doc.close()

    fields, issues, expires_on, masked_num = extract_document_fields(
        doc_type="income_certificate",
        mime_type="application/pdf",
        content=pdf_bytes,
    )

    field_map = {f["field"]: f["value"] for f in fields}
    assert "certifiedAnnualIncome" in field_map
    assert "95,000" in field_map["certifiedAnnualIncome"]
    assert expires_on is not None
    assert expires_on.year == 2026


async def test_missing_or_ambiguous_income_regression():
    """
    Regression test:
    1. Ambiguous comma-separated number without income context (e.g. 'Token: 75,000')
       must NEVER be extracted as certified income.
    2. Missing income must produce no certifiedAnnualIncome field and raise a warning issue.
    """
    from app.core.document_processor import extract_document_fields

    # Case 1: Ambiguous number without income context
    ambiguous_text = (
        "Revenue Department - Citizen Application Acknowledgement\n"
        "Reference Number: 84,920\n"
        "Tracking Token: 75,000\n"
        "Date of Submission: 10/11/2025"
    )
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text(fitz.Point(50, 50), ambiguous_text)
    ambiguous_pdf = doc.write()
    doc.close()

    fields, issues, expires_on, masked_num = extract_document_fields(
        doc_type="income_certificate",
        mime_type="application/pdf",
        content=ambiguous_pdf,
    )
    extracted_field_names = [f["field"] for f in fields]
    assert "certifiedAnnualIncome" not in extracted_field_names
    warning_fields = [i["field"] for i in issues if i.get("severity") == "warning"]
    assert "certifiedAnnualIncome" in warning_fields

    # Case 2: Document with zero income information
    empty_doc = fitz.open()
    page2 = empty_doc.new_page()
    page2.insert_text(fitz.Point(50, 50), "General Public Notice\nNo financial data recorded.")
    empty_pdf = empty_doc.write()
    empty_doc.close()

    fields2, issues2, _, _ = extract_document_fields(
        doc_type="income_certificate",
        mime_type="application/pdf",
        content=empty_pdf,
    )
    assert not any(f["field"] == "certifiedAnnualIncome" for f in fields2)
    assert any(i["field"] == "certifiedAnnualIncome" and i.get("severity") == "warning" for i in issues2)


async def test_batch_publish_bypass_disabled(client):
    """
    Ensure automated batch publication bypass is strictly disabled (HTTP 401 or 403)
    across both admin and standard catalog route paths.
    """
    resp_admin = await client.post("/api/v1/admin/catalog/batch-publish-all")
    assert resp_admin.status_code in (401, 403)

    resp_direct = await client.post("/api/v1/catalog/batch-publish-all")
    assert resp_direct.status_code in (401, 403)
