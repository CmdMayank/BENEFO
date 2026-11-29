import { useState, useMemo, useCallback } from 'react';
import { DEFAULT_SUPPORTED_ASR_LANGUAGES } from '../voice/voiceInputConfig.js';
import { resolveBhashiniLanguageCode } from '../services/bhashiniAdapter.js';
import { resolveTtsLanguageCode } from '../services/bhashiniTtsAdapter.js';

/**
 * Manages user voice preferences:
 * - Spoken responses enabled/disabled (defaults to `false`)
 * - Auto-play preference (defaults to `false`)
 * - ASR speech input language (`hi` | `en`)
 * - TTS speech output language (`hi` | `en`)
 */
export function useVoiceSettings({
  initialLanguage = 'en',
  initialAsrLanguage,
  initialTtsLanguage,
  supportedAsrLanguages = DEFAULT_SUPPORTED_ASR_LANGUAGES,
  supportedTtsLanguages = DEFAULT_SUPPORTED_ASR_LANGUAGES,
  voiceResponseConfig = {},
  onDisableVoiceResponses,
} = {}) {
  const normalizedAsrOptions = useMemo(
    () =>
      Array.isArray(supportedAsrLanguages) && supportedAsrLanguages.length > 0
        ? supportedAsrLanguages
        : DEFAULT_SUPPORTED_ASR_LANGUAGES,
    [supportedAsrLanguages]
  );

  const normalizedTtsOptions = useMemo(
    () =>
      Array.isArray(supportedTtsLanguages) && supportedTtsLanguages.length > 0
        ? supportedTtsLanguages
        : DEFAULT_SUPPORTED_ASR_LANGUAGES,
    [supportedTtsLanguages]
  );

  const [voiceResponseEnabled, setVoiceResponseEnabledState] = useState(
    Boolean(voiceResponseConfig?.voiceResponseEnabled)
  );
  const [autoPlay, setAutoPlay] = useState(
    Boolean(
      voiceResponseConfig?.voiceResponseEnabled && voiceResponseConfig?.autoPlay
    )
  );

  const [asrLanguage, setAsrLanguage] = useState(() => {
    const candidate = initialAsrLanguage ?? initialLanguage;
    const resolved = resolveBhashiniLanguageCode(
      candidate,
      normalizedAsrOptions.map((item) => item.code)
    );
    return resolved ?? normalizedAsrOptions[0].code;
  });

  const [ttsLanguage, setTtsLanguage] = useState(() => {
    const candidate =
      initialTtsLanguage ??
      voiceResponseConfig?.defaultLanguage ??
      initialLanguage;
    const resolved = resolveTtsLanguageCode(
      candidate,
      normalizedTtsOptions.map((item) => item.code)
    );
    return resolved ?? normalizedTtsOptions[0].code;
  });

  const setVoiceResponseEnabled = useCallback(
    (enabled) => {
      const next = Boolean(enabled);
      setVoiceResponseEnabledState(next);
      if (!next) {
        setAutoPlay(false);
        onDisableVoiceResponses?.();
      }
    },
    [onDisableVoiceResponses]
  );

  return {
    voiceResponseEnabled,
    autoPlay,
    asrLanguage,
    ttsLanguage,
    supportedAsrLanguages: normalizedAsrOptions,
    supportedTtsLanguages: normalizedTtsOptions,
    setVoiceResponseEnabled,
    setAutoPlay,
    setAsrLanguage,
    setTtsLanguage,
  };
}
