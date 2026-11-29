import {
  PlayIcon,
  PauseIcon,
  StopIcon,
  ReplayIcon,
  SpeakerIcon,
} from './AssistantIcons';
import { AUDIO_RESOURCE_STATES } from '../../hooks/useAudioPlayback';
import { PLAYBACK_STATES } from '../../services/audioPlaybackService';

/**
 * Accessible audio playback controls for assistant message bubbles.
 * Supports Play, Pause, Resume, Stop, Replay, and clear TTS/playback status display.
 */
export function AudioPlaybackControls({
  message,
  audioEntry,
  isActiveMessage = false,
  playbackState = PLAYBACK_STATES.IDLE,
  playbackError = null,
  onPlay,
  onPause,
  onResume,
  onStop,
  onReplay,
}) {
  const isGenerating = audioEntry?.state === AUDIO_RESOURCE_STATES.GENERATING;
  const isUnavailable = audioEntry?.state === AUDIO_RESOURCE_STATES.UNAVAILABLE;
  const isTtsError = audioEntry?.state === AUDIO_RESOURCE_STATES.ERROR;
  const isReady = audioEntry?.state === AUDIO_RESOURCE_STATES.READY;

  const activePlaybackState = isActiveMessage ? playbackState : PLAYBACK_STATES.IDLE;
  const isPlaying = activePlaybackState === PLAYBACK_STATES.PLAYING;
  const isPaused = activePlaybackState === PLAYBACK_STATES.PAUSED;
  const isLoadingAudio = activePlaybackState === PLAYBACK_STATES.LOADING;
  const isStopped = activePlaybackState === PLAYBACK_STATES.STOPPED;
  const hasPlaybackError = Boolean(playbackError);

  let statusLabel = 'Listen';
  if (isGenerating || isLoadingAudio) {
    statusLabel = 'Generating audio...';
  } else if (hasPlaybackError) {
    statusLabel = playbackError;
  } else if (isTtsError) {
    statusLabel = audioEntry?.error?.message || 'Audio error';
  } else if (isUnavailable) {
    statusLabel = audioEntry?.notice || 'Audio unavailable (TTS unconfigured)';
  } else if (isPlaying) {
    statusLabel = 'Playing';
  } else if (isPaused) {
    statusLabel = 'Paused';
  } else if (isStopped) {
    statusLabel = 'Playback stopped';
  } else if (isReady) {
    statusLabel = 'Audio ready';
  }

  return (
    <div
      className="ss-audio-controls"
      role="group"
      aria-label="Assistant audio playback"
    >
      <div className="ss-audio-controls__buttons">
        {!isPlaying && !isPaused && (
          <button
            type="button"
            className="ss-audio-btn"
            disabled={isGenerating || isLoadingAudio}
            onClick={() => onPlay?.(message)}
            aria-label={isTtsError ? 'Retry audio synthesis' : 'Play response audio'}
          >
            {isTtsError ? (
              <ReplayIcon className="ss-audio-btn__icon" />
            ) : (
              <PlayIcon className="ss-audio-btn__icon" />
            )}
            <span>{isTtsError ? 'Retry Audio' : 'Play'}</span>
          </button>
        )}

        {isPlaying && (
          <button
            type="button"
            className="ss-audio-btn ss-audio-btn--active"
            onClick={onPause}
            aria-label="Pause audio playback"
          >
            <PauseIcon className="ss-audio-btn__icon" />
            <span>Pause</span>
          </button>
        )}

        {isPaused && (
          <button
            type="button"
            className="ss-audio-btn ss-audio-btn--active"
            onClick={onResume}
            aria-label="Resume audio playback"
          >
            <PlayIcon className="ss-audio-btn__icon" />
            <span>Resume</span>
          </button>
        )}

        {(isPlaying || isPaused) && (
          <button
            type="button"
            className="ss-audio-btn ss-audio-btn--stop"
            onClick={onStop}
            aria-label="Stop audio playback"
          >
            <StopIcon className="ss-audio-btn__icon" />
            <span>Stop</span>
          </button>
        )}

        {(isReady || isPlaying || isPaused || isStopped) && (
          <button
            type="button"
            className="ss-audio-btn"
            onClick={() => onReplay?.(message)}
            aria-label="Replay response audio"
          >
            <ReplayIcon className="ss-audio-btn__icon" />
            <span>Replay</span>
          </button>
        )}
      </div>

      <span className="ss-audio-controls__status" role="status" aria-live="polite">
        <SpeakerIcon className="ss-audio-controls__status-icon" />
        <span>{statusLabel}</span>
      </span>
    </div>
  );
}
