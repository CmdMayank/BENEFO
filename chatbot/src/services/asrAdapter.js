/**
 * Provider-independent Automatic Speech Recognition (ASR) adapter contract.
 * Allows BHASHINI or any future speech-to-text provider to plug into
 * the Scheme Sahayak widget without coupling UI components to a backend API.
 */

export const ASR_STATUS = Object.freeze({
  UNCONFIGURED: 'unconfigured',
  SUCCESS: 'success',
  UNSUPPORTED: 'unsupported',
  ERROR: 'error',
});

function normalizeErrorObject(rawError) {
  if (!rawError || typeof rawError !== 'object') {
    return null;
  }

  return {
    code: typeof rawError.code === 'string' ? rawError.code : 'ASR_ERROR',
    message:
      typeof rawError.message === 'string' && rawError.message.trim()
        ? rawError.message
        : 'Speech could not be transcribed.',
    retryable: Boolean(rawError.retryable),
  };
}

/**
 * Normalizes any ASR provider result into one canonical response envelope:
 * `{ status, transcript, language, provider, requestId, notice, error }`.
 * Never fabricates a transcript when `transcript` is missing or whitespace-only.
 *
 * @param {Object} [rawResponse={}]
 * @returns {Object}
 */
export function normalizeAsrResponse(rawResponse = {}) {
  const status = Object.values(ASR_STATUS).includes(rawResponse.status)
    ? rawResponse.status
    : ASR_STATUS.ERROR;

  const transcript =
    typeof rawResponse.transcript === 'string' && rawResponse.transcript.trim()
      ? rawResponse.transcript.trim()
      : null;

  const language = rawResponse.language ?? rawResponse.detectedLanguage ?? null;

  return {
    status,
    transcript,
    language,
    detectedLanguage: language,
    provider: rawResponse.provider ?? 'unconfigured',
    requestId: rawResponse.requestId ?? rawResponse.request_id ?? null,
    confidence:
      typeof rawResponse.confidence === 'number' ? rawResponse.confidence : null,
    notice: typeof rawResponse.notice === 'string' ? rawResponse.notice : '',
    error: normalizeErrorObject(rawResponse.error),
  };
}

/**
 * Wraps an arbitrary ASR transcription function in a safe, validated contract.
 * When no `transcribeAudio` function is supplied, explicitly reports `unconfigured`
 * with `transcript: null` (never generates fake transcripts).
 *
 * @param {Object} [options]
 * @param {string} [options.provider='unconfigured']
 * @param {Function|null} [options.transcribeAudio=null]
 */
export function createAsrAdapter({
  provider = 'unconfigured',
  transcribeAudio = null,
} = {}) {
  const isConfigured = typeof transcribeAudio === 'function';

  return {
    provider,
    isConfigured,

    async transcribe(audioPayload, context = {}) {
      if (!audioPayload || !audioPayload.blob) {
        return normalizeAsrResponse({
          status: ASR_STATUS.ERROR,
          provider,
          transcript: null,
          error: {
            code: 'INVALID_AUDIO',
            message: 'No recorded audio was captured for transcription.',
            retryable: true,
          },
        });
      }

      if (!isConfigured) {
        return normalizeAsrResponse({
          status: ASR_STATUS.UNCONFIGURED,
          provider,
          transcript: null,
          notice:
            'Audio recorded locally. Real speech-to-text transcription is unconfigured until the backend ASR endpoint is available.',
          error: {
            code: 'ASR_UNCONFIGURED',
            message:
              'Transcription backend is not configured yet. You can play back your recording or type your message.',
            retryable: false,
          },
        });
      }

      try {
        const raw = await transcribeAudio(audioPayload, context);
        const normalized = normalizeAsrResponse({
          provider,
          ...raw,
        });

        if (normalized.status === ASR_STATUS.SUCCESS && !normalized.transcript) {
          return normalizeAsrResponse({
            status: ASR_STATUS.ERROR,
            provider: normalized.provider,
            language: normalized.language,
            requestId: normalized.requestId,
            transcript: null,
            error: {
              code: 'EMPTY_TRANSCRIPT',
              message:
                'No speech was recognized in the recording. Please try speaking again or type your message.',
              retryable: true,
            },
          });
        }

        return normalized;
      } catch (err) {
        return normalizeAsrResponse({
          status: ASR_STATUS.ERROR,
          provider,
          transcript: null,
          error: {
            code: 'ASR_REQUEST_FAILED',
            message:
              err instanceof Error && err.message
                ? err.message
                : 'Speech-to-text service could not process the recording.',
            retryable: true,
          },
        });
      }
    },
  };
}
