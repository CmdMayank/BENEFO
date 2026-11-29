import { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  TTS_STATUS,
  createBhashiniTtsAdapter,
  resolveTtsLanguageCode,
} from '../services/bhashiniTtsAdapter.js';
import {
  PLAYBACK_STATES,
  createAudioPlaybackService,
} from '../services/audioPlaybackService.js';

export const AUDIO_RESOURCE_STATES = Object.freeze({
  IDLE: 'idle',
  GENERATING: 'generating',
  READY: 'ready',
  UNAVAILABLE: 'unavailable',
  ERROR: 'error',
});

/**
 * Manages BHASHINI TTS synthesis, per-message audio resources, playback state,
 * interruption controls, request cancellation, and ObjectURL cleanup.
 * Completely independent from microphone capture and text conversation state.
 */
export function useAudioPlayback({
  voiceResponseEnabled = false,
  autoPlay = false,
  ttsLanguage = 'hi',
  ttsAdapter = null,
  ttsConfig = {},
} = {}) {
  const resolvedTtsAdapter = useMemo(() => {
    if (ttsAdapter && typeof ttsAdapter.synthesize === 'function') {
      return ttsAdapter;
    }
    return createBhashiniTtsAdapter({
      apiBaseUrl: ttsConfig.apiBaseUrl,
      endpointPath: ttsConfig.ttsEndpoint,
      getAccessToken: ttsConfig.getAccessToken,
      enableBackendTts: Boolean(ttsConfig.enableBackendTts),
      timeoutMs: ttsConfig.ttsTimeoutMs,
      supportedLanguages: ttsConfig.supportedTtsLanguages,
    });
  }, [
    ttsAdapter,
    ttsConfig.apiBaseUrl,
    ttsConfig.ttsEndpoint,
    ttsConfig.getAccessToken,
    ttsConfig.enableBackendTts,
    ttsConfig.ttsTimeoutMs,
    ttsConfig.supportedTtsLanguages,
  ]);

  const playbackService = useMemo(() => createAudioPlaybackService(), []);

  const [audioByMessageId, setAudioByMessageId] = useState({});
  const [activeMessageId, setActiveMessageId] = useState(null);
  const [playbackState, setPlaybackState] = useState(PLAYBACK_STATES.IDLE);
  const [playbackErrorByMessageId, setPlaybackErrorByMessageId] = useState({});

  const inFlightControllersRef = useRef(new Map());
  const audioMapRef = useRef(audioByMessageId);
  const epochRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    audioMapRef.current = audioByMessageId;
  }, [audioByMessageId]);

  const abortAllTtsRequests = useCallback(() => {
    for (const controller of inFlightControllersRef.current.values()) {
      controller.abort();
    }
    inFlightControllersRef.current.clear();
  }, []);

  const revokeAllObjectUrls = useCallback(() => {
    if (typeof URL?.revokeObjectURL !== 'function') {
      return;
    }
    for (const entry of Object.values(audioMapRef.current)) {
      if (entry?.isObjectUrl && entry?.audioUrl) {
        URL.revokeObjectURL(entry.audioUrl);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      epochRef.current += 1;
      abortAllTtsRequests();
      playbackService.destroy();
      revokeAllObjectUrls();
    };
  }, [playbackService, abortAllTtsRequests, revokeAllObjectUrls]);

  const stopPlayback = useCallback(() => {
    const prevId = playbackService.stop();
    if (prevId) {
      setActiveMessageId(prevId);
      setPlaybackState(PLAYBACK_STATES.STOPPED);
    } else {
      setActiveMessageId(null);
      setPlaybackState(PLAYBACK_STATES.IDLE);
    }
  }, [playbackService]);

  const playAudioUrl = useCallback(async (messageId, audioUrl) => {
    setPlaybackErrorByMessageId((prev) => {
      if (!prev[messageId]) {
        return prev;
      }
      const next = { ...prev };
      delete next[messageId];
      return next;
    });

    setActiveMessageId(messageId);
    await playbackService.play({
      messageId,
      audioUrl,
      onStateChange: (nextState, id) => {
        if (!isMountedRef.current) {
          return;
        }
        setActiveMessageId(
          nextState === PLAYBACK_STATES.STOPPED ? id : id
        );
        setPlaybackState(nextState);
      },
      onError: (errMessage, id) => {
        if (!isMountedRef.current) {
          return;
        }
        setPlaybackErrorByMessageId((prev) => ({
          ...prev,
          [id]: errMessage,
        }));
      },
    });
  }, [playbackService]);

  const synthesizeForMessage = useCallback(
    async (message, { shouldAutoPlay = false, forceRetry = false } = {}) => {
      if (!message?.id || !message?.content) {
        return null;
      }

      const messageId = message.id;
      const existing = audioMapRef.current[messageId];

      if (
        !forceRetry &&
        (existing?.state === AUDIO_RESOURCE_STATES.GENERATING ||
          existing?.state === AUDIO_RESOURCE_STATES.READY)
      ) {
        if (shouldAutoPlay && existing?.audioUrl) {
          await playAudioUrl(messageId, existing.audioUrl);
        }
        return existing;
      }

      if (inFlightControllersRef.current.has(messageId)) {
        return null;
      }

      const requestEpoch = epochRef.current;
      const controller = new AbortController();
      inFlightControllersRef.current.set(messageId, controller);

      setAudioByMessageId((prev) => ({
        ...prev,
        [messageId]: {
          state: AUDIO_RESOURCE_STATES.GENERATING,
          audioUrl: null,
          isObjectUrl: false,
          language: ttsLanguage,
          error: null,
        },
      }));

      const targetLanguage = resolveTtsLanguageCode(
        ttsLanguage || message.language || 'hi'
      ) ?? 'hi';

      let result;
      try {
        result = await resolvedTtsAdapter.synthesize(
          {
            text: message.content,
            language: targetLanguage,
            sessionId: ttsConfig.sessionId ?? null,
          },
          {
            getAccessToken: ttsConfig.getAccessToken,
            signal: controller.signal,
          }
        );
      } catch (err) {
        result = {
          status: TTS_STATUS.ERROR,
          language: targetLanguage,
          error: {
            code: 'TTS_REQUEST_FAILED',
            message:
              err instanceof Error && err.message
                ? err.message
                : 'Unable to synthesize speech right now.',
            retryable: true,
          },
        };
      }

      inFlightControllersRef.current.delete(messageId);

      // Ignore stale responses after conversation reset, unmount, or abort
      if (
        !isMountedRef.current ||
        controller.signal.aborted ||
        requestEpoch !== epochRef.current
      ) {
        if (result?.isObjectUrl && result?.audioUrl && typeof URL?.revokeObjectURL === 'function') {
          URL.revokeObjectURL(result.audioUrl);
        }
        return null;
      }

      if (result.status === TTS_STATUS.SUCCESS && result.audioUrl) {
        const entry = {
          state: AUDIO_RESOURCE_STATES.READY,
          audioUrl: result.audioUrl,
          isObjectUrl: result.isObjectUrl,
          mimeType: result.mimeType,
          language: result.language,
          provider: result.provider,
          requestId: result.requestId,
          error: null,
        };
        setAudioByMessageId((prev) => ({ ...prev, [messageId]: entry }));
        if (shouldAutoPlay) {
          await playAudioUrl(messageId, result.audioUrl);
        }
        return entry;
      }

      const nextEntry = {
        state:
          result.status === TTS_STATUS.UNCONFIGURED ||
          result.status === TTS_STATUS.UNSUPPORTED
            ? AUDIO_RESOURCE_STATES.UNAVAILABLE
            : AUDIO_RESOURCE_STATES.ERROR,
        audioUrl: null,
        isObjectUrl: false,
        language: result.language,
        error: result.error,
        notice: result.notice,
      };
      setAudioByMessageId((prev) => ({ ...prev, [messageId]: nextEntry }));
      return nextEntry;
    },
    [
      ttsLanguage,
      resolvedTtsAdapter,
      ttsConfig.sessionId,
      ttsConfig.getAccessToken,
      playAudioUrl,
    ]
  );

  const handleAssistantMessageCreated = useCallback(
    (assistantMessage) => {
      if (!voiceResponseEnabled || !assistantMessage?.id) {
        return;
      }
      void synthesizeForMessage(assistantMessage, {
        shouldAutoPlay: autoPlay,
      });
    },
    [voiceResponseEnabled, autoPlay, synthesizeForMessage]
  );

  const playMessage = useCallback(
    async (message) => {
      if (!message?.id) {
        return;
      }
      const existing = audioMapRef.current[message.id];
      if (existing?.state === AUDIO_RESOURCE_STATES.READY && existing.audioUrl) {
        await playAudioUrl(message.id, existing.audioUrl);
        return;
      }
      await synthesizeForMessage(message, {
        shouldAutoPlay: true,
        forceRetry: existing?.state === AUDIO_RESOURCE_STATES.ERROR,
      });
    },
    [playAudioUrl, synthesizeForMessage]
  );

  const pausePlayback = useCallback(() => {
    const pausedId = playbackService.pause();
    if (pausedId) {
      setActiveMessageId(pausedId);
      setPlaybackState(PLAYBACK_STATES.PAUSED);
    }
  }, [playbackService]);

  const resumePlayback = useCallback(async () => {
    const resumed = await playbackService.resume();
    if (resumed) {
      setPlaybackState(PLAYBACK_STATES.PLAYING);
    }
  }, [playbackService]);

  const replayMessage = useCallback(
    async (message) => {
      if (!message?.id) {
        return;
      }
      const existing = audioMapRef.current[message.id];
      if (existing?.audioUrl) {
        await playAudioUrl(message.id, existing.audioUrl);
      } else {
        await playMessage(message);
      }
    },
    [playAudioUrl, playMessage]
  );

  const interruptAllAudio = useCallback(() => {
    epochRef.current += 1;
    abortAllTtsRequests();
    playbackService.stop();
    setActiveMessageId(null);
    setPlaybackState(PLAYBACK_STATES.IDLE);
  }, [abortAllTtsRequests, playbackService]);

  const resetAudioResources = useCallback(() => {
    epochRef.current += 1;
    abortAllTtsRequests();
    playbackService.stop();
    revokeAllObjectUrls();
    setAudioByMessageId({});
    setPlaybackErrorByMessageId({});
    setActiveMessageId(null);
    setPlaybackState(PLAYBACK_STATES.IDLE);
  }, [abortAllTtsRequests, playbackService, revokeAllObjectUrls]);

  return {
    isTtsConfigured: resolvedTtsAdapter.isConfigured,
    ttsProvider: resolvedTtsAdapter.provider,
    audioByMessageId,
    activeMessageId,
    playbackState,
    playbackErrorByMessageId,
    handleAssistantMessageCreated,
    playMessage,
    pausePlayback,
    resumePlayback,
    stopPlayback,
    replayMessage,
    interruptAllAudio,
    resetAudioResources,
  };
}
