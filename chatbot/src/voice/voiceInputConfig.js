/**
 * Extensible input channel identifiers shared across typed text,
 * Wispr Flow external dictation, and native/BHASHINI voice modes.
 */
export const VOICE_INPUT_MODES = Object.freeze({
  TEXT: 'text',
  WISPR: 'wispr',
  NATIVE_MICROPHONE: 'native_microphone',
  BHASHINI_ASR: 'bhashini_asr',
});

/**
 * Default maximum recording duration (45 seconds, within BHASHINI's 60s short-audio limit).
 * Configurable via SchemeSahayakWidget `maxRecordingDurationMs`.
 */
export const DEFAULT_MAX_RECORDING_DURATION_MS = 45000;

/**
 * Default transcription request timeout in milliseconds.
 */
export const DEFAULT_ASR_TIMEOUT_MS = 20000;

/**
 * Default verified ASR languages exposed in the UI until the host supplies
 * a backend-verified `supportedAsrLanguages` list.
 */
export const DEFAULT_SUPPORTED_ASR_LANGUAGES = Object.freeze([
  { code: 'hi', label: 'Hindi (hi)' },
  { code: 'en', label: 'English (en)' },
]);

/**
 * Verified external Wispr Flow configuration based on official documentation.
 * Note: Wispr Flow desktop/mobile operates as an external system-wide app;
 * browsers cannot programmatically detect installation or trigger its OS hotkey.
 */
export const WISPR_FLOW_CONFIG = Object.freeze({
  productName: 'Wispr Flow',
  integrationMode: 'external_desktop_dictation',
  supportedPlatforms: ['macOS', 'Windows', 'iOS', 'Android 13+'],
  unsupportedPlatforms: ['Linux desktop (native app unavailable)'],
  supportedLanguagesNote:
    'Supports 100+ languages including English, Hindi (हिन्दी), and Hinglish (configurable in Wispr Flow Settings → General → Languages).',
  shortcuts: {
    windows: {
      label: 'Windows',
      pushToTalk: 'Ctrl + Win (hold)',
      handsFree: 'Ctrl + Win + Space',
    },
    mac: {
      label: 'macOS',
      pushToTalk: 'Fn (hold) or Ctrl + Opt',
      handsFree: 'Fn + Space or Ctrl + Opt + Space',
    },
    mobile: {
      label: 'iOS / Android',
      pushToTalk: 'Switch to the Wispr Flow keyboard mic',
      handsFree: 'Tap mic in Wispr Flow keyboard',
    },
  },
  troubleshooting: [
    'Wispr Flow must be installed and signed in on your device (not auto-detected by the browser).',
    'Click inside the BENEFO message box first so dictation inserts text at the cursor.',
    'If the shortcut does not respond, check Settings → General → Shortcuts in Wispr Flow.',
    'For better Hindi or Hinglish accuracy, select Hindi or Hinglish under Settings → General → Languages.',
    'You can edit any dictated text or switch back to keyboard typing at any time before pressing Send.',
  ],
});

/**
 * Best-effort client OS hint for showing the most relevant Wispr Flow shortcut.
 * Falls back gracefully on unknown or unsupported platforms.
 *
 * @returns {'mac' | 'windows' | 'mobile' | 'linux' | 'unknown'}
 */
export function detectClientPlatform() {
  if (typeof navigator === 'undefined') {
    return 'unknown';
  }

  const ua = (navigator.userAgent || '').toLowerCase();
  const platform = (navigator.platform || '').toLowerCase();

  if (/iphone|ipad|ipod|android/.test(ua)) {
    return 'mobile';
  }
  if (platform.includes('mac') || ua.includes('macintosh')) {
    return 'mac';
  }
  if (platform.includes('win') || ua.includes('windows')) {
    return 'windows';
  }
  if (platform.includes('linux') || ua.includes('linux')) {
    return 'linux';
  }
  return 'unknown';
}
