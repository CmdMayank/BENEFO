/**
 * Voice service abstraction isolated from text-chat logic.
 * Phase 3 uses external system-wide Wispr Flow dictation (no browser MediaRecorder).
 * Phases 4 and 6 will plug native microphone and BHASHINI ASR/TTS adapters here.
 */

/**
 * Safely checks whether browser media/microphone APIs exist without requesting permissions.
 *
 * @returns {{ hasMediaDevices: boolean, hasSpeechSynthesis: boolean }}
 */
export function checkVoiceCapabilities() {
  const hasMediaDevices =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');

  const hasSpeechSynthesis =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  return {
    hasMediaDevices,
    hasSpeechSynthesis,
  };
}

/**
 * Phase 3 default voice service for external Wispr Flow desktop/mobile dictation.
 * Does not record browser audio or generate fake transcripts.
 */
export function createPreviewVoiceService() {
  return {
    isPreview: true,
    isExternalDictationOnly: true,
    async requestDictation() {
      return {
        supported: true,
        mode: 'external_wispr_guide',
        transcript: null,
        notice:
          'Focus the message box and use your Wispr Flow shortcut (Ctrl+Win on Windows, Fn on Mac) to dictate.',
      };
    },
    async speakText() {
      return {
        supported: false,
        notice: 'Spoken responses (BHASHINI TTS) connect in Phase 6.',
      };
    },
  };
}

/**
 * Factory for creating a voice service wrapper with a fallback-safe interface.
 *
 * @param {Object|null} [adapter=null] Optional Phase 4+ voice adapter implementing `requestDictation` / `speakText`.
 */
export function createVoiceService(adapter = null) {
  if (adapter && typeof adapter.requestDictation === 'function') {
    return adapter;
  }
  return createPreviewVoiceService();
}
