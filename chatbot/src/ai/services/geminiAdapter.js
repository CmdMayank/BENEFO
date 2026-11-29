import {
  AI_PROVIDERS,
  DEFAULT_AI_ENDPOINT_PATH,
  DEFAULT_AI_TIMEOUT_MS,
} from '../config/aiConfig.js';
import { normalizeAiResponse } from '../utils/responseNormalizer.js';

/**
 * Gemini AI backend adapter.
 *
 * SECURITY:
 * - Never embeds `GEMINI_API_KEY`, `VITE_` AI keys, or direct browser calls to Google Gemini.
 * - Communicates only with our secure FastAPI backend endpoint (`POST /api/ai/chat`).
 * - Remains safely `unconfigured` when the backend endpoint is unavailable.
 */
export function createGeminiAdapter({
  apiBaseUrl,
  endpointPath = DEFAULT_AI_ENDPOINT_PATH,
  getAccessToken,
  transport = null,
  enableBackendAi = false,
  timeoutMs = DEFAULT_AI_TIMEOUT_MS,
} = {}) {
  const hasCustomTransport = typeof transport === 'function';
  const hasBackendEndpoint = Boolean(enableBackendAi && apiBaseUrl);

  if (!hasCustomTransport && !hasBackendEndpoint) {
    return {
      provider: AI_PROVIDERS.GEMINI,
      isConfigured: false,
      async generateResponse(_payload, context = {}) {
        return normalizeAiResponse(
          {
            provider: AI_PROVIDERS.GEMINI,
            language: context.language,
            intent: context.intent,
            error: {
              code: 'GEMINI_BACKEND_UNCONFIGURED',
              message:
                'Gemini AI backend proxy is not connected yet. Switch to mock mode or connect the FastAPI /api/ai/chat endpoint.',
              retryable: false,
            },
          },
          context
        );
      },
    };
  }

  return {
    provider: AI_PROVIDERS.GEMINI,
    isConfigured: true,

    async generateResponse(payload, context = {}) {
      const tokenProvider = context.getAccessToken ?? getAccessToken;
      const token =
        typeof tokenProvider === 'function' ? await tokenProvider() : null;
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      if (hasCustomTransport) {
        try {
          const raw = await transport(payload, {
            apiBaseUrl,
            endpointPath,
            headers,
            signal: context.signal,
          });
          return normalizeAiResponse(raw, {
            provider: AI_PROVIDERS.GEMINI,
            language: payload.language,
            intent: payload.intent,
          });
        } catch (err) {
          return normalizeAiResponse(
            {
              provider: AI_PROVIDERS.GEMINI,
              error: {
                code:
                  err && err.name === 'AbortError'
                    ? 'AI_REQUEST_CANCELLED'
                    : 'AI_PROVIDER_ERROR',
                message:
                  err instanceof Error && err.message
                    ? err.message
                    : 'Unable to reach Gemini backend service.',
                retryable: true,
              },
            },
            {
              provider: AI_PROVIDERS.GEMINI,
              language: payload.language,
              intent: payload.intent,
            }
          );
        }
      }

      const controller = new AbortController();
      let timedOut = false;
      const timeoutHandle =
        timeoutMs > 0
          ? setTimeout(() => {
              timedOut = true;
              controller.abort();
            }, timeoutMs)
          : null;

      const externalSignal = context.signal;
      const handleExternalAbort = () => controller.abort();
      if (externalSignal) {
        if (externalSignal.aborted) {
          controller.abort();
        } else {
          externalSignal.addEventListener('abort', handleExternalAbort, {
            once: true,
          });
        }
      }

      const base = String(apiBaseUrl).replace(/\/+$/, '');
      const normalizedPath = endpointPath.startsWith('/')
        ? endpointPath
        : `/${endpointPath}`;

      try {
        const response = await fetch(`${base}${normalizedPath}`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        const rawText = await response.text();
        let parsedBody;
        try {
          parsedBody = rawText ? JSON.parse(rawText) : {};
        } catch {
          return normalizeAiResponse(rawText, {
            provider: AI_PROVIDERS.GEMINI,
            language: payload.language,
            intent: payload.intent,
          });
        }

        if (!response.ok) {
          const backendErr = parsedBody?.error;
          return normalizeAiResponse(
            {
              provider: AI_PROVIDERS.GEMINI,
              error: {
                code: backendErr?.code ?? `HTTP_${response.status}`,
                message:
                  backendErr?.message ??
                  'AI assistant service is currently unavailable. Please try again.',
                retryable:
                  typeof backendErr?.retryable === 'boolean'
                    ? backendErr.retryable
                    : response.status >= 500 || response.status === 429,
              },
            },
            {
              provider: AI_PROVIDERS.GEMINI,
              language: payload.language,
              intent: payload.intent,
            }
          );
        }

        return normalizeAiResponse(
          {
            provider: AI_PROVIDERS.GEMINI,
            ...parsedBody,
          },
          {
            provider: AI_PROVIDERS.GEMINI,
            language: payload.language,
            intent: payload.intent,
          }
        );
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return normalizeAiResponse(
            {
              provider: AI_PROVIDERS.GEMINI,
              error: timedOut
                ? {
                    code: 'AI_REQUEST_TIMEOUT',
                    message:
                      'AI response timed out. Please try again in a moment.',
                    retryable: true,
                  }
                : {
                    code: 'AI_REQUEST_CANCELLED',
                    message: 'AI request was cancelled.',
                    retryable: true,
                  },
            },
            {
              provider: AI_PROVIDERS.GEMINI,
              language: payload.language,
              intent: payload.intent,
            }
          );
        }

        return normalizeAiResponse(
          {
            provider: AI_PROVIDERS.GEMINI,
            error: {
              code: 'NETWORK_ERROR',
              message:
                'Network error while connecting to the AI backend. Please check your connection and retry.',
              retryable: true,
            },
          },
          {
            provider: AI_PROVIDERS.GEMINI,
            language: payload.language,
            intent: payload.intent,
          }
        );
      } finally {
        if (timeoutHandle) {
          clearTimeout(timeoutHandle);
        }
        if (externalSignal) {
          externalSignal.removeEventListener('abort', handleExternalAbort);
        }
      }
    },
  };
}
