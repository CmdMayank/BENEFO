/**
 * Central public entry point for the Scheme Sahayak assistant widget.
 * Host applications can import the full widget, hooks, voice components, AI engine, or service contracts.
 */
export {
  SchemeSahayakWidget,
  SchemeSahayakWidget as default,
  AssistantLauncher,
  ChatWindow,
  ChatHeader,
  WelcomeMessage,
  SuggestedPrompts,
  MessageList,
  ChatMessage,
  SchemeResponseCards,
  AudioPlaybackControls,
  TypingIndicator,
  MessageInput,
} from './components/assistant';

export { VoiceInputPanel } from './voice/VoiceInputPanel';
export { NativeRecorderPanel } from './voice/NativeRecorderPanel';
export { WisprFlowGuide } from './voice/WisprFlowGuide';
export { VoiceSettings } from './voice/VoiceSettings';
export {
  VOICE_INPUT_MODES,
  DEFAULT_MAX_RECORDING_DURATION_MS,
  DEFAULT_ASR_TIMEOUT_MS,
  DEFAULT_SUPPORTED_ASR_LANGUAGES,
  WISPR_FLOW_CONFIG,
  detectClientPlatform,
} from './voice/voiceInputConfig';

export { useChat } from './hooks/useChat';
export { useChatWidget } from './hooks/useChatWidget';
export { useVoiceInput } from './hooks/useVoiceInput';
export { useNativeRecorder, RECORDER_STATES } from './hooks/useNativeRecorder';
export { useVoiceSettings } from './hooks/useVoiceSettings';
export { useAudioPlayback, AUDIO_RESOURCE_STATES } from './hooks/useAudioPlayback';

export {
  AI_PROVIDERS,
  DEFAULT_AI_ENDPOINT_PATH,
  DEFAULT_AI_TIMEOUT_MS,
  DEFAULT_CONVERSATION_HISTORY_LIMIT,
  SUPPORTED_CONVERSATION_LANGUAGES,
  INTENTS,
  CONVERSATION_STATES,
  FOLLOW_UP_FIELD_ORDER,
  AI_DEMO_NOTICE,
} from './ai/config/aiConfig';
export {
  sanitizeUntrustedInput,
  normalizeLanguageCode,
  detectMessageLanguage,
  isSkipReply,
  isConsentAccepted,
  isConsentDeclined,
  hasCorrectionIntent,
  containsForbiddenSensitiveInput,
} from './ai/utils/conversationUtils';
export {
  sanitizeAiProfileUpdates,
  normalizeAiResponse,
} from './ai/utils/responseNormalizer';
export { detectIntent } from './ai/services/intentDetectionService';
export {
  createEmptyCitizenProfile,
  extractProfileUpdates,
  mergeCitizenProfile,
} from './ai/services/profileExtractionService';
export {
  computeMissingFields,
  createContextManager,
} from './ai/services/contextManager';
export { createGeminiAdapter } from './ai/services/geminiAdapter';
export { createAiProvider } from './ai/services/aiProvider';
export { createConversationEngine } from './ai/services/conversationEngine';

export {
  INPUT_SOURCES,
  MESSAGE_ROLES,
  MESSAGE_STATUSES,
  CONVERSATION_STATUS,
  formatMessageTime,
  createMessage,
  normalizeUserInput,
  createConversationRequest,
  normalizeConversationResponse,
} from './services/messageContracts';

export {
  createConversationService,
  createPreviewConversationService,
} from './services/conversationService';

export {
  MOCK_CHAT_CONFIG,
  sendMessageToAssistant,
  createMockChatService,
} from './services/mockChatService';

export {
  ASR_STATUS,
  normalizeAsrResponse,
  createAsrAdapter,
} from './services/asrAdapter';

export {
  DEFAULT_TRANSCRIPTION_PATH,
  DEFAULT_BHASHINI_ASR_PATH,
  SUPPORTED_BHASHINI_ASR_LANGUAGES,
  resolveBhashiniLanguageCode,
  buildBhashiniAsrRequest,
  createBhashiniAsrAdapter,
} from './services/bhashiniAdapter';

export {
  DEFAULT_TTS_PATH,
  DEFAULT_TTS_TIMEOUT_MS,
  SUPPORTED_BHASHINI_TTS_LANGUAGES,
  TTS_STATUS,
  resolveTtsLanguageCode,
  normalizeTtsResponse,
  createBhashiniTtsAdapter,
} from './services/bhashiniTtsAdapter';

export {
  PLAYBACK_STATES,
  createAudioPlaybackService,
} from './services/audioPlaybackService';

export {
  checkMediaRecorderSupport,
  selectSupportedAudioMimeType,
  formatRecordingDuration,
  mapRecorderError,
} from './services/audioRecorderService';

export {
  checkVoiceCapabilities,
  createVoiceService,
  createPreviewVoiceService,
} from './services/voiceService';

export {
  DATA_PROVIDERS,
  DATA_SOURCE_FLAGS,
  DEFAULT_API_TIMEOUT_MS,
  resolveDataProviderConfig,
  normalizeApiError,
  createApiClient,
} from './services/apiClient';
export { MOCK_SCHEME_CATALOG } from './services/mockSchemeCatalog';
export {
  DEFAULT_CITIZEN_PROFILE_PATH,
  normalizeCitizenProfileResponse,
  createCitizenProfileService,
} from './services/citizenProfileService';
export {
  DEFAULT_SCHEME_SEARCH_PATH,
  normalizeSchemeSummary,
  createSchemeSearchService,
} from './services/schemeSearchService';
export {
  DEFAULT_SCHEME_DETAILS_PATH,
  normalizeSchemeDetails,
  createSchemeDetailsService,
} from './services/schemeDetailsService';
export {
  DEFAULT_ELIGIBILITY_PATH,
  ELIGIBILITY_STATUSES,
  buildEligibilityProfilePayload,
  normalizeEligibilityResponse,
  createEligibilityService,
} from './services/eligibilityService';
export {
  DEFAULT_DOCUMENTS_BASE_PATH,
  normalizeDocumentsResponse,
  createDocumentInfoService,
} from './services/documentInfoService';
