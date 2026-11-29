import { AI_PROVIDERS } from '../config/aiConfig.js';
import { createGeminiAdapter } from './geminiAdapter.js';
import { normalizeAiResponse } from '../utils/responseNormalizer.js';

/**
 * Provider-independent AI provider selector.
 * Supports `mock` (default local intelligent mode), `gemini` (via FastAPI proxy),
 * or a host-injected `custom` provider implementing `generateResponse(payload, ctx)`.
 */
export function createAiProvider({
  provider = AI_PROVIDERS.MOCK,
  apiBaseUrl,
  endpointPath,
  getAccessToken,
  transport = null,
  enableBackendAi = false,
  timeoutMs,
  mockResponder = null,
  customProvider = null,
} = {}) {
  if (
    customProvider &&
    typeof customProvider.generateResponse === 'function'
  ) {
    return {
      provider: customProvider.provider ?? AI_PROVIDERS.CUSTOM,
      isConfigured: customProvider.isConfigured !== false,
      async generateResponse(payload, context) {
        const raw = await customProvider.generateResponse(payload, context);
        return normalizeAiResponse(raw, {
          provider: customProvider.provider ?? AI_PROVIDERS.CUSTOM,
          language: payload.language,
          intent: payload.intent,
        });
      },
    };
  }

  if (provider === AI_PROVIDERS.GEMINI) {
    return createGeminiAdapter({
      apiBaseUrl,
      endpointPath,
      getAccessToken,
      transport,
      enableBackendAi,
      timeoutMs,
    });
  }

  return {
    provider: AI_PROVIDERS.MOCK,
    isConfigured: true,
    async generateResponse(payload, context) {
      const raw =
        typeof mockResponder === 'function'
          ? await mockResponder(payload, context)
          : {
              message: 'Mock AI responder ready.',
              intent: payload.intent,
              language: payload.language,
              provider: AI_PROVIDERS.MOCK,
            };
      return normalizeAiResponse(raw, {
        provider: AI_PROVIDERS.MOCK,
        language: payload.language,
        intent: payload.intent,
      });
    },
  };
}
