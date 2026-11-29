import {
  CONVERSATION_STATUS,
  MESSAGE_ROLES,
  MESSAGE_STATUSES,
  createMessage,
  normalizeConversationResponse,
} from './messageContracts.js';
import { AI_PROVIDERS } from '../ai/config/aiConfig.js';
import { createConversationEngine } from '../ai/services/conversationEngine.js';
import { createMockChatService } from './mockChatService.js';

const simulatedEngineErrors = new Set();

/**
 * Creates the Phase 2 standalone mock service (preserved for backward compatibility).
 */
export function createPreviewConversationService(options = {}) {
  return createMockChatService(options);
}

/**
 * Creates the conversation service used by `useChat`.
 * Routes messages through the Phase 5 + Phase 7 Conversation Engine
 * unless a custom `transport` override is provided.
 */
export function createConversationService({
  apiBaseUrl,
  aiProvider = AI_PROVIDERS.MOCK,
  aiEndpoint,
  enableBackendAi = false,
  aiTimeoutMs,
  historyLimit,
  dataProvider,
  useMockData,
  initialLanguage = 'en',
  sessionId = null,
  getAccessToken,
  transport,
  delayMs,
  customAiProvider = null,
  services = null,
} = {}) {
  if (typeof transport === 'function') {
    return {
      async sendMessage(request, runtimeContext = {}) {
        const tokenProvider = runtimeContext.getAccessToken ?? getAccessToken;
        const token =
          typeof tokenProvider === 'function' ? await tokenProvider() : null;

        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        const rawResponse = await transport(request, {
          apiBaseUrl,
          headers,
          authContext: runtimeContext.authContext ?? null,
        });

        return normalizeConversationResponse(rawResponse);
      },
    };
  }

  const engine = createConversationEngine({
    provider: aiProvider,
    dataProvider,
    useMockData,
    apiBaseUrl,
    endpointPath: aiEndpoint,
    getAccessToken,
    enableBackendAi,
    timeoutMs: aiTimeoutMs,
    historyLimit,
    initialLanguage,
    conversationId: sessionId,
    customProvider: customAiProvider,
    services,
    simulatedDelayMs: typeof delayMs === 'number' ? delayMs : 350,
  });

  return {
    provider: engine.provider,
    dataProvider: engine.dataProvider,
    isProviderConfigured: engine.isProviderConfigured,
    getContextSnapshot: engine.getContextSnapshot,
    resetConversation: engine.resetConversation,

    async sendMessage(request, runtimeContext = {}) {
      const messageText = String(request?.message ?? '').trim();
      const messageId = request?.message_id ?? null;

      // Deterministic QA hook to test failed-send & retry states.
      if (
        messageText.toLowerCase() === '/simulate-error' &&
        messageId &&
        !simulatedEngineErrors.has(messageId)
      ) {
        simulatedEngineErrors.add(messageId);
        throw new Error(
          'Unable to reach the assistant service. Please retry sending your message.'
        );
      }

      const aiResult = await engine.processMessage(request, runtimeContext);

      if (!aiResult.ok) {
        throw new Error(
          aiResult.error?.message ??
            'Assistant service could not generate a response.'
        );
      }

      const normalized = normalizeConversationResponse({
        status:
          aiResult.provider === AI_PROVIDERS.MOCK
            ? CONVERSATION_STATUS.MOCK_DEMO
            : CONVERSATION_STATUS.SUCCESS,
        sessionId: request?.session_id ?? request?.sessionId ?? null,
        replyMessage: createMessage({
          role: MESSAGE_ROLES.ASSISTANT,
          content: aiResult.message,
          status: MESSAGE_STATUSES.SENT,
          language: aiResult.language,
          isDemo: aiResult.provider === AI_PROVIDERS.MOCK,
          structuredData: aiResult.structuredData ?? null,
        }),
        notice: aiResult.notice,
      });

      return {
        ...normalized,
        aiMeta: {
          intent: aiResult.intent,
          language: aiResult.language,
          profileUpdates: aiResult.profileUpdates,
          followUpQuestion: aiResult.followUpQuestion,
          conversationState: aiResult.conversationState,
          provider: aiResult.provider,
          requestId: aiResult.requestId,
        },
        contextSnapshot: engine.getContextSnapshot(),
      };
    },
  };
}
