import {
  AI_PROVIDERS,
  CONVERSATION_STATES,
  INTENTS,
} from '../config/aiConfig.js';
import { normalizeLanguageCode } from './conversationUtils.js';

const ALLOWED_PROFILE_PATHS = new Set([
  'personalInformation.age',
  'personalInformation.gender',
  'personalInformation.state',
  'personalInformation.district',
  'occupation.type',
  'occupation.category',
  'economicInformation.annualIncome',
  'economicInformation.incomeCategory',
  'socialInformation.category',
  'socialInformation.disabilityStatus',
  'interests',
]);

/**
 * Filters AI-returned profile updates to safe, non-credential schema keys
 * and discards null/undefined or malformed values so untrusted AI outputs
 * cannot corrupt citizen state.
 *
 * @param {Object} [rawUpdates={}]
 * @returns {Object}
 */
export function sanitizeAiProfileUpdates(rawUpdates) {
  if (!rawUpdates || typeof rawUpdates !== 'object' || Array.isArray(rawUpdates)) {
    return {};
  }

  const sanitized = {};

  for (const [key, value] of Object.entries(rawUpdates)) {
    if (key === 'interests' && Array.isArray(value)) {
      const cleanInterests = value
        .filter((item) => typeof item === 'string' && item.trim())
        .map((item) => item.trim().slice(0, 60));
      if (cleanInterests.length > 0) {
        sanitized.interests = cleanInterests;
      }
      continue;
    }

    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const nested = {};
      for (const [subKey, subVal] of Object.entries(value)) {
        const path = `${key}.${subKey}`;
        if (!ALLOWED_PROFILE_PATHS.has(path)) {
          continue;
        }
        if (
          typeof subVal === 'string' ||
          typeof subVal === 'number' ||
          typeof subVal === 'boolean'
        ) {
          nested[subKey] =
            typeof subVal === 'string' ? subVal.trim().slice(0, 100) : subVal;
        }
      }
      if (Object.keys(nested).length > 0) {
        sanitized[key] = nested;
      }
    }
  }

  return sanitized;
}

/**
 * Normalizes any AI provider response (JSON string or object) into the canonical
 * Phase 5 response envelope. Safely handles malformed JSON and invalid fields.
 *
 * @param {string|Object} rawResponse
 * @param {Object} [fallback={}]
 * @returns {Object}
 */
export function normalizeAiResponse(rawResponse, fallback = {}) {
  let parsed = rawResponse;

  if (typeof rawResponse === 'string') {
    try {
      parsed = JSON.parse(rawResponse);
    } catch {
      return {
        ok: false,
        message: '',
        intent: fallback.intent ?? INTENTS.UNKNOWN,
        language: normalizeLanguageCode(fallback.language),
        profileUpdates: {},
        followUpQuestion: null,
        conversationState: CONVERSATION_STATES.ACTIVE,
        provider: fallback.provider ?? AI_PROVIDERS.GEMINI,
        requestId: null,
        error: {
          code: 'MALFORMED_AI_RESPONSE',
          message: 'Assistant received an invalid response format. Please try again.',
          retryable: true,
        },
      };
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      message: '',
      intent: fallback.intent ?? INTENTS.UNKNOWN,
      language: normalizeLanguageCode(fallback.language),
      profileUpdates: {},
      followUpQuestion: null,
      conversationState: CONVERSATION_STATES.ACTIVE,
      provider: fallback.provider ?? AI_PROVIDERS.GEMINI,
      requestId: null,
      error: {
        code: 'INVALID_AI_RESPONSE',
        message: 'Assistant received an empty or invalid response. Please try again.',
        retryable: true,
      },
    };
  }

  if (parsed.error) {
    return {
      ok: false,
      message: '',
      intent: fallback.intent ?? INTENTS.UNKNOWN,
      language: normalizeLanguageCode(parsed.language ?? fallback.language),
      profileUpdates: {},
      followUpQuestion: null,
      conversationState: CONVERSATION_STATES.ACTIVE,
      provider: parsed.provider ?? fallback.provider ?? AI_PROVIDERS.GEMINI,
      requestId: parsed.requestId ?? null,
      error: {
        code:
          typeof parsed.error.code === 'string'
            ? parsed.error.code
            : 'AI_PROVIDER_ERROR',
        message:
          typeof parsed.error.message === 'string' && parsed.error.message.trim()
            ? parsed.error.message
            : 'Unable to reach the AI assistant right now. Please try again.',
        retryable:
          typeof parsed.error.retryable === 'boolean'
            ? parsed.error.retryable
            : true,
      },
    };
  }

  const messageText =
    typeof parsed.message === 'string' ? parsed.message.trim() : '';

  if (!messageText) {
    return {
      ok: false,
      message: '',
      intent: fallback.intent ?? INTENTS.UNKNOWN,
      language: normalizeLanguageCode(parsed.language ?? fallback.language),
      profileUpdates: {},
      followUpQuestion: null,
      conversationState: CONVERSATION_STATES.ACTIVE,
      provider: parsed.provider ?? fallback.provider ?? AI_PROVIDERS.GEMINI,
      requestId: parsed.requestId ?? null,
      error: {
        code: 'EMPTY_AI_RESPONSE',
        message: 'Assistant returned an empty response. Please try again.',
        retryable: true,
      },
    };
  }

  const resolvedIntent = Object.values(INTENTS).includes(parsed.intent)
    ? parsed.intent
    : fallback.intent ?? INTENTS.UNKNOWN;

  const resolvedState = Object.values(CONVERSATION_STATES).includes(
    parsed.conversationState
  )
    ? parsed.conversationState
    : CONVERSATION_STATES.ACTIVE;

  const followUpQuestion =
    parsed.followUpQuestion &&
    typeof parsed.followUpQuestion === 'object' &&
    typeof parsed.followUpQuestion.field === 'string'
      ? {
          field: parsed.followUpQuestion.field,
          question:
            typeof parsed.followUpQuestion.question === 'string'
              ? parsed.followUpQuestion.question
              : '',
          optional: parsed.followUpQuestion.optional !== false,
        }
      : null;

  return {
    ok: true,
    message: messageText,
    intent: resolvedIntent,
    language: normalizeLanguageCode(parsed.language ?? fallback.language),
    profileUpdates: sanitizeAiProfileUpdates(parsed.profileUpdates),
    followUpQuestion,
    conversationState: resolvedState,
    provider: parsed.provider ?? fallback.provider ?? AI_PROVIDERS.MOCK,
    requestId: parsed.requestId ?? null,
    notice: typeof parsed.notice === 'string' ? parsed.notice : '',
    error: null,
  };
}
