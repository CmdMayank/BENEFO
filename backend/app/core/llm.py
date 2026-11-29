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
    Detects if input is Hindi (Devanagari), Hinglish (Romanized Hindi), or English.
    """
    devanagari_chars = len(re.findall(r"[\u0900-\u097F]", text))
    if devanagari_chars > 2:
        return "hi"

    hinglish_markers = {
        "mera", "meri", "mere", "mujhe", "muja", "mujko", "mujhko", "humko", "hum", "aap",
        "aapka", "kya", "yojana", "yojna", "yojnaayein", "hai", "hu", "hun", "hoon", "hain",
        "kuch", "kuchh", "kisan", "vridha", "pension", "bata", "batao", "btao", "bataye",
        "bataiye", "btaiye", "btado", "kaise", "mile", "milega", "milegi", "milta", "milti",
        "milenge", "chahiye", "chahie", "chaahiye", "chayie", "kaha", "kahan", "saal",
        "rupaye", "paisa", "paise", "kheti", "ghar", "shiksha", "namaste", "namaskar",
        "pranam", "sarkari", "baare", "janna", "madad", "karo", "kro", "karna", "krna",
        "dikhao", "dikhayein", "kaun", "kaunsi", "konsi", "padhai", "chhatravritti",
        "chhatra", "vidyarthi", "dastavez", "kagaz", "patra", "yogyata", "mein", "ke",
        "liye", "wala", "wali", "nahi", "nahin", "nhi", "haan", "lagte", "lagti", "dena",
    }
    words = re.findall(r"\b[a-zA-Z]+\b", text.lower())
    hinglish_matches = sum(1 for w in words if w in hinglish_markers)
    if hinglish_matches >= 2 or (words and hinglish_matches >= 1 and hinglish_matches / len(words) >= 0.2):
        return "hinglish"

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
    elif provider == "groq":
        if s.GROQ_API_KEY:
            return True, "groq", s.GROQ_MODEL, "configured"
        return False, "groq", s.GROQ_MODEL, "GROQ_API_KEY is not set in environment or .env"
    elif provider == "mock":
        return False, "mock", "deterministic-fallback", "LLM_PROVIDER is set to 'mock' (set LLM_PROVIDER=gemini and GEMINI_API_KEY to enable live AI)"
    return False, provider, "unknown", f"Unsupported LLM_PROVIDER: {provider}"


async def _call_gemini(
    prompt: str,
    system_prompt: str,
    model: str,
    api_key: str,
    timeout: float,
) -> Optional[dict]:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload = {
        "contents": [
            {"role": "user", "parts": [{"text": f"{system_prompt}\n\nTask:\n{prompt}"}]}
        ],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.1,
        },
    }
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(url, json=payload)
        if resp.status_code == 200:
            data = resp.json()
            text_part = data["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text_part)
        logger.warning("Gemini API error: %d %s", resp.status_code, resp.text[:200])
    except Exception as exc:
        logger.warning("Gemini call failed: %s", str(exc))
    return None


async def _call_openai_compatible(
    url: str,
    prompt: str,
    system_prompt: str,
    model: str,
    api_key: str,
    timeout: float,
    label: str = "OpenAI",
) -> Optional[dict]:
    headers = {"Authorization": f"Bearer {api_key}"}
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": prompt},
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.1,
    }
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(url, headers=headers, json=payload)
        if resp.status_code == 200:
            data = resp.json()
            content = data["choices"][0]["message"]["content"]
            return json.loads(content)
        logger.warning("%s API error: %d %s", label, resp.status_code, resp.text[:200])
    except Exception as exc:
        logger.warning("%s call failed (%s): %s", label, type(exc).__name__, str(exc))
    return None


async def _call_openai(
    prompt: str,
    system_prompt: str,
    model: str,
    api_key: str,
    timeout: float,
) -> Optional[dict]:
    return await _call_openai_compatible(
        "https://api.openai.com/v1/chat/completions",
        prompt,
        system_prompt,
        model,
        api_key,
        timeout,
        label="OpenAI",
    )


async def _call_groq(
    prompt: str,
    system_prompt: str,
    model: str,
    api_key: str,
    timeout: float,
) -> Optional[dict]:
    return await _call_openai_compatible(
        "https://api.groq.com/openai/v1/chat/completions",
        prompt,
        system_prompt,
        model,
        api_key,
        timeout,
        label="Groq",
    )


async def call_live_llm(
    prompt: str,
    system_prompt: str,
    timeout_seconds: Optional[float] = None
) -> Optional[dict]:
    """
    Executes a structured completion against the configured live LLM provider
    with automatic failover across Gemini, Groq, and OpenAI.
    """
    s = get_settings()
    is_conf, provider, model, _ = is_live_llm_configured()
    if not is_conf:
        return None

    timeout = timeout_seconds or getattr(s, "LLM_TIMEOUT_SECONDS", 25.0)

    if provider == "gemini":
        result = await _call_gemini(prompt, system_prompt, model, s.GEMINI_API_KEY, timeout)
        if result is not None:
            return result
        if s.GROQ_API_KEY:
            logger.info("Gemini unavailable; failing over to Groq (%s).", s.GROQ_MODEL)
            result = await _call_groq(prompt, system_prompt, s.GROQ_MODEL, s.GROQ_API_KEY, timeout)
            if result is not None:
                return result
        if s.OPENAI_API_KEY:
            logger.info("Failing over to OpenAI (%s).", s.OPENAI_MODEL)
            return await _call_openai(prompt, system_prompt, s.OPENAI_MODEL, s.OPENAI_API_KEY, timeout)
        return None

    if provider == "groq":
        result = await _call_groq(prompt, system_prompt, model, s.GROQ_API_KEY, timeout)
        if result is not None:
            return result
        if s.GEMINI_API_KEY:
            logger.info("Groq unavailable; failing over to Gemini (%s).", s.GEMINI_MODEL)
            return await _call_gemini(prompt, system_prompt, s.GEMINI_MODEL, s.GEMINI_API_KEY, timeout)
        return None

    if provider == "openai":
        result = await _call_openai(prompt, system_prompt, model, s.OPENAI_API_KEY, timeout)
        if result is not None:
            return result
        if s.GROQ_API_KEY:
            return await _call_groq(prompt, system_prompt, s.GROQ_MODEL, s.GROQ_API_KEY, timeout)
        if s.GEMINI_API_KEY:
            return await _call_gemini(prompt, system_prompt, s.GEMINI_MODEL, s.GEMINI_API_KEY, timeout)
        return None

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
    citizen_profile: Optional[dict] = None,
    available_schemes: Optional[List[dict]] = None,
) -> LLMPlan:
    """
    Plans the conversation turn adhering to strict BENEFO safety guidelines:
    1. Checks and neutralizes prompt injection attempts.
    2. Uses live configurable LLM (Gemini/OpenAI) with citizen profile + backend schemes context.
    3. Falls back to deterministic rule-based adapter when LLM is unavailable or unconfigured.
    4. Guarantees deterministic eligibility: LLM NEVER decides eligibility.
    """
    # 1. Security: Prompt injection defense (runs unconditionally before any LLM call)
    if check_for_prompt_injection(user_message):
        inj_lang = (
            detect_language(user_message)
            if (requested_language or "auto").strip().lower() in ("", "auto")
            else requested_language.strip().lower()
        )
        return LLMPlan(
            intent="clarify",
            detected_language=inj_lang if inj_lang in ("en", "hi", "hinglish") else "en",
            is_injection_attempt=True,
            provider_mode="injection_blocked",
            is_live_ai=False,
            model_used=None,
            direct_reply=(
                "मैं BENEFO हूँ, आपका सरकारी योजना सहायक। मैं केवल आधिकारिक सरकारी नीतियों के अनुसार सहायता प्रदान कर सकता हूँ। कृपया सरकारी योजनाओं या अपनी पात्रता के बारे में पूछें।"
                if inj_lang == "hi" else
                "I am BENEFO, your voice-first government scheme discovery assistant. "
                "I operate strictly under official government policy and cannot alter system rules or execute administrative commands. "
                "Please ask about government schemes or check your eligibility."
            )
        )

    # 2. Try live LLM provider if configured
    resolved_mode = (requested_language or "auto").strip().lower()
    if resolved_mode not in ("en", "hi", "hinglish"):
        resolved_mode = "auto"
    auto_detected = detect_language(user_message)
    effective_target_lang = auto_detected if resolved_mode == "auto" else resolved_mode

    is_conf, provider, model, _ = is_live_llm_configured()
    if is_conf:
        profile_summary = {
            k: v for k, v in (citizen_profile or {}).items()
            if v is not None and v != ""
        }
        q_tokens = [t.strip(".,?!'\"") for t in user_message.lower().split() if len(t.strip(".,?!'\"")) >= 3]
        flagship_ids = {"pm-kisan", "ayushman-bharat", "pm-awas-gramin", "sukanya-samriddhi", "up-kisan-pension"}
        scored_schemes = []
        for s in (available_schemes or []):
            sid = str(s.get("public_id") or s.get("id") or "").lower()
            hay = f"{sid} {s.get('name', '')} {s.get('sector', '')} {s.get('category', '')} {s.get('eligible_audience', '')}".lower()
            score = sum(2 for tok in q_tokens if tok in hay) + (1 if sid in flagship_ids else 0)
            scored_schemes.append((score, s))
        scored_schemes.sort(key=lambda pair: pair[0], reverse=True)
        compact_schemes = [
            {
                "id": s.get("public_id") or s.get("id"),
                "name": s.get("name"),
                "sector": s.get("sector"),
                "benefit": s.get("financial_benefit") or s.get("financialBenefit"),
                "documents": (s.get("required_documents") or s.get("requiredDocuments") or [])[:4],
            }
            for _, s in scored_schemes[:18]
        ]

        lang_instruction = (
            "Respond in natural Hindi using Devanagari script ('hi')."
            if effective_target_lang == "hi"
            else "Respond in natural Hinglish (conversational Hindi written in Roman/English alphabet, 'hinglish')."
            if effective_target_lang == "hinglish"
            else "Respond in clear English ('en')."
        )
        if resolved_mode == "auto":
            lang_rule = (
                "Auto-detect the user's language from their question: "
                "if they wrote in English -> respond in English ('en'); "
                "if they wrote in Hindi Devanagari -> respond in Hindi Devanagari ('hi'); "
                "if they wrote in Hinglish (Hindi words in Roman script) -> respond in Hinglish ('hinglish'). "
                f"Detected hint for this message: '{auto_detected}'."
            )
        else:
            lang_rule = f"Strictly respond in requested language '{effective_target_lang}': {lang_instruction}"

        system_prompt = (
            "You are BENEFO, a helpful government welfare assistant for Indian citizens. "
            "You have access to the citizen's current profile and the backend's published scheme catalog below. "
            f"{lang_rule}\n"
            "Analyze the citizen's message and return valid JSON with keys:\n"
            "- intent: one of 'greeting' | 'discover' | 'profile_recommendations' | 'requirements' | 'check_eligibility' | 'explain' | 'clarify'\n"
            "  * Use 'requirements' when the user asks what documents are required for a scheme.\n"
            "  * Use 'profile_recommendations' when the user asks to check their profile and suggest schemes for them.\n"
            "  * Use 'check_eligibility' when the user asks if they qualify/are eligible for a specific scheme.\n"
            "  * Use 'discover' when the user searches/asks for schemes by topic (e.g. scholarship, student, farmer, health, housing, pension).\n"
            "  * Use 'explain' when the user asks for details/benefits/how to apply for a specific scheme or general welfare question.\n"
            "- detected_language: 'en' | 'hi' | 'hinglish'\n"
            "- target_scheme_id: exact matching scheme 'id' slug from the catalog if the question targets a specific scheme, else null\n"
            "- suggested_profile_facts: array of {field, value, reason} extracted from the user message\n"
            "- direct_reply: helpful, concise, accurate answer in the resolved language grounded ONLY in the provided profile and backend scheme catalog. "
            "If the user asks about schemes, mention only matching schemes from the catalog. Never fabricate eligibility approvals; deterministic eligibility is verified by the backend engine."
        )
        llm_prompt = (
            f"Requested language mode: {resolved_mode}\n"
            f"Citizen Profile: {json.dumps(profile_summary, default=str)}\n"
            f"Backend Scheme Catalog: {json.dumps(compact_schemes, default=str)}\n\n"
            f"Citizen Question: {user_message}"
        )
        plan_dict = await call_live_llm(llm_prompt, system_prompt)
        if plan_dict and isinstance(plan_dict, dict) and "intent" in plan_dict:
            try:
                facts = plan_dict.get("suggested_profile_facts", [])
                if not isinstance(facts, list):
                    facts = []
                out_lang = plan_dict.get("detected_language", effective_target_lang)
                if resolved_mode != "auto":
                    out_lang = resolved_mode
                elif out_lang not in ("en", "hi", "hinglish"):
                    out_lang = effective_target_lang
                return LLMPlan(
                    intent=plan_dict.get("intent", "discover"),
                    detected_language=out_lang,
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
    lang = effective_target_lang
    target_scheme = match_target_scheme(user_message)
    if not target_scheme and available_schemes:
        msg_low = user_message.lower()
        for s in available_schemes:
            sid = str(s.get("public_id") or s.get("id") or "").lower()
            sname = str(s.get("name") or "").lower()
            if (sid and sid in msg_low) or (sname and len(sname) > 5 and sname in msg_low):
                target_scheme = s.get("public_id") or s.get("id")
                break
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

    # Document requirements queries
    if any(k in lower for k in ["document", "documents", "required doc", "kagaz", "dastavez", "paperwork", "checklist"]):
        return LLMPlan(
            intent="requirements",
            detected_language=lang,
            target_scheme_id=target_scheme,
            suggested_profile_facts=profile_facts,
        )

    # Profile-based recommendations
    if any(k in lower for k in ["my profile", "check profile", "suggest", "for me", "mere liye", "meri profile", "based on profile"]):
        return LLMPlan(
            intent="profile_recommendations",
            detected_language=lang,
            target_scheme_id=target_scheme,
            suggested_profile_facts=profile_facts,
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
    if any(q in lower for q in ["scheme", "yojana", "eligible", "help", "kya milega", "kounsi", "recommend", "assist", "scholarship", "student", "farmer", "health", "housing", "pension", "loan"]):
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
            "I could not find a matching reviewed scheme. Try asking for specific needs like farmer support, elderly pension, student scholarships, or required documents."
            if lang == "en" else
            "मुझे कोई मेल खाती सरकारी योजना नहीं मिली। कृपया अपनी आवश्यकता बताएं, जैसे कि किसान सहायता, वृद्धावस्था पेंशन, छात्रवृत्ति या आवश्यक दस्तावेज़।"
        )
    )
