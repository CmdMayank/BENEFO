/**
 * Supported user input origins normalized into the shared conversation engine.
 */
export const INPUT_SOURCES = Object.freeze({
  TEXT: 'text',
  VOICE: 'voice',
  WISPR: 'wispr',
  WISPR_FLOW: 'wispr_flow',
  NATIVE_MIC: 'native_mic',
  NATIVE_MICROPHONE: 'native_microphone',
  BHASHINI_ASR: 'bhashini_asr',
  SUGGESTED_PROMPT: 'suggested_prompt',
});

/**
 * Supported message roles in a conversation thread.
 */
export const MESSAGE_ROLES = Object.freeze({
  USER: 'user',
  ASSISTANT: 'assistant',
});

/**
 * Supported delivery/processing statuses for conversation messages.
 */
export const MESSAGE_STATUSES = Object.freeze({
  SENDING: 'sending',
  SENT: 'sent',
  FAILED: 'failed',
});

/**
 * Standard response statuses returned by any conversation service adapter.
 */
export const CONVERSATION_STATUS = Object.freeze({
  PREVIEW_ONLY: 'preview_only',
  MOCK_DEMO: 'mock_demo',
  SUCCESS: 'success',
  UNAVAILABLE: 'unavailable',
  ERROR: 'error',
});

/**
 * Formats an ISO-8601 timestamp into a short readable local time string.
 *
 * @param {string|Date} [value]
 * @returns {string}
 */
export function formatMessageTime(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Creates a canonical message object matching the Scheme Sahayak Phase 2+ schema:
 * { id, role, content, timestamp, status } plus optional UI/integration metadata.
 *
 * @param {Object} params
 * @param {string} params.role 'user' or 'assistant'
 * @param {string} params.content Message text
 * @param {string} [params.status=MESSAGE_STATUSES.SENT]
 * @param {string} [params.inputType]
 * @param {string} [params.language='en']
 * @param {Object} [params.metadata={}]
 * @returns {Object}
 */
export function createMessage({
  id,
  role = MESSAGE_ROLES.ASSISTANT,
  content,
  status = MESSAGE_STATUSES.SENT,
  inputType = INPUT_SOURCES.TEXT,
  language = 'en',
  isDemo = false,
  verifiedSource = null,
  schemes = [],
  structuredData = null,
  context = null,
  metadata = {},
}) {
  const now = new Date();
  const timestamp = now.toISOString();
  const resolvedId =
    id ?? `${role}-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id: resolvedId,
    role,
    sender: role,
    content,
    text: content,
    timestamp,
    displayTime: formatMessageTime(now),
    status,
    inputType,
    inputSource: inputType,
    language,
    isDemo,
    verifiedSource,
    schemes,
    structuredData,
    context,
    metadata,
  };
}

/**
 * Normalizes any user input (typed text, suggested prompt, Wispr Flow dictation,
 * or native microphone transcript) into a single canonical message format.
 *
 * @param {Object} params
 * @param {string} params.text Raw user input text.
 * @param {string} [params.inputSource=INPUT_SOURCES.TEXT] Origin of the input.
 * @param {string} [params.inputType] Alias for `inputSource`.
 * @param {string} [params.language='en'] Active language code.
 * @param {string|null} [params.userId=null] Host-supplied citizen identifier.
 * @param {string|null} [params.sessionId=null] Host-supplied session identifier.
 * @param {string} [params.status=MESSAGE_STATUSES.SENDING] Initial status.
 * @param {Object} [params.metadata={}] Optional non-sensitive channel metadata.
 * @returns {Object|null} Normalized message object, or null when text is empty/whitespace.
 */
export function normalizeUserInput({
  text,
  inputSource,
  inputType,
  language = 'en',
  userId = null,
  sessionId = null,
  status = MESSAGE_STATUSES.SENDING,
  metadata = {},
}) {
  const trimmedText = typeof text === 'string' ? text.trim() : '';
  if (!trimmedText) {
    return null;
  }

  const rawOrigin = inputType ?? inputSource ?? INPUT_SOURCES.TEXT;
  const validSource = Object.values(INPUT_SOURCES).includes(rawOrigin)
    ? rawOrigin
    : INPUT_SOURCES.TEXT;

  return createMessage({
    role: MESSAGE_ROLES.USER,
    content: trimmedText,
    status,
    inputType: validSource,
    language,
    context: {
      userId: userId ?? null,
      sessionId: sessionId ?? null,
    },
    metadata: metadata && typeof metadata === 'object' ? { ...metadata } : {},
  });
}

/**
 * Builds the standard API request payload shared by mock and future backend services.
 * Aligns with the future `POST /api/assistant/message` contract.
 *
 * @param {Object} params
 * @param {Object} params.normalizedInput Output of `normalizeUserInput`.
 * @param {Array<Object>} [params.history=[]] Prior conversation messages.
 * @param {Object} [params.config={}] Host configuration (sessionId, userId, initialLanguage).
 * @returns {Object} Canonical API request envelope.
 */
export function createConversationRequest({
  normalizedInput,
  history = [],
  config = {},
}) {
  const sessionId =
    config.sessionId ?? normalizedInput?.context?.sessionId ?? null;
  const userId = config.userId ?? normalizedInput?.context?.userId ?? null;
  const language =
    normalizedInput?.language ?? config.initialLanguage ?? 'en';
  const inputType = normalizedInput?.inputType ?? INPUT_SOURCES.TEXT;

  return {
    session_id: sessionId,
    sessionId,
    user_id: userId,
    userId,
    message: normalizedInput.content,
    language,
    input_type: inputType,
    message_id: normalizedInput.id,
    timestamp: normalizedInput.timestamp,
    metadata: normalizedInput.metadata ?? {},
    history: history.map((item) => ({
      id: item.id,
      role: item.role ?? (item.sender === 'user' ? 'user' : 'assistant'),
      content: item.content ?? item.text ?? '',
      input_type: item.inputType ?? item.inputSource ?? null,
      timestamp: item.timestamp ?? null,
    })),
  };
}

/**
 * Normalizes any conversation service response into a consistent envelope.
 * Never fabricates government scheme facts if no verified assistant reply exists.
 *
 * @param {Object} [rawResponse={}] Raw response from a mock or backend service.
 * @returns {Object} Canonical conversation response envelope.
 */
export function normalizeConversationResponse(rawResponse = {}) {
  const status = Object.values(CONVERSATION_STATUS).includes(rawResponse.status)
    ? rawResponse.status
    : CONVERSATION_STATUS.MOCK_DEMO;

  const reply = rawResponse.replyMessage ?? null;
  const replyContent = reply?.content ?? reply?.text ?? '';

  return {
    status,
    sessionId: rawResponse.sessionId ?? rawResponse.session_id ?? null,
    replyMessage: reply
      ? createMessage({
          id: reply.id,
          role: MESSAGE_ROLES.ASSISTANT,
          content: replyContent,
          status: reply.status ?? MESSAGE_STATUSES.SENT,
          inputType: reply.inputType ?? INPUT_SOURCES.TEXT,
          language: reply.language ?? 'en',
          isDemo: Boolean(reply.isDemo),
          verifiedSource: reply.verifiedSource ?? null,
          schemes: Array.isArray(reply.schemes) ? reply.schemes : [],
          structuredData: reply.structuredData ?? null,
        })
      : null,
    notice: typeof rawResponse.notice === 'string' ? rawResponse.notice : '',
    error: rawResponse.error ?? null,
  };
}
