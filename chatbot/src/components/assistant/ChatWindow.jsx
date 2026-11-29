import { useEffect, useRef } from 'react';
import { ChatHeader } from './ChatHeader';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { VoiceInputPanel } from '../../voice/VoiceInputPanel';

/**
 * Expandable floating chatbot panel anchored above the launcher.
 */
export function ChatWindow({
  isOpen,
  inputValue,
  messages,
  isLoading = false,
  error = null,
  uiNotice,
  activeLanguage = 'en',
  showLanguageSelector = false,
  onLanguageChange,
  isRecording = false,
  isDictating = false,
  dictationText = '',
  isVoiceGuideOpen = false,
  recorder,
  voiceSettings,
  audioPlayback,
  onClose,
  onInputChange,
  onSelectPrompt,
  onSendMessage,
  onRetryMessage,
  onDismissError,
  onMicClick,
  onConfirmDictation,
  onCancelDictation,
  onCloseVoiceGuide,
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    inputRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (isVoiceGuideOpen) {
          onCloseVoiceGuide?.();
          inputRef.current?.focus();
        } else {
          onClose?.();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isVoiceGuideOpen, onClose, onCloseVoiceGuide]);

  const handlePromptSelect = (promptText) => {
    onSelectPrompt?.(promptText);
    inputRef.current?.focus();
  };

  const handleFocusInputForDictation = () => {
    onCloseVoiceGuide?.();
    inputRef.current?.focus();
  };

  if (!isOpen) {
    return null;
  }

  return (
    <section
      id="scheme-sahayak-chat-window"
      className="ss-window"
      role="dialog"
      aria-label="BENEFO Assistant"
    >
      <ChatHeader
        onClose={onClose}
        activeLanguage={activeLanguage}
        showLanguageSelector={showLanguageSelector}
        onLanguageChange={onLanguageChange}
      />
      <MessageList
        messages={messages}
        isLoading={isLoading}
        error={error}
        voiceResponseEnabled={Boolean(voiceSettings?.voiceResponseEnabled)}
        audioPlayback={audioPlayback}
        onSelectPrompt={handlePromptSelect}
        onRetryMessage={onRetryMessage}
        onDismissError={onDismissError}
      />
      <VoiceInputPanel
        isOpen={isVoiceGuideOpen}
        language={activeLanguage}
        recorder={recorder}
        voiceSettings={voiceSettings}
        isTtsConfigured={Boolean(audioPlayback?.isTtsConfigured)}
        onClose={onCloseVoiceGuide}
        onFocusInput={handleFocusInputForDictation}
      />
      <MessageInput
        inputRef={inputRef}
        value={inputValue}
        isLoading={isLoading}
        isRecording={isRecording}
        isDictating={isDictating}
        dictationText={dictationText}
        isVoiceGuideOpen={isVoiceGuideOpen}
        uiNotice={isVoiceGuideOpen ? '' : uiNotice}
        onChange={onInputChange}
        onSubmit={onSendMessage}
        onMicClick={onMicClick}
        onConfirmDictation={onConfirmDictation}
        onCancelDictation={onCancelDictation}
      />
    </section>
  );
}
