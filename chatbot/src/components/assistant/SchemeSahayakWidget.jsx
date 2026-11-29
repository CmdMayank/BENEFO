import { useChatWidget } from '../../hooks/useChatWidget';
import { AssistantLauncher } from './AssistantLauncher';
import { ChatWindow } from './ChatWindow';
import '../../styles/assistant.css';

/**
 * Self-contained, reusable Scheme Sahayak assistant widget.
 * Designed as an isolated mount point for embedding into the main Scheme Sahayak React app.
 */
export function SchemeSahayakWidget({
  apiBaseUrl,
  aiProvider,
  aiEndpoint,
  enableBackendAi = false,
  aiTimeoutMs,
  historyLimit,
  dataProvider,
  useMockData,
  transcriptionEndpoint,
  enableBackendAsr = false,
  ttsEndpoint,
  enableBackendTts = false,
  ttsTimeoutMs,
  userId,
  sessionId,
  initialLanguage,
  preferredLanguage,
  initialAsrLanguage,
  initialTtsLanguage,
  supportedAsrLanguages,
  supportedTtsLanguages,
  voiceResponseConfig,
  maxRecordingDurationMs,
  asrTimeoutMs,
  getAccessToken,
  authContext = null,
  services = null,
  defaultOpen = false,
  autoSendVoiceTranscript = false,
  inlineDictation = false,
  showLanguageSelector = false,
  zIndex,
  onOpen,
  onClose,
  onOpenChange,
  onMessageSent,
  onProfileUpdate,
}) {
  const resolvedLanguage = initialLanguage ?? preferredLanguage ?? 'en';

  const {
    isOpen,
    inputValue,
    messages,
    isLoading,
    error,
    uiNotice,
    activeLanguage,
    isListening,
    isDictating,
    dictationText,
    isVoiceGuideOpen,
    recorder,
    voiceSettings,
    audioPlayback,
    setActiveLanguage,
    closeChat,
    toggleChat,
    closeVoiceGuide,
    handleInputChange,
    handlePromptSelect,
    handleSendMessage,
    handleRetryMessage,
    clearError,
    handleMicClick,
    confirmDictation,
    cancelDictation,
  } = useChatWidget({
    defaultOpen,
    autoSendVoiceTranscript,
    inlineDictation,
    onOpen,
    onClose,
    onOpenChange,
    onMessageSent,
    onProfileUpdate,
    config: {
      apiBaseUrl,
      aiProvider,
      aiEndpoint,
      enableBackendAi,
      aiTimeoutMs,
      historyLimit,
      dataProvider,
      useMockData,
      transcriptionEndpoint,
      enableBackendAsr,
      ttsEndpoint,
      enableBackendTts,
      ttsTimeoutMs,
      userId,
      sessionId,
      initialLanguage: resolvedLanguage,
      initialAsrLanguage,
      initialTtsLanguage,
      supportedAsrLanguages,
      supportedTtsLanguages,
      voiceResponseConfig,
      maxRecordingDurationMs,
      asrTimeoutMs,
      getAccessToken,
      authContext,
    },
    services,
  });

  return (
    <div
      className="ss-widget"
      data-language={activeLanguage}
      style={typeof zIndex === 'number' ? { '--ss-z-index': zIndex } : undefined}
    >
      <ChatWindow
        isOpen={isOpen}
        inputValue={inputValue}
        messages={messages}
        isLoading={isLoading}
        error={error}
        uiNotice={uiNotice}
        activeLanguage={activeLanguage}
        showLanguageSelector={showLanguageSelector}
        onLanguageChange={setActiveLanguage}
        isRecording={isListening}
        isDictating={isDictating}
        dictationText={dictationText}
        isVoiceGuideOpen={isVoiceGuideOpen}
        recorder={recorder}
        voiceSettings={voiceSettings}
        audioPlayback={audioPlayback}
        onClose={closeChat}
        onInputChange={handleInputChange}
        onSelectPrompt={handlePromptSelect}
        onSendMessage={handleSendMessage}
        onRetryMessage={handleRetryMessage}
        onDismissError={clearError}
        onMicClick={handleMicClick}
        onConfirmDictation={confirmDictation}
        onCancelDictation={cancelDictation}
        onCloseVoiceGuide={closeVoiceGuide}
      />
      <AssistantLauncher isOpen={isOpen} onToggle={toggleChat} />
    </div>
  );
}

export default SchemeSahayakWidget;
