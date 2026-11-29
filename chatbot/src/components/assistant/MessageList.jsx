import { useEffect, useRef } from 'react';
import { WelcomeMessage } from './WelcomeMessage';
import { SuggestedPrompts } from './SuggestedPrompts';
import { ChatMessage } from './ChatMessage';
import { TypingIndicator } from './TypingIndicator';

/**
 * Scrollable conversation area.
 * Renders the welcome message, initial suggested prompts (when empty),
 * message bubbles with optional audio playback controls, typing indicator,
 * and recoverable error feedback.
 */
export function MessageList({
  messages,
  isLoading = false,
  error = null,
  voiceResponseEnabled = false,
  audioPlayback = null,
  onSelectPrompt,
  onRetryMessage,
  onDismissError,
}) {
  const bottomRef = useRef(null);
  const hasMessages = messages.length > 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isLoading, error]);

  return (
    <div
      className="ss-message-list"
      role="log"
      aria-live="polite"
      aria-label="Conversation messages"
    >
      <WelcomeMessage />

      {!hasMessages && (
        <div className="ss-empty-state">
          <SuggestedPrompts
            disabled={isLoading}
            onSelectPrompt={onSelectPrompt}
          />
          <p className="ss-empty-state__hint">
            Tap a topic above or type a message below to start chatting.
          </p>
        </div>
      )}

      {hasMessages && (
        <div className="ss-messages-thread">
          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              role={message.role}
              sender={message.sender}
              content={message.content}
              text={message.text}
              timestamp={message.displayTime ?? message.timestamp}
              status={message.status}
              isDemo={message.isDemo}
              isChatLoading={isLoading}
              onActionPrompt={onSelectPrompt}
              showAudioControls={voiceResponseEnabled}
              audioEntry={audioPlayback?.audioByMessageId?.[message.id]}
              isActiveAudio={audioPlayback?.activeMessageId === message.id}
              playbackState={audioPlayback?.playbackState}
              playbackError={audioPlayback?.playbackErrorByMessageId?.[message.id]}
              onPlayAudio={audioPlayback?.playMessage}
              onPauseAudio={audioPlayback?.pausePlayback}
              onResumeAudio={audioPlayback?.resumePlayback}
              onStopAudio={audioPlayback?.stopPlayback}
              onReplayAudio={audioPlayback?.replayMessage}
              onRetry={
                message.status === 'failed'
                  ? () => onRetryMessage?.(message.id)
                  : undefined
              }
            />
          ))}
        </div>
      )}

      {isLoading && <TypingIndicator />}

      {error && (
        <div className="ss-error-banner" role="alert">
          <p className="ss-error-banner__text">{error.message}</p>
          <div className="ss-error-banner__actions">
            {error.failedMessageId && typeof onRetryMessage === 'function' && (
              <button
                type="button"
                className="ss-error-banner__btn ss-error-banner__btn--primary"
                onClick={() => onRetryMessage(error.failedMessageId)}
                disabled={isLoading}
              >
                Retry
              </button>
            )}
            {typeof onDismissError === 'function' && (
              <button
                type="button"
                className="ss-error-banner__btn"
                onClick={onDismissError}
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}

      <div ref={bottomRef} aria-hidden="true" />
    </div>
  );
}
