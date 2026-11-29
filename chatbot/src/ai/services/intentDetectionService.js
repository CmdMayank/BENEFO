import { INTENTS } from '../config/aiConfig.js';
import {
  sanitizeUntrustedInput,
  isSkipReply,
  isConsentAccepted,
  isConsentDeclined,
  hasCorrectionIntent,
} from '../utils/conversationUtils.js';

const INTENT_RULES = [
  {
    intent: INTENTS.GREETING,
    pattern:
      /^(?:(?:hi|hello|hey|namaste|namaskar|pranam|good morning|good afternoon|good evening|hlo|salam)\b|नमस्ते|नमस्कार|प्रणाम)/i,
  },
  {
    intent: INTENTS.DOCUMENT_REQUIREMENTS,
    pattern:
      /\b(document|documents|required documents|kagaz|kagazat|paperwork|certificate|certificates|checklist|दस्तावेज़|दस्तावेज|कागज़|कागज)\b/i,
  },
  {
    intent: INTENTS.ELIGIBILITY_QUERY,
    pattern:
      /\b(eligible|eligibility|qualify|criteria|patrata|am i eligible|check my eligibility|पात्र|पात्रता|योग्य|योग्यता)\b/i,
  },
  {
    intent: INTENTS.BENEFITS_QUERY,
    pattern:
      /\b(benefit|benefits|how much|amount|subsidy|financial help|labh|fayda|kitna paisa|लाभ|फायदा|राशि)\b/i,
  },
  {
    intent: INTENTS.APPLICATION_PROCESS,
    pattern:
      /\b(how to apply|apply|application|register|registration|process|steps|aavedan|आवेदन|अप्लाई)\b/i,
  },
  {
    intent: INTENTS.SCHEME_DISCOVERY,
    pattern:
      /\b(scheme|schemes|yojana|yojna|scholarship|scholarships|fellowship|pension|subsidy|government scheme|sarkari|welfare|find government schemes|योजना|योजनाएं|छात्रवृत्ति|सरकारी)\b/i,
  },
  {
    intent: INTENTS.CLARIFICATION,
    pattern:
      /\b(what do you mean|explain|clarify|didn'?t understand|samajh nahi|matlab|dubara|कैसे मतलब|समझ नहीं)\b/i,
  },
  {
    intent: INTENTS.GENERAL_GOVERNMENT_INFORMATION,
    pattern:
      /\b(portal|government service|how does (?:benefo|scheme sahayak)|what can you do|about (?:benefo|scheme sahayak)|ministry|department|सरकारी सेवा|पोर्टल)\b/i,
  },
  {
    intent: INTENTS.CITIZEN_PROFILE,
    pattern:
      /\b(i am a|i'?m a|my age|my income|annual income|farmers?|kisan|kisaan|students?|senior citizens?|unemployed|workers?|business|state|district)\b|किसान|छात्र|आय|उम्र|राज्य/i,
  },
];

const CONTEXTUAL_REFERENCE_PATTERN =
  /\b(that scheme|this scheme|that one|about it|same scheme|us yojana|is yojana|uske|iske)\b/i;

/**
 * Centralized, deterministic intent detector that evaluates conversation context
 * before classifying short follow-up answers.
 *
 * @param {Object} params
 * @param {string} params.message Raw user text.
 * @param {Object} [params.context={}] Active conversation context (`pendingFollowUp`, `awaitingConsent`, `currentIntent`).
 * @returns {{ primaryIntent: string, secondaryIntents: string[], isFollowUp: boolean, isContextualReference: boolean }}
 */
export function detectIntent({ message, context = {} }) {
  const clean = sanitizeUntrustedInput(message);
  if (!clean) {
    return {
      primaryIntent: INTENTS.UNKNOWN,
      secondaryIntents: [],
      isFollowUp: false,
      isContextualReference: false,
    };
  }

  const matches = [];
  for (const rule of INTENT_RULES) {
    if (rule.pattern.test(clean)) {
      matches.push(rule.intent);
    }
  }

  const isContextualReference = CONTEXTUAL_REFERENCE_PATTERN.test(clean);

  // Classify short answers or consent/skip replies as FOLLOW_UP_ANSWER only when context expects one.
  const hasPendingPrompt = Boolean(
    context.pendingFollowUp || context.awaitingConsent
  );
  const wordCount = clean.split(/\s+/).length;

  if (
    hasPendingPrompt &&
    (isSkipReply(clean) ||
      (context.awaitingConsent &&
        (isConsentAccepted(clean) || isConsentDeclined(clean))) ||
      (wordCount <= 5 &&
        !matches.some((m) =>
          [
            INTENTS.GREETING,
            INTENTS.SCHEME_DISCOVERY,
            INTENTS.ELIGIBILITY_QUERY,
            INTENTS.DOCUMENT_REQUIREMENTS,
            INTENTS.APPLICATION_PROCESS,
            INTENTS.BENEFITS_QUERY,
          ].includes(m)
        )))
  ) {
    return {
      primaryIntent: INTENTS.FOLLOW_UP_ANSWER,
      secondaryIntents: matches.filter((m) => m !== INTENTS.FOLLOW_UP_ANSWER),
      isFollowUp: true,
      isContextualReference,
    };
  }

  // Handle explicit profile corrections when user refers back to earlier data
  if (
    hasCorrectionIntent(clean) &&
    matches.includes(INTENTS.CITIZEN_PROFILE)
  ) {
    return {
      primaryIntent: INTENTS.CITIZEN_PROFILE,
      secondaryIntents: matches.filter((m) => m !== INTENTS.CITIZEN_PROFILE),
      isFollowUp: Boolean(context.pendingFollowUp),
      isContextualReference,
    };
  }

  if (matches.length > 0) {
    // Prioritize actionable user intent over pure profile mention when both appear
    const priorityOrder = [
      INTENTS.DOCUMENT_REQUIREMENTS,
      INTENTS.ELIGIBILITY_QUERY,
      INTENTS.APPLICATION_PROCESS,
      INTENTS.BENEFITS_QUERY,
      INTENTS.SCHEME_DISCOVERY,
      INTENTS.CLARIFICATION,
      INTENTS.GENERAL_GOVERNMENT_INFORMATION,
      INTENTS.CITIZEN_PROFILE,
      INTENTS.GREETING,
    ];

    const sorted = [...new Set(matches)].sort(
      (a, b) => priorityOrder.indexOf(a) - priorityOrder.indexOf(b)
    );

    return {
      primaryIntent: sorted[0],
      secondaryIntents: sorted.slice(1),
      isFollowUp: false,
      isContextualReference,
    };
  }

  // Contextual follow-up phrases like "what about that?" preserve active intent
  if (isContextualReference && context.currentIntent) {
    return {
      primaryIntent: context.currentIntent,
      secondaryIntents: [],
      isFollowUp: false,
      isContextualReference: true,
    };
  }

  return {
    primaryIntent: INTENTS.UNKNOWN,
    secondaryIntents: [],
    isFollowUp: false,
    isContextualReference,
  };
}
