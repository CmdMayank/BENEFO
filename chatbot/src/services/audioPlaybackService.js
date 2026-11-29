/**
 * Lightweight browser Audio playback controller.
 * Ensures only one assistant audio response plays at a time and cleans up listeners safely.
 */

export const PLAYBACK_STATES = Object.freeze({
  IDLE: 'idle',
  LOADING: 'loading',
  PLAYING: 'playing',
  PAUSED: 'paused',
  STOPPED: 'stopped',
  ERROR: 'error',
});

export function createAudioPlaybackService() {
  let activeAudio = null;
  let activeMessageId = null;
  let cleanupListeners = null;

  function detachListeners() {
    if (cleanupListeners) {
      cleanupListeners();
      cleanupListeners = null;
    }
  }

  function stop() {
    detachListeners();
    if (activeAudio) {
      try {
        activeAudio.pause();
        activeAudio.currentTime = 0;
      } catch {
        // Ignore teardown errors in restricted environments
      }
      activeAudio = null;
    }
    const prevId = activeMessageId;
    activeMessageId = null;
    return prevId;
  }

  async function play({
    messageId,
    audioUrl,
    onStateChange,
    onEnded,
    onError,
  }) {
    if (!audioUrl || typeof Audio === 'undefined') {
      const errMsg = 'Audio playback is unavailable in this browser environment.';
      onStateChange?.(PLAYBACK_STATES.ERROR, messageId);
      onError?.(errMsg, messageId);
      return false;
    }

    // Interrupt any previously playing audio immediately
    stop();

    const audio = new Audio(audioUrl);
    activeAudio = audio;
    activeMessageId = messageId;

    const handleEnded = () => {
      if (activeAudio !== audio) {
        return;
      }
      detachListeners();
      activeAudio = null;
      activeMessageId = null;
      onStateChange?.(PLAYBACK_STATES.STOPPED, messageId);
      onEnded?.(messageId);
    };

    const handleError = () => {
      if (activeAudio !== audio) {
        return;
      }
      detachListeners();
      activeAudio = null;
      activeMessageId = null;
      onStateChange?.(PLAYBACK_STATES.ERROR, messageId);
      onError?.('Unable to play the synthesized audio.', messageId);
    };

    audio.addEventListener?.('ended', handleEnded);
    audio.addEventListener?.('error', handleError);

    cleanupListeners = () => {
      audio.removeEventListener?.('ended', handleEnded);
      audio.removeEventListener?.('error', handleError);
    };

    try {
      onStateChange?.(PLAYBACK_STATES.LOADING, messageId);
      await audio.play();
      if (activeAudio === audio) {
        onStateChange?.(PLAYBACK_STATES.PLAYING, messageId);
      }
      return true;
    } catch (err) {
      if (activeAudio !== audio) {
        return false;
      }
      detachListeners();
      activeAudio = null;
      activeMessageId = null;
      const isAutoplayBlocked =
        err && typeof err === 'object' && err.name === 'NotAllowedError';
      const friendlyMsg = isAutoplayBlocked
        ? 'Browser blocked automatic audio playback. Click Play to listen.'
        : 'Unable to play the audio response.';
      onStateChange?.(PLAYBACK_STATES.ERROR, messageId);
      onError?.(friendlyMsg, messageId);
      return false;
    }
  }

  function pause() {
    if (!activeAudio || !activeMessageId) {
      return null;
    }
    try {
      activeAudio.pause();
      return activeMessageId;
    } catch {
      return null;
    }
  }

  async function resume() {
    if (!activeAudio || !activeMessageId) {
      return false;
    }
    try {
      await activeAudio.play();
      return true;
    } catch {
      return false;
    }
  }

  return {
    getActiveMessageId: () => activeMessageId,
    play,
    pause,
    resume,
    stop,
    destroy: stop,
  };
}
