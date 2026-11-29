import { useEffect, useRef, useImperativeHandle } from 'react';
import { MicrophoneIcon, SendIcon } from './AssistantIcons';

/**
 * Message composer containing a multiline-capable controlled text input,
 * voice options toggle button (Native Mic / Wispr Flow), and send button.
 */
export function MessageInput({
  inputRef,
  value,
  isLoading = false,
  isRecording = false,
  isDictating = false,
  dictationText = '',
  isVoiceGuideOpen = false,
  uiNotice,
  onChange,
  onSubmit,
  onMicClick,
  onConfirmDictation,
  onCancelDictation,
}) {
  const textareaRef = useRef(null);
  const hasText = value.trim().length > 0;
  const isSendDisabled = !hasText || isLoading;

  useImperativeHandle(inputRef, () => ({
    focus: () => textareaRef.current?.focus(),
  }));

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) {
      return;
    }
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  }, [value]);

  const handleFormSubmit = (event) => {
    event.preventDefault();
    if (isLoading) {
      return;
    }
    onSubmit?.();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing) {
      event.preventDefault();
      if (!isLoading) {
        onSubmit?.();
      }
    }
  };

  return (
    <div className="ss-composer-wrap">
      {uiNotice && (
        <p className="ss-composer__notice" role="status" aria-live="polite">
          {uiNotice}
        </p>
      )}

      {isDictating ? (
        <div className="ss-dictation" role="region" aria-label="Voice dictation active">
          <div className="ss-dictation__text" aria-live="polite">
            {dictationText || 'Listening...'}
          </div>

          <div className="ss-dictation__controls">
            <div className="ss-dictation__waves" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>

            <button
              type="button"
              className="ss-dictation__btn ss-dictation__btn--cancel"
              onClick={onCancelDictation}
              aria-label="Cancel voice dictation"
              title="Cancel"
            >
              ✕
            </button>

            <button
              type="button"
              className="ss-dictation__btn ss-dictation__btn--confirm"
              onClick={onConfirmDictation}
              aria-label="Done dictating"
              title="Done"
            >
              ✓
            </button>
          </div>
        </div>
      ) : (
        <form className="ss-composer" onSubmit={handleFormSubmit} noValidate>
          <label htmlFor="ss-message-input" className="ss-sr-only">
            Type your message or use voice input
          </label>
          <textarea
            ref={textareaRef}
            id="ss-message-input"
            rows={1}
            className="ss-composer__input ss-composer__textarea"
            value={value}
            onChange={(event) => onChange?.(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message or use voice input..."
            autoComplete="off"
            aria-busy={isLoading}
          />

          <div className="ss-composer__actions">
            <button
              type="button"
              className={`ss-composer__mic-btn ${
                isVoiceGuideOpen ? 'ss-composer__mic-btn--active' : ''
              } ${isRecording ? 'ss-composer__mic-btn--recording' : ''}`}
              onClick={onMicClick}
              aria-label={
                isRecording
                  ? 'Microphone recording active — open voice controls'
                  : 'Open voice input options (Native Mic or Wispr Flow)'
              }
              aria-expanded={isVoiceGuideOpen}
              aria-controls="ss-wispr-flow-guide"
              title="Voice input"
            >
              <MicrophoneIcon className="ss-composer__icon" />
            </button>

            <button
              type="submit"
              className="ss-composer__send-btn"
              aria-label={isLoading ? 'Sending message' : 'Send message'}
              title={isLoading ? 'Waiting for assistant response...' : 'Send message'}
              disabled={isSendDisabled}
            >
              <SendIcon className="ss-composer__icon" />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
