/**
 * Browser MediaRecorder utility helpers isolated from React UI components.
 */

const PREFERRED_AUDIO_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/mp4',
];

/**
 * Safely checks whether native microphone recording via MediaRecorder is supported.
 *
 * @returns {{ supported: boolean, reason: string | null }}
 */
export function checkMediaRecorderSupport() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      supported: false,
      reason: 'Microphone recording is only available in a browser environment.',
    };
  }

  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
    return {
      supported: false,
      reason:
        'Microphone capture requires a secure context (HTTPS or localhost) with MediaDevices support.',
    };
  }

  if (typeof MediaRecorder === 'undefined') {
    return {
      supported: false,
      reason: 'Your browser does not support MediaRecorder audio capture.',
    };
  }

  return {
    supported: true,
    reason: null,
  };
}

/**
 * Selects the best supported audio MIME type for MediaRecorder.
 *
 * @returns {string}
 */
export function selectSupportedAudioMimeType() {
  if (
    typeof MediaRecorder === 'undefined' ||
    typeof MediaRecorder.isTypeSupported !== 'function'
  ) {
    return '';
  }

  for (const mimeType of PREFERRED_AUDIO_MIME_TYPES) {
    if (MediaRecorder.isTypeSupported(mimeType)) {
      return mimeType;
    }
  }

  return '';
}

/**
 * Formats recording duration in milliseconds as MM:SS.
 *
 * @param {number} durationMs
 * @returns {string}
 */
export function formatRecordingDuration(durationMs = 0) {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

/**
 * Maps MediaDevices / MediaRecorder errors to clear citizen-friendly messages.
 *
 * @param {unknown} error
 * @returns {string}
 */
export function mapRecorderError(error) {
  const name = error && typeof error === 'object' ? error.name : '';

  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Microphone permission was denied. Allow mic access in your browser or continue typing/using Wispr Flow.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No microphone device was detected. Connect a microphone or continue typing.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Your microphone is currently in use by another application.';
  }
  if (name === 'SecurityError') {
    return 'Microphone recording requires HTTPS or localhost.';
  }

  return error instanceof Error && error.message
    ? error.message
    : 'Unable to start microphone recording. You can continue using text chat.';
}
