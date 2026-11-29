/**
 * Phase 5 AI Conversation Engine configuration.
 * Keep provider selection and limits centralized without embedding any API secrets.
 */

export const AI_PROVIDERS = Object.freeze({
  MOCK: 'mock',
  GEMINI: 'gemini',
  CUSTOM: 'custom',
});

export const DEFAULT_AI_ENDPOINT_PATH = '/api/ai/chat';
export const DEFAULT_AI_TIMEOUT_MS = 25000;
export const DEFAULT_CONVERSATION_HISTORY_LIMIT = 12;

export const SUPPORTED_CONVERSATION_LANGUAGES = Object.freeze({
  EN: 'en',
  HI: 'hi',
  HINGLISH: 'hinglish',
});

export const INTENTS = Object.freeze({
  GREETING: 'GREETING',
  SCHEME_DISCOVERY: 'SCHEME_DISCOVERY',
  ELIGIBILITY_QUERY: 'ELIGIBILITY_QUERY',
  BENEFITS_QUERY: 'BENEFITS_QUERY',
  DOCUMENT_REQUIREMENTS: 'DOCUMENT_REQUIREMENTS',
  APPLICATION_PROCESS: 'APPLICATION_PROCESS',
  CITIZEN_PROFILE: 'CITIZEN_PROFILE',
  GENERAL_GOVERNMENT_INFORMATION: 'GENERAL_GOVERNMENT_INFORMATION',
  CLARIFICATION: 'CLARIFICATION',
  FOLLOW_UP_ANSWER: 'FOLLOW_UP_ANSWER',
  UNKNOWN: 'UNKNOWN',
});

export const CONVERSATION_STATES = Object.freeze({
  ACTIVE: 'ACTIVE',
  AWAITING_CONSENT: 'AWAITING_CONSENT',
  COLLECTING_PROFILE: 'COLLECTING_PROFILE',
  CLARIFYING: 'CLARIFYING',
  READY_FOR_NEXT_PHASE: 'READY_FOR_NEXT_PHASE',
});

/**
 * Safe profile fields eligible for gradual, consented follow-up collection.
 */
export const FOLLOW_UP_FIELD_ORDER = Object.freeze([
  'occupation',
  'state',
  'age',
  'annualIncome',
]);

export const AI_DEMO_NOTICE =
  'Demo AI mode: Intent detection, profile extraction, and follow-up flow run locally. Real Gemini responses and verified scheme data connect via the FastAPI backend.';
