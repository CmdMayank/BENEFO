import { SUPPORTED_CONVERSATION_LANGUAGES } from '../config/aiConfig.js';

const DEVANAGARI_REGEX = /[\u0900-\u097F]/;

const HINGLISH_MARKERS =
  /\b(mujhe|mujhko|mera|meri|mere|main|mein|hoon|hu|hai|hain|kya|kaise|kahan|kitna|kitni|chahiye|batao|bataiye|samjhao|samjha|yojana|yojna|sarkari|kisan|kisaan|padhai|umar|aay|saal|kagaz|patrata|madad|jaanana|jaanna|dhanyavaad|shukriya|namaste|namaskar|haan|nahi|nahin|chhodo|theek|abhi|rehta|rehti|rehte|karna|karne|ke liye|ke baare)\b/i;

const SKIP_PATTERNS =
  /^(skip|skip this|next|pass|later|not now|prefer not to say|don'?t want to share|do not want to share|leave it|chhodo|chhod do|skip karo|aage badho|nahi batana)$/i;

const CONSENT_ACCEPT_PATTERNS =
  /^(yes|yep|yeah|ok|okay|sure|fine|agree|i agree|consent|go ahead|haan|ha|ji|ji haan|theek hai|thik hai|bilkul|kar sakte ho|note kar lo)\b/i;

const CONSENT_DECLINE_PATTERNS =
  /^(no|nope|nah|decline|don'?t|do not|never|refuse|nahi|nahin|mat karo|mana)\b/i;

const CORRECTION_MARKERS =
  /\b(actually|sorry|correction|change|update|instead|not\b|galat|nahi\b|badal|edit)\b/i;

/**
 * Normalizes untrusted user text by stripping ASCII control characters
 * while preserving Devanagari, English, Hinglish, and line breaks.
 *
 * @param {string} text
 * @returns {string}
 */
export function sanitizeUntrustedInput(text) {
  if (typeof text !== 'string') {
    return '';
  }
  let cleaned = '';
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if ((code >= 32 && code !== 127) || code === 9 || code === 10 || code === 13) {
      cleaned += text[i];
    }
  }
  return cleaned.trim();
}

/**
 * Normalizes a language tag into `'en'`, `'hi'`, or `'hinglish'`.
 *
 * @param {string} [language='en']
 * @returns {'en' | 'hi' | 'hinglish'}
 */
export function normalizeLanguageCode(language = 'en') {
  const lower = String(language || 'en').trim().toLowerCase();
  if (lower === 'hinglish') {
    return SUPPORTED_CONVERSATION_LANGUAGES.HINGLISH;
  }
  if (lower === 'hi' || lower.startsWith('hi-')) {
    return SUPPORTED_CONVERSATION_LANGUAGES.HI;
  }
  return SUPPORTED_CONVERSATION_LANGUAGES.EN;
}

/**
 * Detects whether a user utterance is Hindi (Devanagari), Hinglish, or English,
 * preserving the existing language preference for neutral/short inputs (e.g. "25").
 *
 * @param {string} text
 * @param {string} [preferredLanguage='en']
 * @returns {'en' | 'hi' | 'hinglish'}
 */
export function detectMessageLanguage(text, preferredLanguage = 'en') {
  const clean = sanitizeUntrustedInput(text);
  const fallback = normalizeLanguageCode(preferredLanguage);

  if (!clean) {
    return fallback;
  }

  if (DEVANAGARI_REGEX.test(clean)) {
    return SUPPORTED_CONVERSATION_LANGUAGES.HI;
  }

  if (HINGLISH_MARKERS.test(clean)) {
    return SUPPORTED_CONVERSATION_LANGUAGES.HINGLISH;
  }

  // Short answers like "25" or "Farmer" keep the established conversation language.
  if (clean.split(/\s+/).length <= 2 && /^\d+$/.test(clean)) {
    return fallback;
  }

  if (/[a-zA-Z]{3,}/.test(clean)) {
    return fallback === SUPPORTED_CONVERSATION_LANGUAGES.HINGLISH
      ? SUPPORTED_CONVERSATION_LANGUAGES.HINGLISH
      : SUPPORTED_CONVERSATION_LANGUAGES.EN;
  }

  return fallback;
}

export function isSkipReply(text) {
  return SKIP_PATTERNS.test(sanitizeUntrustedInput(text));
}

export function isConsentAccepted(text) {
  return CONSENT_ACCEPT_PATTERNS.test(sanitizeUntrustedInput(text));
}

export function isConsentDeclined(text) {
  return CONSENT_DECLINE_PATTERNS.test(sanitizeUntrustedInput(text));
}

export function hasCorrectionIntent(text) {
  return CORRECTION_MARKERS.test(sanitizeUntrustedInput(text));
}

/**
 * Detects sensitive credential/PII patterns that must never be stored or echoed.
 *
 * @param {string} text
 * @returns {boolean}
 */
export function containsForbiddenSensitiveInput(text) {
  const clean = sanitizeUntrustedInput(text);
  if (!clean) {
    return false;
  }

  const aadhaarPattern = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
  const explicitCredentialPattern =
    /\b(aadhaar|aadhar|otp|password|pin number|cvv|account number|ifsc)\b/i;

  return aadhaarPattern.test(clean) || explicitCredentialPattern.test(clean);
}
