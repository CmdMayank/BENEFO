import { DEFAULT_ASR_TIMEOUT_MS } from '../voice/voiceInputConfig.js';
import { ASR_STATUS, createAsrAdapter, normalizeAsrResponse } from './asrAdapter.js';

/**
 * Proposed default backend transcription endpoint.
 * The backend securely integrates with BHASHINI without exposing API keys in browser code.
 */
export const DEFAULT_TRANSCRIPTION_PATH = '/api/voice/transcribe';
export const DEFAULT_BHASHINI_ASR_PATH = DEFAULT_TRANSCRIPTION_PATH;

export const SUPPORTED_BHASHINI_ASR_LANGUAGES = Object.freeze(['hi', 'en']);

/**
 * Resolves a widget language code into an explicitly supported BHASHINI ASR language code.
 * Maps Hinglish conversation mode to `'hi'` (Hindi-script/Indian English strategy) rather than
 * inventing an unsupported BHASHINI code. Returns `null` if unsupported.
 *
 * @param {string} [language='en']
 * @param {Array<string>} [supportedCodes=SUPPORTED_BHASHINI_ASR_LANGUAGES]
 * @returns {string|null}
 */
export function resolveBhashiniLanguageCode(
  language = 'en',
  supportedCodes = SUPPORTED_BHASHINI_ASR_LANGUAGES
) {
  const normalized = String(language || 'en').trim().toLowerCase();
  if (!normalized) {
    return 'en';
  }
  if (normalized === 'hinglish') {
    return supportedCodes.includes('hi') ? 'hi' : null;
  }
  const [base] = normalized.split('-');
  return supportedCodes.includes(base) ? base : null;
}

/**
 * Builds the multipart descriptor sent to the backend transcription endpoint.
 */
export function buildBhashiniAsrRequest(audioPayload, context = {}) {
  const language =
    resolveBhashiniLanguageCode(context.language, context.supportedLanguages) ??
    String(context.language || 'en').trim().toLowerCase();

  return {
    provider: 'bhashini',
    language,
    mimeType: audioPayload?.mimeType ?? audioPayload?.blob?.type ?? 'audio/webm',
    durationMs: audioPayload?.durationMs ?? 0,
    sizeBytes: audioPayload?.blob?.size ?? 0,
    sessionId: context.sessionId ?? null,
    blob: audioPayload?.blob ?? null,
  };
}

/**
 * Provider-independent BHASHINI ASR adapter.
 * Remains safely `unconfigured` when no backend endpoint/transport is supplied.
 */
export function createBhashiniAsrAdapter({
  apiBaseUrl,
  endpointPath = DEFAULT_TRANSCRIPTION_PATH,
  supportedLanguages = SUPPORTED_BHASHINI_ASR_LANGUAGES,
  getAccessToken,
  transport = null,
  enableBackendFetch = false,
  timeoutMs = DEFAULT_ASR_TIMEOUT_MS,
} = {}) {
  const hasCustomTransport = typeof transport === 'function';
  const hasBackendEndpoint = Boolean(enableBackendFetch && apiBaseUrl);

  if (!hasCustomTransport && !hasBackendEndpoint) {
    return createAsrAdapter({
      provider: 'bhashini',
      transcribeAudio: null,
    });
  }

  return createAsrAdapter({
    provider: 'bhashini',
    async transcribeAudio(audioPayload, context = {}) {
      const resolvedLanguage = resolveBhashiniLanguageCode(
        context.language ?? 'en',
        supportedLanguages
      );

      if (!resolvedLanguage) {
        return {
          status: ASR_STATUS.UNSUPPORTED,
          provider: 'bhashini',
          transcript: null,
          error: {
            code: 'UNSUPPORTED_LANGUAGE',
            message:
              'Selected speech recognition language is not supported by the current BHASHINI ASR configuration.',
            retryable: false,
          },
        };
      }

      const asrRequest = buildBhashiniAsrRequest(audioPayload, {
        ...context,
        language: resolvedLanguage,
        supportedLanguages,
      });

      const tokenProvider = context.getAccessToken ?? getAccessToken;
      const token =
        typeof tokenProvider === 'function' ? await tokenProvider() : null;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      if (hasCustomTransport) {
        const raw = await transport(asrRequest, {
          apiBaseUrl,
          endpointPath,
          headers,
          signal: context.signal,
        });
        return normalizeAsrResponse({
          provider: 'bhashini',
          ...raw,
        });
      }

      const formData = new FormData();
      formData.append('audio', asrRequest.blob, 'recording.webm');
      formData.append('language', asrRequest.language);
      if (asrRequest.sessionId) {
        formData.append('sessionId', asrRequest.sessionId);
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
          body: formData,
          signal: controller.signal,
        });

        let payload = {};
        try {
          payload = await response.json();
        } catch {
          payload = {};
        }

        if (!response.ok) {
          const backendError = payload?.error;
          return {
            status: ASR_STATUS.ERROR,
            provider: 'bhashini',
            transcript: null,
            error: {
              code: backendError?.code ?? `HTTP_${response.status}`,
              message:
                backendError?.message ??
                'Speech transcription service is currently unavailable. Please try again or type your message.',
              retryable:
                typeof backendError?.retryable === 'boolean'
                  ? backendError.retryable
                  : response.status >= 500 || response.status === 429,
            },
          };
        }

        const transcriptText =
          typeof payload.transcript === 'string' ? payload.transcript.trim() : '';

        if (!transcriptText) {
          return {
            status: ASR_STATUS.ERROR,
            provider: payload.provider ?? 'bhashini',
            language: payload.language ?? asrRequest.language,
            requestId: payload.requestId ?? null,
            transcript: null,
            error: {
              code: 'EMPTY_TRANSCRIPT',
              message:
                'No speech was detected in the recording. Please try speaking again or type your message.',
              retryable: true,
            },
          };
        }

        return {
          status: ASR_STATUS.SUCCESS,
          provider: payload.provider ?? 'bhashini',
          transcript: transcriptText,
          language: payload.language ?? asrRequest.language,
          requestId: payload.requestId ?? null,
          notice: payload.notice ?? '',
        };
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return {
            status: ASR_STATUS.ERROR,
            provider: 'bhashini',
            transcript: null,
            error: timedOut
              ? {
                  code: 'TRANSCRIPTION_TIMEOUT',
                  message:
                    'Transcription timed out. Please try again or type your message.',
                  retryable: true,
                }
              : {
                  code: 'TRANSCRIPTION_CANCELLED',
                  message: 'Transcription was cancelled.',
                  retryable: true,
                },
          };
        }

        return {
          status: ASR_STATUS.ERROR,
          provider: 'bhashini',
          transcript: null,
          error: {
            code: 'NETWORK_ERROR',
            message:
              'Network error while connecting to the transcription service. Check your connection or type your message.',
            retryable: true,
          },
        };
      } finally {
        if (timeoutHandle) {
          clearTimeout(timeoutHandle);
        }
        if (externalSignal) {
          externalSignal.removeEventListener('abort', handleExternalAbort);
        }
      }
    },
  });
}
