"""
BENEFO Document Intelligence & Processing Engine
Extracts metadata, dates, masked identifiers and checks consistency deterministically.
Never labels documents as government verified.
Never sends raw PII, sensitive IDs, or citizen documents to external LLM providers.
"""
import io
import json
import logging
import re
from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple
import fitz  # PyMuPDF

try:
    from PIL import Image
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

try:
    import pytesseract
    HAS_PYTESSERACT = True
except ImportError:
    HAS_PYTESSERACT = False

from app.core.db import get_db_connection

logger = logging.getLogger(__name__)

# Resource and Safety Bounds
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MiB
MAX_PAGES = 10
MAX_IMAGE_DIMENSION = 4096


def run_ocr_on_image(image: Any, lang: str = "eng+hin") -> str:
    """
    Executes local Tesseract OCR on a PIL Image with English and Hindi language support.
    Falls back gracefully if Tesseract binary is not installed on host.
    """
    if not HAS_PYTESSERACT:
        return ""
    try:
        return pytesseract.image_to_string(image, lang=lang, timeout=15)
    except pytesseract.TesseractNotFoundError:
        logger.debug("Tesseract binary not found on host PATH; OCR skipped.")
        return ""
    except Exception as exc:
        logger.warning(f"OCR execution failed: {exc}")
        return ""


def extract_text_from_pdf(content: bytes, max_pages: int = MAX_PAGES) -> str:
    """
    Extracts text from PDF stream.
    Retains digital text extraction as the faster primary path.
    If a page has sparse/no digital text (scanned page), renders page to image
    and executes local Tesseract OCR with English and Hindi language support.
    """
    if len(content) > MAX_FILE_SIZE:
        raise ValueError(f"File size {len(content)} exceeds maximum allowed limit of 10 MiB.")

    text_parts = []
    try:
        doc = fitz.open(stream=content, filetype="pdf")
        total_pages = min(len(doc), max_pages)

        for i in range(total_pages):
            page = doc[i]
            # Primary fast digital path
            digital_text = page.get_text() or ""

            # Check if page is scanned or fontless (< 40 characters of alphanumeric/Devanagari text)
            clean_chars = re.sub(r'[^a-zA-Z0-9\u0900-\u097F]', '', digital_text)
            if len(clean_chars) < 40 and HAS_PIL:
                try:
                    # Render page at 150 DPI for OCR
                    pix = page.get_pixmap(dpi=150)
                    img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                    ocr_text = run_ocr_on_image(img, lang="eng+hin")
                    if len(ocr_text.strip()) > len(digital_text.strip()):
                        digital_text = ocr_text
                except Exception as ocr_err:
                    logger.debug(f"Page {i} OCR fallback failed: {ocr_err}")

            if digital_text.strip():
                text_parts.append(digital_text)

        doc.close()
        return "\n".join(text_parts)
    except Exception as exc:
        logger.warning(f"PyMuPDF text extraction failed: {exc}")
        return ""


def extract_text_from_image(content: bytes) -> str:
    """
    Extracts text from JPEG or PNG images using local Tesseract OCR (eng+hin).
    Enforces maximum image dimensions and bounded processing.
    """
    if len(content) > MAX_FILE_SIZE:
        raise ValueError(f"File size {len(content)} exceeds maximum allowed limit of 10 MiB.")

    if not HAS_PIL:
        return ""

    try:
        img = Image.open(io.BytesIO(content))
        # Enforce maximum image dimension (thumbnail resize if larger)
        if img.width > MAX_IMAGE_DIMENSION or img.height > MAX_IMAGE_DIMENSION:
            img.thumbnail((MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION))

        # Convert to RGB if needed
        if img.mode not in ("RGB", "L"):
            img = img.convert("RGB")

        text = run_ocr_on_image(img, lang="eng+hin")
        if text.strip():
            return text

        # Fallback to string scanning if OCR binary not present on host
        found_strings = re.findall(rb'[A-Za-z0-9 /:,-]{4,}', content[:8192])
        return " ".join(s.decode('latin1', errors='ignore') for s in found_strings)
    except Exception as exc:
        logger.warning(f"Image OCR processing failed: {exc}")
        return ""


def parse_document_dates(text: str) -> Optional[date]:
    """
    Extracts the most relevant expiration date from document text.
    Looks for phrases like 'Valid until', 'Expires on', 'Validity:', followed by dates.
    """
    patterns = [
        r'(?:valid\s+until|validity|expiry|expires\s+on|valid\s+upto)[\s:]*([0-3]?\d[/-][0-1]?\d[/-]\d{2,4})',
        r'(?:valid\s+until|validity|expiry|expires\s+on|valid\s+upto)[\s:]*(\d{4}[/-][0-1]?\d[/-][0-3]?\d)',
        r'([0-3]?\d[/-][0-1]?\d[/-]20[2-3]\d)',
    ]

    for p in patterns:
        match = re.search(p, text, re.IGNORECASE)
        if match:
            date_str = match.group(1).replace('-', '/')
            parts = date_str.split('/')
            try:
                if len(parts[0]) == 4:  # YYYY/MM/DD
                    return date(int(parts[0]), int(parts[1]), int(parts[2]))
                else:  # DD/MM/YYYY
                    year = int(parts[2])
                    if year < 100:
                        year += 2000
                    return date(year, int(parts[1]), int(parts[0]))
            except (ValueError, IndexError):
                continue

    return None


def extract_masked_identifier(doc_type: str, text: str) -> Optional[str]:
    """
    Extracts and properly masks identifiers from document text.
    Never exposes full Aadhaar/PAN/Bank numbers.
    """
    # 1. Bank Documents precedence
    if doc_type in ("bank_documents", "bank_passbook"):
        bank_match = re.search(r'(?:account|a/c|खाता)[\s\w.:-]*?(\d{4,18})\b', text, re.IGNORECASE)
        if bank_match:
            acc = bank_match.group(1)
            last4 = acc[-4:] if len(acc) >= 4 else acc
            return f"XXXX{last4}"
        num_match = re.search(r'\b(\d{9,18})\b', text)
        if num_match:
            acc = num_match.group(1)
            last4 = acc[-4:] if len(acc) >= 4 else acc
            return f"XXXX{last4}"
        return None

    # 2. Aadhaar (12 digits, formatted or with keyword)
    aadhaar_match = re.search(r'(?:aadhaar|uid|आधार)[\s\w.:-]*?(?:\d{4}[\s-]?){2}(\d{4})\b', text, re.IGNORECASE)
    if not aadhaar_match:
        aadhaar_match = re.search(r'\b\d{4}[\s-]\d{4}[\s-](\d{4})\b', text)
    if aadhaar_match:
        return f"XXXX-XXXX-{aadhaar_match.group(1)}"

    # 3. PAN (5 letters, 4 digits, 1 letter)
    pan_match = re.search(r'\b[A-Z]{5}(\d{4})[A-Z]\b', text, re.IGNORECASE)
    if pan_match:
        return f"XXXXXX{pan_match.group(1)}X"

    # 4. Income Certificate Number
    inc_match = re.search(r'\b(INC-?\d{4}-?\d{4,6})\b', text, re.IGNORECASE)
    if inc_match:
        return inc_match.group(1).upper()

    # 5. Land Record (Khasra / Khatauni)
    land_match = re.search(r'\b([A-Z]{2}-[A-Z]{3}-\d{4}-\d{3,5})\b', text, re.IGNORECASE)
    if land_match:
        return land_match.group(1).upper()

    # 6. Ration Card
    ration_match = re.search(r'\b(RC-[A-Z0-9-]{6,16})\b', text, re.IGNORECASE)
    if ration_match:
        return ration_match.group(1).upper()

    # 7. Generic Bank Account match (if keywords present)
    bank_match = re.search(r'(?:account|a/c|खाता)[\s\w.:-]*?(\d{4,18})\b', text, re.IGNORECASE)
    if bank_match:
        acc = bank_match.group(1)
        last4 = acc[-4:] if len(acc) >= 4 else acc
        return f"XXXX{last4}"

    return None


def extract_document_fields(
    doc_type: str,
    mime_type: str,
    content: bytes,
    profile_dict: Optional[Dict[str, Any]] = None,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], Optional[date], Optional[str]]:
    """
    Deterministically processes document bytes and returns:
    (extracted_fields, consistency_issues, expires_on, masked_number)
    """
    extracted_fields: List[Dict[str, Any]] = []
    consistency_issues: List[Dict[str, Any]] = []
    text = ""

    if mime_type == "application/pdf":
        text = extract_text_from_pdf(content)
    elif mime_type in ("image/jpeg", "image/png", "image/jpg"):
        text = extract_text_from_image(content)
    else:
        text = extract_text_from_image(content)

    # Dates and identifiers
    expires_on = parse_document_dates(text)
    masked_number = extract_masked_identifier(doc_type, text)

    # Specific field extractions with bilingual English and Hindi keyword parsing
    if doc_type == "income_certificate":
        income_match = re.search(
            r'(?:annual\s+income|total\s+income|family\s+income|gross\s+income|income|(?:सकल\s+|कुल\s+|पारिवारिक\s+)?वार्षिक\s*आय|आय)[\s:₹Rs.‐\-]*([0-9,]+)',
            text,
            re.IGNORECASE,
        )
        if not income_match:
            income_match = re.search(r'(?:₹|rs\.?|inr)[\s:‐\-]*([0-9]{1,3}(?:,[0-9]{2,3})+|[0-9]{4,7})\b', text, re.IGNORECASE)

        if income_match:
            val = income_match.group(1)
            extracted_fields.append({
                "field": "certifiedAnnualIncome",
                "label": "Certified Annual Income",
                "value": f"₹{val}",
                "confidence": 0.95,
            })
        else:
            consistency_issues.append({
                "field": "certifiedAnnualIncome",
                "severity": "warning",
                "message": "Certified annual income could not be reliably extracted without contextual keywords.",
            })

        if expires_on:
            extracted_fields.append({
                "field": "validUntil",
                "label": "Valid Until",
                "value": expires_on.strftime("%d/%m/%Y"),
                "confidence": 0.90,
            })

    elif doc_type == "land_record":
        acres_match = re.search(
            r'([0-9.]+)\s*(?:acres|acre|hectare|hectares|एकड़|हेक्टेयर)',
            text,
            re.IGNORECASE,
        )
        if not acres_match:
            acres_match = re.search(r'(?:parcel\s+area|land\s+area|area|क्षेत्रफल)[\s:.]*([0-9.]+)', text, re.IGNORECASE)

        if acres_match:
            val = acres_match.group(1)
            extracted_fields.append({
                "field": "parcelArea",
                "label": "Parcel Area",
                "value": f"{val} Acres",
                "confidence": 0.92,
            })
        else:
            consistency_issues.append({
                "field": "parcelArea",
                "severity": "warning",
                "message": "Parcel area could not be reliably extracted from land records.",
            })

    elif doc_type == "ration_card":
        card_type_match = re.search(r'\b(AAY|PHH|BPL|APL|Antyodaya|Priority Household|पात्र गृहस्थी|अंत्योदय)\b', text, re.IGNORECASE)
        if card_type_match:
            card_val = card_type_match.group(1).upper()
            if any(k in card_val for k in ("PHH", "PRIORITY", "पात्र")):
                card_val = "Priority Household (PHH)"
            elif any(k in card_val for k in ("AAY", "ANTYODAYA", "अंत्योदय")):
                card_val = "Antyodaya Anna Yojana (AAY)"
            extracted_fields.append({
                "field": "cardType",
                "label": "Card Type",
                "value": card_val,
                "confidence": 0.94,
            })
        else:
            consistency_issues.append({
                "field": "cardType",
                "severity": "warning",
                "message": "Ration card category could not be reliably extracted from document.",
            })

    elif doc_type == "identity_proof":
        id_doc_val = None
        if re.search(r'(?:aadhaar|uid|आधार)', text, re.IGNORECASE) or (masked_number and masked_number.startswith("XXXX-XXXX")):
            id_doc_val = "Aadhaar Card"
        elif re.search(r'(?:pan\s+card|permanent\s+account)', text, re.IGNORECASE) or (masked_number and masked_number.startswith("XXXXXX")):
            id_doc_val = "PAN Card"
        elif re.search(r'(?:voter|epic|निर्वाचन)', text, re.IGNORECASE):
            id_doc_val = "Voter ID"

        if id_doc_val:
            extracted_fields.append({
                "field": "documentType",
                "label": "Identity Document",
                "value": id_doc_val,
                "confidence": 0.99,
            })

    # Consistency checks against user profile
    if profile_dict:
        user_name = profile_dict.get("fullName")
        if user_name and user_name.lower() not in text.lower() and len(text) > 100:
            consistency_issues.append({
                "field": "fullName",
                "severity": "info",
                "message": f"Name on profile '{user_name}' was not detected in document text.",
            })

    return extracted_fields, consistency_issues, expires_on, masked_number


def process_document_job(
    user_id: str,
    document_id: str,
    job_id: str,
    content: bytes,
    mime_type: str,
    doc_type: str,
    doc_name: str,
    profile_dict: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Executes durable document processing and updates DB state.
    Generates in-app notifications for completion / expiry alerts.
    """
    now = datetime.now(timezone.utc)
    today = date.today()

    extracted_fields, issues, expires_on, masked_num = extract_document_fields(
        doc_type=doc_type,
        mime_type=mime_type,
        content=content,
        profile_dict=profile_dict,
    )

    # Determine final state
    final_state = "extracted"
    notes = "Document metadata extracted successfully. Official authority verification was not performed."

    # If extraction is uncertain or critical fields are missing, mark as needs_attention
    has_warning_issues = any(i.get("severity") in ("warning", "error") for i in issues)
    if not extracted_fields or has_warning_issues:
        final_state = "needs_attention"
        notes = "Document processing completed with uncertain or missing extractions. Manual verification required."
    elif expires_on:
        if expires_on <= today:
            final_state = "needs_attention"
            notes = f"Document expired on {expires_on.isoformat()}. Renewal required."
        elif expires_on <= (today + timedelta(days=30)):
            final_state = "needs_attention"
            notes = f"Document expires soon on {expires_on.isoformat()} (within 30 days)."

    # Update DB
    with get_db_connection(user_id=user_id, role="benefo_worker") as conn:
        with conn.cursor() as cur:
            # 1. Update document_jobs
            cur.execute("""
                UPDATE benefo.document_jobs
                SET state = 'completed',
                    extracted_fields = %s,
                    consistency_issues = %s,
                    finished_at = %s,
                    updated_at = %s
                WHERE id = %s AND user_id = %s;
            """, (json.dumps(extracted_fields), json.dumps(issues), now, now, job_id, user_id))

            # 2. Update documents
            cur.execute("""
                UPDATE benefo.documents
                SET state = %s,
                    expires_on = %s,
                    masked_number = %s,
                    updated_at = %s
                WHERE id = %s AND user_id = %s;
            """, (final_state, expires_on, masked_num, now, document_id, user_id))

            # 3. Insert notification
            notif_type = "warning" if final_state == "needs_attention" else "document"
            notif_title = f"Document Alert: {doc_name}" if final_state == "needs_attention" else f"Document Processed: {doc_name}"
            event_key = f"doc_job_{document_id}_{job_id}"

            cur.execute("""
                INSERT INTO benefo.notifications (
                    user_id, event_key, type, title, description, document_id, created_at
                ) VALUES (
                    %s, %s, %s, %s, %s, %s, %s
                )
                ON CONFLICT (user_id, event_key) DO NOTHING;
            """, (user_id, event_key, notif_type, notif_title, notes, document_id, now))

    return {
        "status": final_state,
        "extractedFields": extracted_fields,
        "consistencyIssues": issues,
        "expiresOn": expires_on.isoformat() if expires_on else None,
        "maskedNumber": masked_num,
        "verificationNotes": notes,
    }
