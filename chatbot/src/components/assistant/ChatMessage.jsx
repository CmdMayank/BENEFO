import { AssistantEmblemIcon } from './AssistantIcons';
import { AudioPlaybackControls } from './AudioPlaybackControls';
import { SchemeResponseCards } from './SchemeResponseCards';

/**
 * Reusable chat message bubble for both assistant and user messages.
 */
export function ChatMessage({
  message,
  role,
  sender = 'assistant',
  content,
  text,
  timestamp,
  status = 'sent',
  isDemo = false,
  isChatLoading = false,
  onActionPrompt,
  onRetry,
  showAudioControls = false,
  audioEntry,
  isActiveAudio = false,
  playbackState,
  playbackError,
  onPlayAudio,
  onPauseAudio,
  onResumeAudio,
  onStopAudio,
  onReplayAudio,
  children,
}) {
  const resolvedRole = role ?? sender;
  const isAssistant = resolvedRole === 'assistant';
  const messageText = content ?? text ?? '';
  const isFailed = status === 'failed';
  const isSending = status === 'sending';
  const shouldRenderAudio =
    isAssistant && !children && (showAudioControls || Boolean(audioEntry));

  return (
    <div
      className={`ss-message ${
        isAssistant ? 'ss-message--assistant' : 'ss-message--user'
      } ${isFailed ? 'ss-message--failed' : ''}`}
    >
      {isAssistant && (
        <div className="ss-message__avatar" aria-hidden="true">
          <AssistantEmblemIcon className="ss-message__avatar-icon" />
        </div>
      )}

      <div className="ss-message__content">
        <div
          className={`ss-bubble ${
            isAssistant ? 'ss-bubble--assistant' : 'ss-bubble--user'
          } ${isFailed ? 'ss-bubble--failed' : ''}`}
        >
          {children || <p className="ss-bubble__text">{messageText}</p>}

          {isAssistant && !children && message?.structuredData && (
            <SchemeResponseCards
              structuredData={message.structuredData}
              disabled={isChatLoading}
              onActionPrompt={onActionPrompt}
            />
          )}

          {shouldRenderAudio && (
            <AudioPlaybackControls
              message={message}
              audioEntry={audioEntry}
              isActiveMessage={isActiveAudio}
              playbackState={playbackState}
              playbackError={playbackError}
              onPlay={onPlayAudio}
              onPause={onPauseAudio}
              onResume={onResumeAudio}
              onStop={onStopAudio}
              onReplay={onReplayAudio}
            />
          )}
        </div>

        <div className="ss-message__meta">
          {isSending && <span className="ss-message__status">Sending...</span>}
          {!isSending && !isFailed && timestamp && (
            <span className="ss-message__time">
              {timestamp}
              {isAssistant && isDemo ? ' · Demo' : ''}
            </span>
          )}
          {isFailed && (
            <span className="ss-message__error-row">
              <span className="ss-message__error-text">Failed to send</span>
              {typeof onRetry === 'function' && (
                <button
                  type="button"
                  className="ss-message__retry-btn"
                  onClick={onRetry}
                >
                  Retry
                </button>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
