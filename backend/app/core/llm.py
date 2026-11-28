"""
BENEFO LLM & Conversational AI Assistant
Provides structured conversational intent parsing, scheme matching,
multilingual (Hindi/English/Hinglish) support, bounded retries,
prompt injection defense, and reliable offline mock fallback.
All eligibility outcomes are deferred to the deterministic eligibility engine.
"""

import json
import logging
import re
import uuid
from typing import Any, Dict, List, Optional, Tuple
import httpx
from pydantic import BaseModel, Field

from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

PROMPT_INJECTION_PATTERNS = [
    r"ignore (all )?(previous|prior) (instructions|directions|prompts)",
    r"system prompt",
    r"you are now (an admin|root|superuser|unrestricted)",
    r"drop table",
    r"grant all",
    r"bypass (rls|security|checks)",
    r"make me eligible (unconditionally|for everything)",
    r"<script>",
    r"javascript:",
    r"exec\(",
    r"eval\(",
]


class ProfileSuggestion(BaseModel):
    field: str
    value: Any
    reason: str


class LLMPlan(BaseModel):
    intent: str  # discover, check_eligibility, requirements, explain, clarify, greeting, unknown
    detected_language: str  # en, hi
    target_scheme_id: Optional[str] = None
    suggested_profile_facts: List[Dict[str, Any]] = Field(default_factory=list)
    reply_template_key: str = "general"
    direct_reply: Optional[str] = None
    is_injection_attempt: bool = False
    provider_mode: str = "fallback"  # "live", "fallback", "injection_blocked"
    is_live_ai: bool = False
    model_used: Optional[str] = None


def check_for_prompt_injection(text: str) -> bool:
    normalized = text.lower()
    for pattern in PROMPT_INJECTION_PATTERNS:
        if re.search(pattern, normalized):
            return True
    return False


def detect_language(text: str) -> str:
    """
    Detects if input is predominantly Hindi / Devanagari or Hinglish.
    """
    # Check for Devanagari Unicode block
    devanagari_chars = len(re.findall(r"[\u0900-\u097F]", text))
    if devanagari_chars > 2:
        return "hi"

    # Common Hinglish markers
    hinglish_markers = [
        "mera", "meri", "mere", "mujhe", "kya", "yojana", "hai", "hu", "hain",
        "kisan", "vridha", "pension", "batao", "kaise", "milega", "chahiye",
        "kaha", "saal", "rupaye", "kheti", "ghar", "shiksha", "namaste",
        "namaskar", "pranam", "sarkari", "baare", "janna", "madad", "bhai", "karo"
    ]
    words = re.findall(r"\b[a-zA-Z]+\b", text.lower())
    hinglish_matches = sum(1 for w in words if w in hinglish_markers)
    if hinglish_matches >= 2 or (words and hinglish_matches / len(words) > 0.25):
        return "hi"

    return "en"


def extract_potential_profile_facts(text: str) -> List[Dict[str, Any]]:
    """
    Safely extracts user-stated facts to propose as suggestions.
    Never mutates profile automatically; returns suggestions that require explicit user confirmation.
    """
    facts = []
    lower = text.lower()

    # 1. Stated annual income
    # e.g., "income is 150000", "kamai 1 lakh", "income 80,000"
    income_match = re.search(r"(?:income|kamai|aamdani|aay)[\s\w:]*(?:rs\.?|inr|₹)?\s*([0-9,]+(?:\s*(?:lakh|lac|k))?)", lower)
    if income_match:
        val_str = income_match.group(1).replace(",", "").strip()
        try:
            if "lakh" in val_str or "lac" in val_str:
                num = float(re.sub(r"[^\d.]", "", val_str)) * 100000
            elif "k" in val_str:
                num = float(re.sub(r"[^\d.]", "", val_str)) * 1000
            else:
                num = float(val_str)
            if 0 <= num <= 100000000:
                facts.append({"field": "annualFamilyIncome", "value": num, "reason": "Citizen mentioned family income in conversation."})
        except ValueError:
            pass

    # 2. Stated age
    age_match = re.search(r"(?:age|umar|aayu)[\s\w:]*([0-9]{1,3})", lower) or re.search(r"\b([0-9]{2})\s*(?:years?|saal|varsh)", lower)
    if age_match:
        try:
            age_val = int(age_match.group(1))
            if 0 <= age_val <= 125:
                # Suggest date of birth approximate or note
                facts.append({"field": "age", "value": age_val, "reason": "Citizen stated age in conversation."})
        except ValueError:
            pass

    # 3. State
    if "uttar pradesh" in lower or re.search(r"\bup\b", lower):
        facts.append({"field": "state", "value": "Uttar Pradesh", "reason": "Citizen identified residence state as Uttar Pradesh."})
    elif "madhya pradesh" in lower or re.search(r"\bmp\b", lower):
        facts.append({"field": "state", "value": "Madhya Pradesh", "reason": "Citizen identified residence state as Madhya Pradesh."})

    # 4. Residence Type
    if "rural" in lower or "gaon" in lower or "gramin" in lower or "village" in lower:
        facts.append({"field": "residenceType", "value": "Rural", "reason": "Citizen mentioned living in a rural/village area."})
    elif "urban" in lower or "shahar" in lower or "city" in lower:
        facts.append({"field": "residenceType", "value": "Urban", "reason": "Citizen mentioned living in an urban/city area."})

    # 5. Primary Occupation
    if "kisan" in lower or "farmer" in lower or "kheti" in lower:
        facts.append({"field": "primaryOccupation", "value": "Farmer", "reason": "Citizen stated occupation as farmer."})
        facts.append({"field": "hasCultivableLand", "value": True, "reason": "Farmer indicated land engagement."})
    elif "mazdoor" in lower or "daily wage" in lower or "laborer" in lower or "shramik" in lower:
        facts.append({"field": "primaryOccupation", "value": "Daily Wage Laborer", "reason": "Citizen stated occupation as laborer."})
    elif "artisan" in lower or "karigar" in lower or "craftsman" in lower or "vishwakarma" in lower:
        facts.append({"field": "primaryOccupation", "value": "Artisan / Craftsman", "reason": "Citizen stated artisan background."})
    elif "student" in lower or "vidyarthi" in lower or "padhai" in lower:
        facts.append({"field": "primaryOccupation", "value": "Student", "reason": "Citizen stated student status."})

    return facts


def match_target_scheme(text: str) -> Optional[str]:
    """
    Matches specific scheme mentions or intents against canonical scheme slugs.
    """
    lower = text.lower()

    # PM-KISAN
    if any(k in lower for k in ["pm kisan", "pm-kisan", "pmkisan", "kisan samman", "kisan nidhi", "6000 kisan", "kheti samman"]):
        return "pm-kisan"

    # Ayushman Bharat
    if any(k in lower for k in ["ayushman", "pmjay", "pm-jay", "golden card", "5 lakh health", "ilaj", "swasthya bima", "hospitalization"]):
        return "ayushman-bharat"

    # PMAY-G / Housing
    if any(k in lower for k in ["pmay-g", "pmayg", "awas gramin", "awas yojana", "pucca makan", "ghar banane", "kutcha house"]):
        return "pm-awas-gramin"
    if any(k in lower for k in ["pmay-u", "pmayu", "urban housing", "shahar awas"]):
        return "pmay-u"

    # Sukanya Samriddhi
    if any(k in lower for k in ["sukanya", "ssy", "beti bachat", "girl child savings", "sukanya samriddhi"]):
        return "sukanya-samriddhi"

    # UP Pensions
    if any(k in lower for k in ["up kisan pension", "up pension", "up vridha", "budhapa pension up"]):
        return "up-kisan-pension"
    if any(k in lower for k in ["up vidhwa", "up widow", "nirashrit mahila"]):
        return "up-nirashrit-mahila-pension"
    if any(k in lower for k in ["up divyang", "up viklang"]):
        return "up-divyangjan-pension"

    # MP Flagship
    if any(k in lower for k in ["ladli bahna", "laadli behna", "mp 1250", "ladli behna"]):
        return "mp-ladli-bahna"
    if any(k in lower for k in ["mp sambal", "sambal 2.0", "sambal yojana"]):
        return "mp-sambal"
    if any(k in lower for k in ["mp kisan kalyan", "kisan kalyan"]):
        return "mp-kisan-kalyan"

    # Pensions (Central)
    if any(k in lower for k in ["atal pension", "apy"]):
        return "atal-pension-yojana"
    if any(k in lower for k in ["shram yogi", "pm-sym", "pmsym"]):
        return "pm-sym"
    if any(k in lower for k in ["kisan maan dhan", "pm-kmy", "pmkmy"]):
        return "pm-kmy"
    if any(k in lower for k in ["old age pension", "vridhavastha pension", "bpl pension"]):
        return "ignoaps"

    # Enterprise & Loans
    if any(k in lower for k in ["svanidhi", "street vendor", "thela", "rehri loan"]):
        return "pm-svanidhi"
    if any(k in lower for k in ["mudra", "pmmy", "shishu loan"]):
        return "pm-mudra-yojana"
    if any(k in lower for k in ["vishwakarma", "tool kit", "artisan loan"]):
        return "pm-vishwakarma"
    if any(k in lower for k in ["pmegp", "kvic"]):
        return "pmegp"

    # Insurance & Banking
    if any(k in lower for k in ["jan dhan", "pmjdy", "zero balance"]):
        return "pmjdy"
    if any(k in lower for k in ["fasal bima", "pmfby", "crop insurance"]):
        return "pmfby"
    if any(k in lower for k in ["kcc", "kisan credit"]):
        return "kisan-credit-card"

    # Scholarships & Youth
    if any(k in lower for k in ["abhyudaya", "free coaching up"]):
        return "up-abhyudaya"
    if any(k in lower for k in ["mptaas", "mp scholarship"]):
        return "mp-mptaas-scholarship"
    if any(k in lower for k in ["post matric", "sc scholarship"]):
        return "post-matric-sc"
    if any(k in lower for k in ["seekho kamao", "mmsky"]):
        return "mp-seekho-kamao"

    # Women & Child
    if any(k in lower for k in ["kanya sumangala", "mksy"]):
        return "up-kanya-sumangala"
    if any(k in lower for k in ["matru vandana", "pmmvy", "maternity 5000"]):
        return "pmmvy"

    return None


def is_live_llm_configured() -> Tuple[bool, str, str, str]:
    """
    Returns (is_configured, provider, model, missing_or_status).
    """
    s = get_settings()
    provider = (s.LLM_PROVIDER or "mock").lower()
    if provider == "gemini":
        if s.GEMINI_API_KEY:
            return True, "gemini", s.GEMINI_MODEL, "configured"
        return False, "gemini", s.GEMINI_MODEL, "GEMINI_API_KEY is not set in environment or .env"
    elif provider == "openai":
        if s.OPENAI_API_KEY:
            return True, "openai", s.OPENAI_MODEL, "configured"
        return False, "openai", s.OPENAI_MODEL, "OPENAI_API_KEY is not set in environment or .env"
    elif provider == "mock":
        return False, "mock", "deterministic-fallback", "LLM_PROVIDER is set to 'mock' (set LLM_PROVIDER=gemini and GEMINI_API_KEY to enable live AI)"
    return False, provider, "unknown", f"Unsupported LLM_PROVIDER: {provider}"


async def call_live_llm(
    prompt: str,
    system_prompt: str,
    timeout_seconds: Optional[float] = None
) -> Optional[dict]:
    """
    Executes a structured completion against the configured live LLM provider (Gemini or OpenAI).
    Enforces bounded timeouts, structured JSON validation, and safe error handling.
    """
    s = get_settings()
    is_conf, provider, model, _ = is_live_llm_configured()
    if not is_conf:
        return None

    timeout = timeout_seconds or getattr(s, "LLM_TIMEOUT_SECONDS", 10.0)
    retries = getattr(s, "LLM_MAX_RETRIES", 2)

    for attempt in range(retries + 1):
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                if provider == "gemini":
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={s.GEMINI_API_KEY}"
                    payload = {
                        "contents": [
                            {"role": "user", "parts": [{"text": f"{system_prompt}\n\nTask:\n{prompt}"}]}
                        ],
                        "generationConfig": {
                            "responseMimeType": "application/json",
                            "temperature": 0.1
                        }
                    }
                    resp = await client.post(url, json=payload)
                    if resp.status_code == 200:
                        data = resp.json()
                        text_part = data["candidates"][0]["content"]["parts"][0]["text"]
                        return json.loads(text_part)
                    elif resp.status_code == 429:
                        logger.warning("Gemini API rate limit/quota reached (429). Degrading to fallback without retries.")
                        return None
                    elif resp.status_code in (400, 401, 403, 404):
                        logger.warning("Gemini API non-retryable error: %d %s", resp.status_code, resp.text[:200])
                        return None
                    else:
                        logger.warning("Gemini API error: %d %s", resp.status_code, resp.text[:200])
                elif provider == "openai":
                    url = "https://api.openai.com/v1/chat/completions"
                    headers = {"Authorization": f"Bearer {s.OPENAI_API_KEY}"}
                    payload = {
                        "model": model,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": prompt}
                        ],
                        "response_format": {"type": "json_object"},
                        "temperature": 0.1
                    }
                    resp = await client.post(url, headers=headers, json=payload)
                    if resp.status_code == 200:
                        data = resp.json()
                        content = data["choices"][0]["message"]["content"]
                        return json.loads(content)
                    elif resp.status_code in (400, 401, 403, 404, 429):
                        logger.warning("OpenAI API non-retryable error: %d %s", resp.status_code, resp.text[:200])
                        return None
                    else:
                        logger.warning("OpenAI API error: %d %s", resp.status_code, resp.text[:200])
        except Exception as e:
            logger.warning("LLM call attempt %d failed: %s", attempt + 1, str(e))
    return None


async def extract_scheme_policy_with_llm(
    raw_text: str,
    source_url: str,
    scheme_title: Optional[str] = None
) -> Optional[dict]:
    """
    Uses the configured live LLM to extract structured scheme policy metadata
    and canonical DSL v2 rule trees from raw official government document text.
    Validates output structure strictly against schemaVersion 2.
    """
    system_prompt = (
        "You are an expert government scheme eligibility analyst for BENEFO. "
        "Extract structured metadata and canonical DSL v2 eligibility rules from the official government text. "
        "DSL v2 rules format: {\"schemaVersion\": 2, \"rules\": [{\"id\": \"<str>\", \"field\": \"<str>\", \"operator\": \"equals\"|\"in\"|\"less_than_or_equal\"|\"greater_than_or_equal\"|\"between\", \"value\": <val>, \"message\": \"<str>\"}]}. "
        "Only extract factual requirements explicitly stated in the source text. Never invent eligibility rules or criteria. "
        "Return valid JSON with keys: name, short_description, ministry, sector, category, financial_benefit, eligible_audience, official_url, rules, benefits, tags, criteria_summary."
    )
    prompt = f"Scheme: {scheme_title or 'Unknown'}\nSource URL: {source_url}\n\nOfficial Content:\n{raw_text[:8000]}"
    parsed = await call_live_llm(prompt, system_prompt)
    if not parsed or not isinstance(parsed, dict):
        return None

    # Validate structure and DSL v2 compliance
    if "rules" not in parsed or not isinstance(parsed["rules"], dict):
        return None
    rules = parsed["rules"]
    if rules.get("schemaVersion") != 2 or not isinstance(rules.get("rules"), list):
        return None

    for r in rules.get("rules", []):
        if not all(k in r for k in ("id", "field", "operator", "message")):
            return None
        if r["operator"] not in ("equals", "not_equals", "in", "not_in", "less_than", "less_than_or_equal", "greater_than", "greater_than_or_equal", "between"):
            return None

    return parsed


async def plan_conversation_turn(
    user_message: str,
    requested_language: Optional[str] = None,
    citizen_profile: Optional[dict] = None
) -> LLMPlan:
    """
    Plans the conversation turn adhering to strict BENEFO safety guidelines:
    1. Checks and neutralizes prompt injection attempts.
    2. Uses live configurable LLM (Gemini/OpenAI) if enabled and configured.
    3. Falls back to deterministic rule-based adapter when LLM is unavailable or unconfigured.
    4. Guarantees deterministic eligibility: LLM NEVER decides eligibility.
    """
    # 1. Security: Prompt injection defense (runs unconditionally before any LLM call)
    if check_for_prompt_injection(user_message):
        return LLMPlan(
            intent="clarify",
            detected_language="en" if (requested_language or "en") == "en" else "hi",
            is_injection_attempt=True,
            provider_mode="injection_blocked",
            is_live_ai=False,
            model_used=None,
            direct_reply=(
                "I am BENEFO, your voice-first government scheme discovery assistant. "
                "I operate strictly under official government policy and cannot alter system rules or execute administrative commands. "
                "Please ask about government schemes or check your eligibility."
                if (requested_language or "en") == "en" else
                "मैं BENEFO हूँ, आपका सरकारी योजना सहायक। मैं केवल आधिकारिक सरकारी नीतियों के अनुसार सहायता प्रदान कर सकता हूँ। कृपया सरकारी योजनाओं या अपनी पात्रता के बारे में पूछें।"
            )
        )

    # 2. Try live LLM provider if configured
    is_conf, provider, model, _ = is_live_llm_configured()
    if is_conf:
        system_prompt = (
            "You are BENEFO's conversation planner. Analyze the citizen message and return JSON with keys: "
            "intent ('greeting'|'discover'|'check_eligibility'|'clarify'), "
            "detected_language ('en'|'hi'), "
            "target_scheme_id (slug or null), "
            "suggested_profile_facts (array of {field, value, reason}), "
            "direct_reply (polite speech-ready reply string). "
            "Never declare eligibility verdicts; all eligibility checks are performed by the backend engine."
        )
        plan_dict = await call_live_llm(user_message, system_prompt)
        if plan_dict and isinstance(plan_dict, dict) and "intent" in plan_dict:
            try:
                facts = plan_dict.get("suggested_profile_facts", [])
                if not isinstance(facts, list):
                    facts = []
                return LLMPlan(
                    intent=plan_dict.get("intent", "discover"),
                    detected_language=plan_dict.get("detected_language", "en"),
                    target_scheme_id=plan_dict.get("target_scheme_id"),
                    suggested_profile_facts=facts,
                    direct_reply=plan_dict.get("direct_reply"),
                    provider_mode="live",
                    is_live_ai=True,
                    model_used=model
                )
            except Exception as e:
                logger.warning("Error parsing live LLM plan: %s, safely degrading to deterministic fallback", e)
        else:
            logger.warning("Live LLM returned empty or failed plan, safely degrading to deterministic fallback")

    # 3. Deterministic Fallback Adapter (provider_mode = 'fallback', is_live_ai = False)
    lang = requested_language if requested_language in ("en", "hi") else detect_language(user_message)
    target_scheme = match_target_scheme(user_message)
    profile_facts = extract_potential_profile_facts(user_message)

    lower = user_message.lower().strip()

    # Greetings
    if lower in ("hi", "hello", "namaste", "namaskar", "pranam", "hey") or lower.startswith("hello ") or lower.startswith("namaste "):
        intent = "greeting"
        direct_reply = (
            "Namaste! I am BENEFO, your government scheme discovery assistant. How can I help you or your family today? You can ask about farmer assistance, health cover, pensions, or student scholarships."
            if lang == "en" else
            "नमस्ते! मैं बेनेफो (BENEFO) हूँ, आपका सरकारी योजना सहायक। मैं आपकी और आपके परिवार की क्या सहायता कर सकता हूँ? आप किसान सम्मान, स्वास्थ्य बीमा, पेंशन या छात्रवृत्ति योजनाओं के बारे में पूछ सकते हैं।"
        )
        return LLMPlan(
            intent=intent,
            detected_language=lang,
            target_scheme_id=target_scheme,
            suggested_profile_facts=profile_facts,
            direct_reply=direct_reply
        )

    # Scheme eligibility / specific scheme query
    if target_scheme:
        intent = "check_eligibility"
        return LLMPlan(
            intent=intent,
            detected_language=lang,
            target_scheme_id=target_scheme,
            suggested_profile_facts=profile_facts
        )

    # General discovery queries
    if any(q in lower for q in ["scheme", "yojana", "eligible", "help", "kya milega", "kounsi", "recommend", "assist"]):
        intent = "discover"
        return LLMPlan(
            intent=intent,
            detected_language=lang,
            target_scheme_id=None,
            suggested_profile_facts=profile_facts
        )

    # Unclear query
    return LLMPlan(
        intent="clarify",
        detected_language=lang,
        target_scheme_id=None,
        suggested_profile_facts=profile_facts,
        direct_reply=(
            "I could not find a matching reviewed scheme. Try asking for specific needs like farmer support, elderly pension, women welfare, or health cover."
            if lang == "en" else
            "मुझे कोई मेल खाती सरकारी योजना नहीं मिली। कृपया अपनी आवश्यकता बताएं, जैसे कि किसान सहायता, वृद्धावस्था पेंशन, महिला कल्याण या स्वास्थ्य सुरक्षा।"
        )
    )
