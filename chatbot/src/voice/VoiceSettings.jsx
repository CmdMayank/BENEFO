/**
 * Voice mode & language preferences panel (spoken responses, autoplay, ASR & TTS languages).
 */
export function VoiceSettings({
  voiceSettings,
  isTtsConfigured = false,
  isAsrConfigured = false,
}) {
  const {
    voiceResponseEnabled,
    autoPlay,
    asrLanguage,
    ttsLanguage,
    supportedAsrLanguages,
    supportedTtsLanguages,
    setVoiceResponseEnabled,
    setAutoPlay,
    setAsrLanguage,
    setTtsLanguage,
  } = voiceSettings;

  return (
    <div className="ss-voice-settings">
      <div className="ss-voice-settings__badges">
        <span
          className={`ss-asr-pill ${
            isAsrConfigured ? 'ss-asr-pill--ready' : 'ss-asr-pill--unconfigured'
          }`}
        >
          {isAsrConfigured ? 'ASR: Configured' : 'ASR: Unconfigured'}
        </span>
        <span
          className={`ss-asr-pill ${
            isTtsConfigured ? 'ss-asr-pill--ready' : 'ss-asr-pill--unconfigured'
          }`}
        >
          {isTtsConfigured ? 'TTS: Configured' : 'TTS: Unconfigured'}
        </span>
      </div>

      <label className="ss-voice-settings__toggle">
        <input
          type="checkbox"
          checked={voiceResponseEnabled}
          onChange={(event) => setVoiceResponseEnabled(event.target.checked)}
        />
        <span>Enable spoken responses (BHASHINI TTS)</span>
      </label>

      <label className="ss-voice-settings__toggle">
        <input
          type="checkbox"
          checked={autoPlay}
          disabled={!voiceResponseEnabled}
          onChange={(event) => setAutoPlay(event.target.checked)}
        />
        <span>Auto-play new assistant replies</span>
      </label>

      <div className="ss-voice-settings__row">
        <label htmlFor="ss-settings-asr-lang" className="ss-native-recorder__lang-label">
          Speech input (ASR):
        </label>
        <select
          id="ss-settings-asr-lang"
          className="ss-native-recorder__lang-select"
          value={asrLanguage}
          onChange={(event) => setAsrLanguage(event.target.value)}
        >
          {supportedAsrLanguages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.label}
            </option>
          ))}
        </select>
      </div>

      <div className="ss-voice-settings__row">
        <label htmlFor="ss-settings-tts-lang" className="ss-native-recorder__lang-label">
          Speech output (TTS):
        </label>
        <select
          id="ss-settings-tts-lang"
          className="ss-native-recorder__lang-select"
          value={ttsLanguage}
          onChange={(event) => setTtsLanguage(event.target.value)}
        >
          {supportedTtsLanguages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.label}
            </option>
          ))}
        </select>
      </div>

      <p className="ss-native-recorder__privacy">
        Hinglish conversation replies use the selected Hindi (hi) or English (en) speech model.
      </p>
    </div>
  );
}
