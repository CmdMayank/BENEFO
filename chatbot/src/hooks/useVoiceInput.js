import { useState, useCallback } from 'react';
import { INPUT_SOURCES } from '../services/messageContracts.js';
import { useNativeRecorder } from './useNativeRecorder.js';

/**
 * Isolated voice input hook for the Scheme Sahayak widget.
 * Combines:
 * - Native browser microphone recording (`useNativeRecorder` + provider-independent BHASHINI adapter)
 * - External Wispr Flow desktop/mobile dictation panel state
 * Text chat remains 100% functional regardless of mic/ASR availability.
 */
export function useVoiceInput({
  language = 'en',
  asrLanguage,
  onAsrLanguageChange,
  supportedAsrLanguages,
  maxDurationMs,
  asrTimeoutMs,
  asrAdapter = null,
  asrConfig = {},
  onTranscript,
  onNotice,
} = {}) {
  const [isVoiceGuideOpen, setIsVoiceGuideOpen] = useState(false);

  const recorder = useNativeRecorder({
    language,
    asrLanguage,
    onAsrLanguageChange,
    supportedAsrLanguages,
    maxDurationMs,
    asrTimeoutMs,
    asrAdapter,
    asrConfig,
    onTranscript: (transcriptText, meta) => {
      onTranscript?.(transcriptText, INPUT_SOURCES.NATIVE_MICROPHONE, meta);
    },
    onNotice,
  });

  const openVoiceGuide = useCallback(() => {
    setIsVoiceGuideOpen(true);
  }, []);

  const closeVoiceGuide = useCallback(() => {
    setIsVoiceGuideOpen(false);
  }, []);

  const handleVoiceTrigger = useCallback(() => {
    setIsVoiceGuideOpen((prev) => !prev);
  }, []);

  /**
   * Optional helper if an external Wispr integration feeds a transcript directly.
   * Flows into the exact same normalized conversation pipeline.
   */
  const submitWisprTranscript = useCallback(
    (transcriptText, metadata = {}) => {
      if (typeof transcriptText === 'string' && transcriptText.trim()) {
        onTranscript?.(transcriptText, INPUT_SOURCES.WISPR, {
          language,
          ...metadata,
        });
      }
    },
    [language, onTranscript]
  );

  return {
    isListening: recorder.isRecording,
    isVoiceGuideOpen,
    recorder,
    openVoiceGuide,
    closeVoiceGuide,
    handleVoiceTrigger,
    submitWisprTranscript,
  };
}
