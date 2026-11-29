import { AssistantEmblemIcon } from './AssistantIcons';

/**
 * Animated typing indicator displayed while the assistant service is processing.
 */
export function TypingIndicator() {
  return (
    <div
      className="ss-message ss-message--assistant ss-typing"
      role="status"
      aria-live="polite"
      aria-label="BENEFO is typing"
    >
      <div className="ss-message__avatar" aria-hidden="true">
        <AssistantEmblemIcon className="ss-message__avatar-icon" />
      </div>

      <div className="ss-message__content">
        <div className="ss-bubble ss-bubble--assistant ss-typing__bubble">
          <div className="ss-typing__dots" aria-hidden="true">
            <span className="ss-typing__dot" />
            <span className="ss-typing__dot" />
            <span className="ss-typing__dot" />
          </div>
          <span className="ss-typing__label">BENEFO is typing...</span>
        </div>
      </div>
    </div>
  );
}
