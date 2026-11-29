/**
 * Provider-independent BHASHINI Text-to-Speech (TTS) adapter.
 * Supports JSON responses (data URL, base64 payload, or HTTPS/Blob URL) as well as
 * binary audio stream responses, without exposing BHASHINI credentials on the frontend.
 */

export const DEFAULT_TTS_PATH = '/api/voice/synthesize';
export const DEFAULT_TTS_TIMEOUT_MS = 20000;
export const SUPPORTED_BHASHINI_TTS_LANGUAGES = Object.freeze(['hi', 'en']);

export const TTS_STATUS = Object.freeze({
  UNCONFIGURED: 'unconfigured',
  SUCCESS: 'success',
  UNSUPPORTED: 'unsupported',
  ERROR: 'error',
});

/**
 * Resolves a conversation/output language code into a supported BHASHINI TTS code.
 * Maps Hinglish conversation style to `'hi'` explicitly; returns `null` if unsupported.
 */
export function resolveTtsLanguageCode(
  language = 'hi',
  supportedCodes = SUPPORTED_BHASHINI_TTS_LANGUAGES
) {
  const normalized = String(language || 'hi').trim().toLowerCase();
  if (!normalized) {
    return supportedCodes.includes('hi') ? 'hi' : supportedCodes[0] ?? null;
  }
  if (normalized === 'hinglish') {
    return supportedCodes.includes('hi') ? 'hi' : null;
  }
  const [base] = normalized.split('-');
  return supportedCodes.includes(base) ? base : null;
}

function base64ToBlob(base64Data, mimeType = 'audio/mpeg') {
  try {
    const cleaned = base64Data.replace(/^data:[^;]+;base64,/, '');
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType });
  } catch {
    return null;
  }
}

function resolveAudioResource(rawPayload, fallbackMimeType = 'audio/mpeg') {
  if (!rawPayload) {
    return null;
  }

  if (typeof Blob !== 'undefined' && rawPayload instanceof Blob) {
    if (rawPayload.size === 0 || typeof URL?.createObjectURL !== 'function') {
      return null;
    }
    return {
      audioUrl: URL.createObjectURL(rawPayload),
      isObjectUrl: true,
      mimeType: rawPayload.type || fallbackMimeType,
    };
  }

  if (typeof rawPayload !== 'string' || !rawPayload.trim()) {
    return null;
  }

  const trimmed = rawPayload.trim();

  if (
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  ) {
    return {
      audioUrl: trimmed,
      isObjectUrl: false,
      mimeType: fallbackMimeType,
    };
  }

  if (trimmed.startsWith('data:audio/')) {
    return {
      audioUrl: trimmed,
      isObjectUrl: false,
      mimeType: trimmed.slice(5, trimmed.indexOf(';')) || fallbackMimeType,
    };
  }

  // Treat raw base64 audio payload cleanly via Blob + ObjectURL when supported
  if (/^[A-Za-z0-9+/=\s]+$/.test(trimmed) && typeof URL?.createObjectURL === 'function') {
    const blob = base64ToBlob(trimmed, fallbackMimeType);
    if (blob && blob.size > 0) {
      return {
        audioUrl: URL.createObjectURL(blob),
        isObjectUrl: true,
        mimeType: fallbackMimeType,
      };
    }
  }

  return null;
}

function normalizeTtsError(rawError) {
  if (!rawError || typeof rawError !== 'object') {
    return null;
  }
  return {
    code: typeof rawError.code === 'string' ? rawError.code : 'TTS_ERROR',
    message:
      typeof rawError.message === 'string' && rawError.message.trim()
        ? rawError.message
        : 'Unable to generate spoken audio right now.',
    retryable: Boolean(rawError.retryable),
  };
}

/**
 * Normalizes any TTS provider output into a canonical envelope.
 * Never fabricates audio when synthesis fails or is unconfigured.
 */
export function normalizeTtsResponse(rawResponse = {}, fallback = {}) {
  const status = Object.values(TTS_STATUS).includes(rawResponse.status)
    ? rawResponse.status
    : TTS_STATUS.ERROR;

  const audioUrl =
    typeof rawResponse.audioUrl === 'string' && rawResponse.audioUrl.trim()
      ? rawResponse.audioUrl
      : null;

  return {
    status,
    audioUrl,
    isObjectUrl: Boolean(rawResponse.isObjectUrl),
    mimeType: rawResponse.mimeType ?? fallback.mimeType ?? 'audio/mpeg',
    language: rawResponse.language ?? fallback.language ?? 'hi',
    provider: rawResponse.provider ?? fallback.provider ?? 'bhashini',
    requestId: rawResponse.requestId ?? rawResponse.request_id ?? null,
    notice: typeof rawResponse.notice === 'string' ? rawResponse.notice : '',
    error: normalizeTtsError(rawResponse.error),
  };
}

/**
 * Creates a BHASHINI TTS adapter communicating only with our backend proxy (`POST /api/voice/synthesize`)
 * or a custom injected transport. Stays cleanly `unconfigured` when backend is unavailable.
 */
export function createBhashiniTtsAdapter({
  apiBaseUrl,
  endpointPath = DEFAULT_TTS_PATH,
  supportedLanguages = SUPPORTED_BHASHINI_TTS_LANGUAGES,
  defaultMimeType = 'audio/mpeg',
  getAccessToken,
  transport = null,
  enableBackendTts = false,
  timeoutMs = DEFAULT_TTS_TIMEOUT_MS,
} = {}) {
  const hasCustomTransport = typeof transport === 'function';
  const hasBackendEndpoint = Boolean(enableBackendTts && apiBaseUrl);

  return {
    provider: 'bhashini',
    isConfigured: hasCustomTransport || hasBackendEndpoint,

    async synthesize({ text, language = 'hi', sessionId = null } = {}, context = {}) {
      const cleanText = typeof text === 'string' ? text.trim() : '';
      if (!cleanText) {
        return normalizeTtsResponse({
          status: TTS_STATUS.ERROR,
          language,
          error: {
            code: 'EMPTY_TTS_TEXT',
            message: 'No assistant text was provided for speech synthesis.',
            retryable: false,
          },
        });
      }

      const resolvedLanguage = resolveTtsLanguageCode(language, supportedLanguages);
      if (!resolvedLanguage) {
        return normalizeTtsResponse({
          status: TTS_STATUS.UNSUPPORTED,
          language,
          error: {
            code: 'UNSUPPORTED_TTS_LANGUAGE',
            message:
              'Selected spoken output language is not supported by the current TTS configuration.',
            retryable: false,
          },
        });
      }

      if (!hasCustomTransport && !hasBackendEndpoint) {
        return normalizeTtsResponse({
          status: TTS_STATUS.UNCONFIGURED,
          language: resolvedLanguage,
          notice:
            'Spoken audio generation is unconfigured until the backend TTS endpoint is available.',
          error: {
            code: 'TTS_UNCONFIGURED',
            message:
              'Text-to-speech backend is not configured yet. Text replies remain fully functional.',
            retryable: false,
          },
        });
      }

      const tokenProvider = context.getAccessToken ?? getAccessToken;
      const token =
        typeof tokenProvider === 'function' ? await tokenProvider() : null;
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const requestPayload = {
        text: cleanText,
        language: resolvedLanguage,
        sessionId,
      };

      if (hasCustomTransport) {
        try {
          const raw = await transport(requestPayload, {
            apiBaseUrl,
            endpointPath,
            headers,
            signal: context.signal,
          });

          if (raw?.error) {
            return normalizeTtsResponse(
              {
                status: TTS_STATUS.ERROR,
                language: resolvedLanguage,
                error: raw.error,
              },
              { language: resolvedLanguage }
            );
          }

          const resolved = resolveAudioResource(
            raw?.audioUrl ?? raw?.audio ?? raw?.blob,
            raw?.mimeType ?? defaultMimeType
          );

          if (!resolved) {
            return normalizeTtsResponse({
              status: TTS_STATUS.ERROR,
              language: resolvedLanguage,
              error: {
                code: 'INVALID_AUDIO_RESPONSE',
                message: 'Speech synthesis returned an invalid or empty audio response.',
                retryable: true,
              },
            });
          }

          return normalizeTtsResponse({
            status: TTS_STATUS.SUCCESS,
            audioUrl: resolved.audioUrl,
            isObjectUrl: resolved.isObjectUrl,
            mimeType: resolved.mimeType,
            language: raw?.language ?? resolvedLanguage,
            provider: raw?.provider ?? 'bhashini',
            requestId: raw?.requestId ?? null,
          });
        } catch (err) {
          return normalizeTtsResponse({
            status: TTS_STATUS.ERROR,
            language: resolvedLanguage,
            error: {
              code:
                err && err.name === 'AbortError'
                  ? 'TTS_CANCELLED'
                  : 'TTS_REQUEST_FAILED',
              message:
                err instanceof Error && err.message
                  ? err.message
                  : 'Unable to synthesize speech.',
              retryable: true,
            },
          });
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
          body: JSON.stringify(requestPayload),
          signal: controller.signal,
        });

        const contentType = response.headers?.get?.('content-type') || '';

        if (!response.ok) {
          let errPayload = {};
          try {
            errPayload = await response.json();
          } catch {
            errPayload = {};
          }
          const backendErr = errPayload?.error;
          return normalizeTtsResponse({
            status: TTS_STATUS.ERROR,
            language: resolvedLanguage,
            error: {
              code: backendErr?.code ?? `HTTP_${response.status}`,
              message:
                backendErr?.message ??
                'Speech synthesis service is currently unavailable.',
              retryable:
                typeof backendErr?.retryable === 'boolean'
                  ? backendErr.retryable
                  : response.status >= 500 || response.status === 429,
            },
          });
        }

        // Support binary audio stream responses directly
        if (
          contentType.startsWith('audio/') ||
          contentType.includes('octet-stream')
        ) {
          const blob = await response.blob();
          const resolved = resolveAudioResource(
            blob,
            contentType.split(';')[0] || defaultMimeType
          );

          if (!resolved) {
            return normalizeTtsResponse({
              status: TTS_STATUS.ERROR,
              language: resolvedLanguage,
              error: {
                code: 'INVALID_AUDIO_RESPONSE',
                message: 'Received an empty audio stream from speech synthesis.',
                retryable: true,
              },
            });
          }

          return normalizeTtsResponse({
            status: TTS_STATUS.SUCCESS,
            audioUrl: resolved.audioUrl,
            isObjectUrl: resolved.isObjectUrl,
            mimeType: resolved.mimeType,
            language: resolvedLanguage,
            provider: 'bhashini',
            requestId: response.headers?.get?.('x-request-id') ?? null,
          });
        }

        // Support JSON envelope responses
        let jsonPayload = {};
        try {
          jsonPayload = await response.json();
        } catch {
          return normalizeTtsResponse({
            status: TTS_STATUS.ERROR,
            language: resolvedLanguage,
            error: {
              code: 'INVALID_AUDIO_RESPONSE',
              message: 'Speech synthesis returned an unreadable response.',
              retryable: true,
            },
          });
        }

        if (jsonPayload?.error) {
          return normalizeTtsResponse({
            status: TTS_STATUS.ERROR,
            language: resolvedLanguage,
            error: jsonPayload.error,
          });
        }

        const resolved = resolveAudioResource(
          jsonPayload.audio ?? jsonPayload.audioUrl,
          jsonPayload.mimeType ?? defaultMimeType
        );

        if (!resolved) {
          return normalizeTtsResponse({
            status: TTS_STATUS.ERROR,
            language: resolvedLanguage,
            error: {
              code: 'INVALID_AUDIO_RESPONSE',
              message: 'Speech synthesis response did not include playable audio.',
              retryable: true,
            },
          });
        }

        return normalizeTtsResponse({
          status: TTS_STATUS.SUCCESS,
          audioUrl: resolved.audioUrl,
          isObjectUrl: resolved.isObjectUrl,
          mimeType: resolved.mimeType,
          language: jsonPayload.language ?? resolvedLanguage,
          provider: jsonPayload.provider ?? 'bhashini',
          requestId: jsonPayload.requestId ?? null,
        });
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return normalizeTtsResponse({
            status: TTS_STATUS.ERROR,
            language: resolvedLanguage,
            error: timedOut
              ? {
                  code: 'TTS_TIMEOUT',
                  message: 'Speech synthesis timed out. Please try again.',
                  retryable: true,
                }
              : {
                  code: 'TTS_CANCELLED',
                  message: 'Speech synthesis was cancelled.',
                  retryable: true,
                },
          });
        }

        return normalizeTtsResponse({
          status: TTS_STATUS.ERROR,
          language: resolvedLanguage,
          error: {
            code: 'NETWORK_ERROR',
            message:
              'Network error while connecting to the speech synthesis service.',
            retryable: true,
          },
        });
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
