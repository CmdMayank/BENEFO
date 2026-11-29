import { MicrophoneIcon } from '../components/assistant/AssistantIcons';
import { formatRecordingDuration } from '../services/audioRecorderService';
import { ASR_STATUS } from '../services/asrAdapter';
import { RECORDER_STATES } from '../hooks/useNativeRecorder';

/**
 * Native browser MediaRecorder UI panel with explicit states (`idle`, `requesting_permission`,
 * `recording`, `processing`, `transcript_ready`, `error`), ASR language selector,
 * local audio playback, and honest provider-independent status reporting.
 */
export function NativeRecorderPanel({ recorder }) {
  const {
    isSupported,
    unsupportedReason,
    recorderState,
    isRecording,
    isRequestingPermission,
    isProcessing,
    isTranscriptReady,
    durationMs,
    maxDurationMs,
    asrLanguage,
    setAsrLanguage,
    supportedAsrLanguages,
    recordedAudio,
    recorderError,
    asrResult,
    asrProvider,
    isAsrConfigured,
    startRecording,
    stopRecording,
    cancelRecording,
    discardRecording,
    retryTranscription,
  } = recorder;

  const formattedDuration = formatRecordingDuration(durationMs);
  const formattedMaxDuration = formatRecordingDuration(maxDurationMs);
  const formattedSizeKb = recordedAudio
    ? `${Math.max(1, Math.round(recordedAudio.sizeBytes / 1024))} KB`
    : '';
  const isBusy = isRecording || isRequestingPermission || isProcessing;

  return (
    <div className="ss-native-recorder" data-recorder-state={recorderState}>
      <div className="ss-native-recorder__top">
        <span className="ss-native-recorder__provider">
          ASR: <strong>{asrProvider.toUpperCase()}</strong>
        </span>
        <span
          className={`ss-asr-pill ${
            isAsrConfigured ? 'ss-asr-pill--ready' : 'ss-asr-pill--unconfigured'
          }`}
        >
          {isAsrConfigured ? 'ASR Endpoint Configured' : 'Backend ASR: Unconfigured'}
        </span>
      </div>

      <div className="ss-native-recorder__lang-row">
        <label htmlFor="ss-asr-language-select" className="ss-native-recorder__lang-label">
          Speech language:
        </label>
        <select
          id="ss-asr-language-select"
          className="ss-native-recorder__lang-select"
          value={asrLanguage}
          disabled={isBusy}
          onChange={(event) => setAsrLanguage(event.target.value)}
        >
          {supportedAsrLanguages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.label}
            </option>
          ))}
        </select>
        <span className="ss-native-recorder__limit">Max {formattedMaxDuration}</span>
      </div>

      <p className="ss-native-recorder__privacy">
        Audio is kept in memory only and sent to the configured transcription service when you stop.
      </p>

      {!isSupported && (
        <p className="ss-voice-guide__alert" role="note">
          {unsupportedReason}
        </p>
      )}

      {recorderError && (
        <p className="ss-native-recorder__error" role="alert">
          {recorderError}
        </p>
      )}

      {isSupported && (
        <div className="ss-native-recorder__controls">
          {(recorderState === RECORDER_STATES.IDLE ||
            (recorderState === RECORDER_STATES.ERROR && !recordedAudio)) && (
            <button
              type="button"
              className="ss-voice-guide__focus-btn ss-native-recorder__record-btn"
              onClick={startRecording}
            >
              <MicrophoneIcon className="ss-native-recorder__btn-icon" />
              Start Recording
            </button>
          )}

          {isRequestingPermission && (
            <p className="ss-native-recorder__status" role="status">
              Requesting microphone permission...
            </p>
          )}

          {isRecording && (
            <div className="ss-native-recorder__live" role="status">
              <span className="ss-native-recorder__live-badge">
                <span className="ss-native-recorder__rec-dot" aria-hidden="true" />
                Recording · {formattedDuration} / {formattedMaxDuration}
              </span>
              <div className="ss-native-recorder__live-actions">
                <button
                  type="button"
                  className="ss-native-recorder__stop-btn"
                  onClick={stopRecording}
                >
                  Stop
                </button>
                <button
                  type="button"
                  className="ss-voice-guide__dismiss-btn"
                  onClick={cancelRecording}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {isProcessing && (
            <p className="ss-native-recorder__status" role="status">
              Processing audio via {asrProvider} adapter...
            </p>
          )}

          {recordedAudio && !isRecording && !isProcessing && (
            <div className="ss-native-recorder__preview">
              <div className="ss-native-recorder__meta">
                <span>Recorded audio · {formattedDuration}</span>
                <span>{formattedSizeKb}</span>
              </div>

              <audio
                className="ss-native-recorder__audio"
                controls
                src={recordedAudio.url}
              />

              {asrResult?.status === ASR_STATUS.UNCONFIGURED && (
                <p className="ss-native-recorder__asr-note" role="status">
                  {asrResult.notice}
                </p>
              )}

              {isTranscriptReady && asrResult?.transcript && (
                <p className="ss-native-recorder__success" role="status">
                  Transcript inserted into the message box. Review or edit before sending.
                </p>
              )}

              <div className="ss-voice-guide__footer">
                <button
                  type="button"
                  className="ss-voice-guide__focus-btn"
                  onClick={startRecording}
                >
                  Re-record
                </button>
                {asrResult?.status === ASR_STATUS.ERROR &&
                  asrResult?.error?.retryable !== false && (
                    <button
                      type="button"
                      className="ss-voice-guide__dismiss-btn"
                      onClick={retryTranscription}
                    >
                      Retry Transcription
                    </button>
                  )}
                <button
                  type="button"
                  className="ss-voice-guide__dismiss-btn"
                  onClick={discardRecording}
                >
                  Discard
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
