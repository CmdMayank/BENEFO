import { useState, useRef, useEffect, useCallback } from 'react';
import { INPUT_SOURCES } from '../services/messageContracts.js';
import { useChat } from './useChat.js';
import { useVoiceInput } from './useVoiceInput.js';
import { useVoiceSettings } from './useVoiceSettings.js';
import { useAudioPlayback } from './useAudioPlayback.js';

/**
 * Widget-level coordinator hook combining open/closed state,
 * the `useChat` conversation engine, isolated `useVoiceInput` controls,
 * `useVoiceSettings` preferences, and `useAudioPlayback` TTS synthesis & interruption.
 */
export function useChatWidget({
  defaultOpen = false,
  autoSendVoiceTranscript = false,
  inlineDictation = false,
  onOpen,
  onClose,
  onOpenChange,
  onMessageSent,
  onProfileUpdate,
  config = {},
  services = null,
} = {}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [uiNotice, setUiNotice] = useState('');
  const [isDictating, setIsDictating] = useState(false);
  const [dictationText, setDictationText] = useState('');
  const pendingInputSourceRef = useRef(null);
  const interruptRef = useRef(null);
  const recognitionRef = useRef(null);
  const dictationCommittedRef = useRef('');
  const dictationLatestRef = useRef('');

  const voiceSettings = useVoiceSettings({
    initialLanguage: config.initialLanguage ?? 'en',
    initialAsrLanguage: config.initialAsrLanguage,
    initialTtsLanguage: config.initialTtsLanguage,
    supportedAsrLanguages: config.supportedAsrLanguages,
    supportedTtsLanguages: config.supportedTtsLanguages,
    voiceResponseConfig: config.voiceResponseConfig,
    onDisableVoiceResponses: () => {
      interruptRef.current?.();
    },
  });

  const audioPlayback = useAudioPlayback({
    voiceResponseEnabled: voiceSettings.voiceResponseEnabled,
    autoPlay: voiceSettings.autoPlay,
    ttsLanguage: voiceSettings.ttsLanguage,
    ttsAdapter: services?.tts ?? null,
    ttsConfig: {
      apiBaseUrl: config.apiBaseUrl,
      ttsEndpoint: config.ttsEndpoint,
      enableBackendTts: Boolean(config.enableBackendTts),
      ttsTimeoutMs: config.ttsTimeoutMs,
      supportedTtsLanguages: voiceSettings.supportedTtsLanguages.map(
        (item) => item.code
      ),
      sessionId: config.sessionId,
      getAccessToken: config.getAccessToken,
    },
  });

  useEffect(() => {
    interruptRef.current = audioPlayback.interruptAllAudio;
  }, [audioPlayback.interruptAllAudio]);

  const {
    messages,
    inputValue,
    setInputValue,
    isLoading,
    error,
    activeLanguage,
    setActiveLanguage,
    citizenProfile,
    currentIntent,
    conversationState,
    aiProvider,
    sendMessage,
    retryMessage,
    resetConversation: resetChatState,
    clearError,
  } = useChat({
    config,
    conversationService: services?.conversation ?? null,
    phase7Services: services
      ? {
          citizenProfile: services.citizenProfile,
          schemeSearch: services.schemeSearch,
          schemeDetails: services.schemeDetails,
          eligibility: services.eligibility,
          documentInfo: services.documentInfo,
        }
      : null,
    onMessageSent,
    onAssistantMessage: audioPlayback.handleAssistantMessageCreated,
    onProfileUpdate,
    onNotice: setUiNotice,
  });

  const handleVoiceTranscript = useCallback(
    (transcriptText, source, meta) => {
      if (autoSendVoiceTranscript) {
        sendMessage(transcriptText, {
          inputType: source ?? INPUT_SOURCES.VOICE,
          metadata: meta,
          clearInput: false,
        });
        return;
      }

      pendingInputSourceRef.current = {
        inputType: source ?? INPUT_SOURCES.VOICE,
        metadata: meta,
      };
      setInputValue((prev) => {
        const existing = typeof prev === 'string' ? prev.trim() : '';
        return existing ? `${existing} ${transcriptText}` : transcriptText;
      });
    },
    [autoSendVoiceTranscript, sendMessage, setInputValue]
  );

  const {
    isListening,
    isVoiceGuideOpen,
    recorder,
    openVoiceGuide,
    closeVoiceGuide,
    handleVoiceTrigger,
    submitWisprTranscript,
  } = useVoiceInput({
    language: voiceSettings.asrLanguage,
    asrLanguage: voiceSettings.asrLanguage,
    onAsrLanguageChange: voiceSettings.setAsrLanguage,
    supportedAsrLanguages: voiceSettings.supportedAsrLanguages,
    maxDurationMs: config.maxRecordingDurationMs,
    asrTimeoutMs: config.asrTimeoutMs,
    asrAdapter: services?.asr ?? services?.bhashini ?? null,
    asrConfig: {
      apiBaseUrl: config.apiBaseUrl,
      transcriptionEndpoint: config.transcriptionEndpoint,
      sessionId: config.sessionId,
      userId: config.userId,
      getAccessToken: config.getAccessToken,
      enableBackendFetch: Boolean(config.enableBackendAsr),
    },
    onTranscript: handleVoiceTranscript,
    onNotice: setUiNotice,
  });

  // Clean up active mic capture and stop active audio/TTS when the widget closes.
  const { cleanupActiveCapture, startRecording, stopRecording, cancelRecording } = recorder;
  const { interruptAllAudio, resetAudioResources } = audioPlayback;

  const stopSpeechRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped recognition errors
      }
      recognitionRef.current = null;
    }
  }, []);

  const cancelDictation = useCallback(() => {
    stopSpeechRecognition();
    cancelRecording?.();
    dictationCommittedRef.current = '';
    dictationLatestRef.current = '';
    setDictationText('');
    setIsDictating(false);
  }, [stopSpeechRecognition, cancelRecording]);

  const startDictation = useCallback(() => {
    setUiNotice('');
    interruptAllAudio?.();
    dictationCommittedRef.current = '';
    dictationLatestRef.current = '';
    setDictationText('');

    const SpeechRecognition =
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null;

    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = voiceSettings.asrLanguage === 'hi' ? 'hi-IN' : 'en-IN';

        recognition.onresult = (event) => {
          let finalPart = '';
          let interimPart = '';
          for (let i = 0; i < event.results.length; i += 1) {
            const segment = event.results[i][0]?.transcript || '';
            if (event.results[i].isFinal) {
              finalPart += `${segment} `;
            } else {
              interimPart += segment;
            }
          }
          const combined = `${finalPart}${interimPart}`.trim();
          dictationCommittedRef.current = finalPart.trim();
          dictationLatestRef.current = combined;
          setDictationText(combined);
        };

        recognition.onerror = (event) => {
          if (event?.error === 'not-allowed' || event?.error === 'service-not-allowed') {
            setUiNotice('Microphone permission was denied. Please allow mic access or type your message.');
            cancelDictation();
          }
        };

        recognition.onend = () => {
          recognitionRef.current = null;
        };

        recognitionRef.current = recognition;
        recognition.start();
        setIsDictating(true);
        return;
      } catch {
        // Fall through to recorder-based ASR if Web Speech fails to start
      }
    }

    setIsDictating(true);
    startRecording?.();
  }, [
    interruptAllAudio,
    voiceSettings.asrLanguage,
    cancelDictation,
    startRecording,
  ]);

  const confirmDictation = useCallback(async () => {
    const usedSpeechRecognition = Boolean(recognitionRef.current);
    stopSpeechRecognition();

    let captured = (dictationLatestRef.current || dictationCommittedRef.current || '').trim();
    dictationCommittedRef.current = '';
    dictationLatestRef.current = '';
    setDictationText('');
    setIsDictating(false);

    if (!usedSpeechRecognition && !captured) {
      await stopRecording?.();
      return;
    }

    if (captured) {
      pendingInputSourceRef.current = {
        inputType: INPUT_SOURCES.VOICE,
        metadata: { dictationMode: 'inline' },
      };
      setInputValue((prev) => {
        const existing = typeof prev === 'string' ? prev.trim() : '';
        return existing ? `${existing} ${captured}` : captured;
      });
    }
  }, [stopSpeechRecognition, stopRecording, setInputValue]);

  useEffect(() => {
    if (!isOpen) {
      stopSpeechRecognition();
      cleanupActiveCapture?.();
      interruptAllAudio?.();
    }
  }, [isOpen, stopSpeechRecognition, cleanupActiveCapture, interruptAllAudio]);

  const resetConversation = useCallback(() => {
    resetAudioResources();
    resetChatState();
  }, [resetAudioResources, resetChatState]);

  const updateOpenState = useCallback(
    (nextOrUpdater) => {
      setIsOpen((prev) => {
        const next =
          typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
        if (next !== prev) {
          onOpenChange?.(next);
          if (next) {
            onOpen?.();
          } else {
            cancelDictation();
            onClose?.();
          }
        }
        return next;
      });
    },
    [onOpen, onClose, onOpenChange, cancelDictation]
  );

  const openChat = useCallback(() => {
    updateOpenState(true);
  }, [updateOpenState]);

  const closeChat = useCallback(() => {
    updateOpenState(false);
  }, [updateOpenState]);

  const toggleChat = useCallback(() => {
    updateOpenState((prev) => !prev);
  }, [updateOpenState]);

  const handleInputChange = useCallback(
    (value) => {
      if (!value.trim()) {
        pendingInputSourceRef.current = null;
      }
      setInputValue(value);
      if (uiNotice) {
        setUiNotice('');
      }
    },
    [setInputValue, uiNotice]
  );

  const handleSendMessage = useCallback(() => {
    if (!inputValue.trim()) {
      setUiNotice('Please enter a message before sending.');
      return null;
    }

    const pending = pendingInputSourceRef.current;
    pendingInputSourceRef.current = null;

    return sendMessage(inputValue, {
      inputType: pending?.inputType ?? INPUT_SOURCES.TEXT,
      metadata: pending?.metadata ?? {},
    });
  }, [inputValue, sendMessage]);

  const handlePromptSelect = useCallback(
    (promptText) => {
      if (isLoading) {
        return null;
      }
      pendingInputSourceRef.current = null;
      return sendMessage(promptText, {
        inputType: INPUT_SOURCES.SUGGESTED_PROMPT,
        clearInput: false,
      });
    },
    [isLoading, sendMessage]
  );

  return {
    isOpen,
    inputValue,
    messages,
    isLoading,
    error,
    uiNotice,
    activeLanguage,
    citizenProfile,
    currentIntent,
    conversationState,
    aiProvider,
    isListening,
    isDictating,
    dictationText,
    isVoiceGuideOpen,
    recorder,
    voiceSettings,
    audioPlayback,
    setActiveLanguage,
    openChat,
    closeChat,
    toggleChat,
    openVoiceGuide,
    closeVoiceGuide,
    handleInputChange,
    handlePromptSelect,
    handleSendMessage,
    handleRetryMessage: retryMessage,
    resetConversation,
    clearError,
    handleMicClick: inlineDictation ? startDictation : handleVoiceTrigger,
    confirmDictation,
    cancelDictation,
    sendMessage,
    submitWisprTranscript,
  };
}
