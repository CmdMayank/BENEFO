import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  DEFAULT_MAX_RECORDING_DURATION_MS,
  DEFAULT_ASR_TIMEOUT_MS,
  DEFAULT_SUPPORTED_ASR_LANGUAGES,
} from '../voice/voiceInputConfig.js';
import {
  checkMediaRecorderSupport,
  selectSupportedAudioMimeType,
  mapRecorderError,
} from '../services/audioRecorderService.js';
import { ASR_STATUS } from '../services/asrAdapter.js';
import { createBhashiniAsrAdapter } from '../services/bhashiniAdapter.js';

export const RECORDER_STATES = Object.freeze({
  IDLE: 'idle',
  REQUESTING_PERMISSION: 'requesting_permission',
  RECORDING: 'recording',
  PROCESSING: 'processing',
  TRANSCRIBING: 'processing',
  TRANSCRIPT_READY: 'transcript_ready',
  RECORDED: 'recorded',
  ERROR: 'error',
});

/**
 * Native browser microphone recording hook using MediaRecorder + provider-independent ASR adapter.
 * Enforces configurable max duration, cleans up tracks/ObjectURLs/in-flight requests on
 * stop/cancel/unmount/widget-close, and never generates fake transcripts.
 */
export function useNativeRecorder({
  language = 'en',
  asrLanguage: controlledAsrLanguage,
  onAsrLanguageChange,
  supportedAsrLanguages = DEFAULT_SUPPORTED_ASR_LANGUAGES,
  maxDurationMs = DEFAULT_MAX_RECORDING_DURATION_MS,
  asrTimeoutMs = DEFAULT_ASR_TIMEOUT_MS,
  asrAdapter = null,
  asrConfig = {},
  onTranscript,
  onNotice,
} = {}) {
  const support = useMemo(() => checkMediaRecorderSupport(), []);

  const normalizedSupportedLanguages = useMemo(() => {
    if (Array.isArray(supportedAsrLanguages) && supportedAsrLanguages.length > 0) {
      return supportedAsrLanguages;
    }
    return DEFAULT_SUPPORTED_ASR_LANGUAGES;
  }, [supportedAsrLanguages]);

  const [internalAsrLanguage, setInternalAsrLanguage] = useState(() => {
    const match = normalizedSupportedLanguages.find(
      (item) => item.code === language
    );
    return match ? match.code : normalizedSupportedLanguages[0].code;
  });

  const asrLanguage = controlledAsrLanguage ?? internalAsrLanguage;
  const setAsrLanguage = useCallback(
    (nextLang) => {
      if (typeof onAsrLanguageChange === 'function') {
        onAsrLanguageChange(nextLang);
      } else {
        setInternalAsrLanguage(nextLang);
      }
    },
    [onAsrLanguageChange]
  );

  const resolvedAsrAdapter = useMemo(() => {
    if (asrAdapter && typeof asrAdapter.transcribe === 'function') {
      return asrAdapter;
    }
    return createBhashiniAsrAdapter({
      apiBaseUrl: asrConfig.apiBaseUrl,
      endpointPath: asrConfig.transcriptionEndpoint,
      getAccessToken: asrConfig.getAccessToken,
      enableBackendFetch: Boolean(asrConfig.enableBackendFetch),
      timeoutMs: asrTimeoutMs,
    });
  }, [
    asrAdapter,
    asrConfig.apiBaseUrl,
    asrConfig.transcriptionEndpoint,
    asrConfig.getAccessToken,
    asrConfig.enableBackendFetch,
    asrTimeoutMs,
  ]);

  const [recorderState, setRecorderState] = useState(RECORDER_STATES.IDLE);
  const [durationMs, setDurationMs] = useState(0);
  const [recordedAudio, setRecordedAudio] = useState(null);
  const [recorderError, setRecorderError] = useState(null);
  const [asrResult, setAsrResult] = useState(null);

  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const startTimeRef = useRef(0);
  const audioUrlRef = useRef(null);
  const cancelNextStopRef = useRef(false);
  const maxDurationStoppedRef = useRef(false);
  const transcriptionAbortRef = useRef(null);
  const isMountedRef = useRef(true);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopStreamTracks = useCallback(() => {
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
  }, []);

  const revokeAudioUrl = useCallback(() => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  }, []);

  const abortInFlightTranscription = useCallback(() => {
    if (transcriptionAbortRef.current) {
      transcriptionAbortRef.current.abort();
      transcriptionAbortRef.current = null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopTimer();
      abortInFlightTranscription();
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        cancelNextStopRef.current = true;
        mediaRecorderRef.current.stop();
      }
      stopStreamTracks();
      revokeAudioUrl();
    };
  }, [stopTimer, abortInFlightTranscription, stopStreamTracks, revokeAudioUrl]);

  const transcribeAudioPayload = useCallback(
    async (audioPayload, { hitMaxDuration = false } = {}) => {
      abortInFlightTranscription();
      const abortController = new AbortController();
      transcriptionAbortRef.current = abortController;

      setRecorderState(RECORDER_STATES.PROCESSING);

      const result = await resolvedAsrAdapter.transcribe(audioPayload, {
        language: asrLanguage,
        sessionId: asrConfig.sessionId ?? null,
        userId: asrConfig.userId ?? null,
        getAccessToken: asrConfig.getAccessToken,
        signal: abortController.signal,
      });

      if (transcriptionAbortRef.current === abortController) {
        transcriptionAbortRef.current = null;
      }

      if (!isMountedRef.current || abortController.signal.aborted) {
        return null;
      }

      setAsrResult(result);

      if (result.status === ASR_STATUS.SUCCESS && result.transcript) {
        setRecorderState(RECORDER_STATES.TRANSCRIPT_READY);
        onTranscript?.(result.transcript, {
          provider: result.provider,
          language: result.language ?? asrLanguage,
          requestId: result.requestId ?? null,
          durationMs: audioPayload.durationMs,
        });
      } else if (result.status === ASR_STATUS.ERROR) {
        setRecorderState(RECORDER_STATES.ERROR);
        setRecorderError(
          result.error?.message ?? 'Speech could not be transcribed.'
        );
      } else {
        setRecorderState(RECORDER_STATES.RECORDED);
      }

      if (hitMaxDuration) {
        const seconds = Math.round(maxDurationMs / 1000);
        onNotice?.(
          result.notice
            ? `Recording stopped at ${seconds}s limit. ${result.notice}`
            : `Recording stopped automatically at the ${seconds}s limit.`
        );
      } else if (result.notice) {
        onNotice?.(result.notice);
      } else if (result.error?.message) {
        onNotice?.(result.error.message);
      }

      return result;
    },
    [
      abortInFlightTranscription,
      resolvedAsrAdapter,
      asrLanguage,
      asrConfig.sessionId,
      asrConfig.userId,
      asrConfig.getAccessToken,
      maxDurationMs,
      onTranscript,
      onNotice,
    ]
  );

  const startRecording = useCallback(async () => {
    if (!support.supported) {
      setRecorderState(RECORDER_STATES.ERROR);
      setRecorderError(support.reason);
      onNotice?.(support.reason);
      return;
    }

    if (
      recorderState === RECORDER_STATES.REQUESTING_PERMISSION ||
      recorderState === RECORDER_STATES.RECORDING ||
      recorderState === RECORDER_STATES.PROCESSING
    ) {
      return;
    }

    abortInFlightTranscription();
    revokeAudioUrl();
    setRecordedAudio(null);
    setAsrResult(null);
    setRecorderError(null);
    setDurationMs(0);
    maxDurationStoppedRef.current = false;
    setRecorderState(RECORDER_STATES.REQUESTING_PERMISSION);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!isMountedRef.current) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        return;
      }

      mediaStreamRef.current = stream;

      const mimeType = selectSupportedAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      cancelNextStopRef.current = false;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = (event) => {
        stopTimer();
        stopStreamTracks();
        if (!isMountedRef.current) {
          return;
        }
        const message = mapRecorderError(event?.error);
        setRecorderState(RECORDER_STATES.ERROR);
        setRecorderError(message);
        onNotice?.(message);
      };

      recorder.onstop = async () => {
        stopTimer();
        stopStreamTracks();

        if (!isMountedRef.current) {
          chunksRef.current = [];
          return;
        }

        if (cancelNextStopRef.current) {
          cancelNextStopRef.current = false;
          chunksRef.current = [];
          setRecorderState(RECORDER_STATES.IDLE);
          setDurationMs(0);
          return;
        }

        const finalDuration = Math.max(0, Date.now() - startTimeRef.current);
        const resolvedMime =
          recorder.mimeType || mimeType || chunksRef.current[0]?.type || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: resolvedMime });
        chunksRef.current = [];

        if (blob.size === 0) {
          setRecorderState(RECORDER_STATES.ERROR);
          const emptyMsg = 'No audio was captured. Please try recording again.';
          setRecorderError(emptyMsg);
          onNotice?.(emptyMsg);
          return;
        }

        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;

        const payload = {
          blob,
          url,
          mimeType: resolvedMime,
          sizeBytes: blob.size,
          durationMs: finalDuration,
        };

        setDurationMs(finalDuration);
        setRecordedAudio(payload);

        await transcribeAudioPayload(payload, {
          hitMaxDuration: maxDurationStoppedRef.current,
        });
      };

      mediaRecorderRef.current = recorder;
      startTimeRef.current = Date.now();
      recorder.start(250);
      setRecorderState(RECORDER_STATES.RECORDING);

      timerRef.current = setInterval(() => {
        const elapsed = Date.now() - startTimeRef.current;
        setDurationMs(elapsed);

        if (maxDurationMs > 0 && elapsed >= maxDurationMs) {
          maxDurationStoppedRef.current = true;
          stopTimer();
          if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
          }
        }
      }, 200);
    } catch (err) {
      stopTimer();
      stopStreamTracks();
      if (!isMountedRef.current) {
        return;
      }
      const message = mapRecorderError(err);
      setRecorderState(RECORDER_STATES.ERROR);
      setRecorderError(message);
      onNotice?.(message);
    }
  }, [
    support,
    recorderState,
    abortInFlightTranscription,
    revokeAudioUrl,
    stopTimer,
    stopStreamTracks,
    transcribeAudioPayload,
    maxDurationMs,
    onNotice,
  ]);

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
  }, []);

  const discardRecording = useCallback(() => {
    stopTimer();
    abortInFlightTranscription();
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      cancelNextStopRef.current = true;
      recorder.stop();
    } else {
      stopStreamTracks();
    }
    revokeAudioUrl();
    setRecordedAudio(null);
    setAsrResult(null);
    setRecorderError(null);
    setDurationMs(0);
    setRecorderState(RECORDER_STATES.IDLE);
  }, [stopTimer, abortInFlightTranscription, stopStreamTracks, revokeAudioUrl]);

  /**
   * Stops and cleans up any active capture or in-flight transcription when the widget closes.
   */
  const cleanupActiveCapture = useCallback(() => {
    if (
      recorderState === RECORDER_STATES.REQUESTING_PERMISSION ||
      recorderState === RECORDER_STATES.RECORDING ||
      recorderState === RECORDER_STATES.PROCESSING
    ) {
      discardRecording();
    }
  }, [recorderState, discardRecording]);

  const retryTranscription = useCallback(async () => {
    if (!recordedAudio || recorderState === RECORDER_STATES.PROCESSING) {
      return null;
    }
    setRecorderError(null);
    return transcribeAudioPayload(recordedAudio);
  }, [recordedAudio, recorderState, transcribeAudioPayload]);

  return {
    isSupported: support.supported,
    unsupportedReason: support.reason,
    recorderState,
    isRecording: recorderState === RECORDER_STATES.RECORDING,
    isRequestingPermission:
      recorderState === RECORDER_STATES.REQUESTING_PERMISSION,
    isProcessing: recorderState === RECORDER_STATES.PROCESSING,
    isTranscribing: recorderState === RECORDER_STATES.PROCESSING,
    isTranscriptReady: recorderState === RECORDER_STATES.TRANSCRIPT_READY,
    durationMs,
    maxDurationMs,
    asrLanguage,
    setAsrLanguage,
    supportedAsrLanguages: normalizedSupportedLanguages,
    recordedAudio,
    recorderError,
    asrResult,
    asrProvider: resolvedAsrAdapter.provider,
    isAsrConfigured: resolvedAsrAdapter.isConfigured,
    startRecording,
    stopRecording,
    cancelRecording: discardRecording,
    discardRecording,
    cleanupActiveCapture,
    retryTranscription,
  };
}
