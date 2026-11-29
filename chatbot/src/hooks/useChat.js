import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  INPUT_SOURCES,
  MESSAGE_STATUSES,
  normalizeUserInput,
  createConversationRequest,
} from '../services/messageContracts.js';
import { createConversationService } from '../services/conversationService.js';
import { createEmptyCitizenProfile } from '../ai/services/profileExtractionService.js';
import { CONVERSATION_STATES } from '../ai/config/aiConfig.js';

/**
 * Dedicated conversation state hook for Scheme Sahayak.
 * Manages messages, draft input, loading/typing state, error/retry state,
 * citizen profile extraction context, and normalized submission for text and voice.
 */
export function useChat({
  config = {},
  conversationService: customService = null,
  phase7Services = null,
  onMessageSent,
  onAssistantMessage,
  onProfileUpdate,
  onNotice,
} = {}) {
  const {
    apiBaseUrl,
    aiProvider,
    aiEndpoint,
    enableBackendAi = false,
    aiTimeoutMs,
    historyLimit,
    dataProvider,
    useMockData,
    userId = null,
    sessionId = null,
    initialLanguage = 'en',
    getAccessToken,
    authContext = null,
  } = config;

  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeLanguage, setActiveLanguage] = useState(initialLanguage);
  const [citizenProfile, setCitizenProfile] = useState(() =>
    createEmptyCitizenProfile()
  );
  const [currentIntent, setCurrentIntent] = useState(null);
  const [conversationState, setConversationState] = useState(
    CONVERSATION_STATES.ACTIVE
  );

  // Synchronous guard against double-clicks or rapid Enter presses in the same render frame.
  const isSendingRef = useRef(false);
  const messagesRef = useRef(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const service = useMemo(() => {
    if (customService && typeof customService.sendMessage === 'function') {
      return customService;
    }
    return createConversationService({
      apiBaseUrl,
      aiProvider,
      aiEndpoint,
      enableBackendAi,
      aiTimeoutMs,
      historyLimit,
      dataProvider,
      useMockData,
      initialLanguage,
      sessionId,
      getAccessToken,
      services: phase7Services,
    });
  }, [
    customService,
    apiBaseUrl,
    aiProvider,
    aiEndpoint,
    enableBackendAi,
    aiTimeoutMs,
    historyLimit,
    dataProvider,
    useMockData,
    initialLanguage,
    sessionId,
    getAccessToken,
    phase7Services,
  ]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const resetConversation = useCallback(() => {
    isSendingRef.current = false;
    setMessages([]);
    setInputValue('');
    setIsLoading(false);
    setError(null);
    setCurrentIntent(null);
    setConversationState(CONVERSATION_STATES.ACTIVE);
    setCitizenProfile(createEmptyCitizenProfile());
    if (typeof service.resetConversation === 'function') {
      service.resetConversation(activeLanguage);
    }
    onNotice?.('');
  }, [service, activeLanguage, onNotice]);

  const dispatchToAssistant = useCallback(
    async (userMessage, priorHistory) => {
      const request = createConversationRequest({
        normalizedInput: userMessage,
        history: priorHistory,
        config: {
          sessionId,
          userId,
          initialLanguage: activeLanguage,
        },
      });

      try {
        const response = await service.sendMessage(request, {
          getAccessToken,
          authContext,
        });

        setMessages((prev) => {
          const updated = prev.map((msg) =>
            msg.id === userMessage.id
              ? { ...msg, status: MESSAGE_STATUSES.SENT }
              : msg
          );
          return response?.replyMessage
            ? [...updated, response.replyMessage]
            : updated;
        });

        if (response?.replyMessage) {
          onAssistantMessage?.(response.replyMessage);
        }

        if (response?.contextSnapshot) {
          setCitizenProfile(response.contextSnapshot.citizenProfile);
          setCurrentIntent(response.contextSnapshot.currentIntent);
          setConversationState(response.contextSnapshot.conversationState);
          onProfileUpdate?.(response.contextSnapshot.citizenProfile);
        } else if (response?.aiMeta) {
          if (response.aiMeta.intent) {
            setCurrentIntent(response.aiMeta.intent);
          }
          if (response.aiMeta.conversationState) {
            setConversationState(response.aiMeta.conversationState);
          }
        }

        if (response?.notice) {
          onNotice?.(response.notice);
        }

        return response;
      } catch (err) {
        const errorMessage =
          err instanceof Error && err.message
            ? err.message
            : 'Message could not be sent. Please try again.';

        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === userMessage.id
              ? { ...msg, status: MESSAGE_STATUSES.FAILED }
              : msg
          )
        );
        setError({
          message: errorMessage,
          failedMessageId: userMessage.id,
        });
        return null;
      } finally {
        isSendingRef.current = false;
        setIsLoading(false);
      }
    },
    [
      sessionId,
      userId,
      activeLanguage,
      service,
      getAccessToken,
      authContext,
      onAssistantMessage,
      onProfileUpdate,
      onNotice,
    ]
  );

  /**
   * Shared message sender used by typed text, suggested prompts, and voice transcripts.
   */
  const sendMessage = useCallback(
    async (rawText = inputValue, options = {}) => {
      if (isSendingRef.current || isLoading) {
        return null;
      }

      const {
        inputType = INPUT_SOURCES.TEXT,
        metadata = {},
        clearInput = true,
      } = options;

      const normalized = normalizeUserInput({
        text: rawText,
        inputType,
        language: activeLanguage,
        userId,
        sessionId,
        status: MESSAGE_STATUSES.SENDING,
        metadata,
      });

      if (!normalized) {
        return null;
      }

      const priorHistory = messagesRef.current;

      isSendingRef.current = true;
      setIsLoading(true);
      setError(null);
      if (clearInput) {
        setInputValue('');
      }

      setMessages((prev) => [...prev, normalized]);
      onMessageSent?.(normalized);

      return dispatchToAssistant(normalized, priorHistory);
    },
    [
      inputValue,
      isLoading,
      activeLanguage,
      userId,
      sessionId,
      onMessageSent,
      dispatchToAssistant,
    ]
  );

  /**
   * Retries a failed message without duplicating it in the conversation thread.
   */
  const retryMessage = useCallback(
    async (messageId) => {
      if (isSendingRef.current || isLoading) {
        return null;
      }

      const targetId = messageId ?? error?.failedMessageId;
      if (!targetId) {
        return null;
      }

      const currentMessages = messagesRef.current;
      const targetIndex = currentMessages.findIndex((msg) => msg.id === targetId);
      if (targetIndex === -1) {
        return null;
      }

      const failedMessage = currentMessages[targetIndex];
      const retryingMessage = {
        ...failedMessage,
        status: MESSAGE_STATUSES.SENDING,
      };
      const priorHistory = currentMessages.slice(0, targetIndex);

      isSendingRef.current = true;
      setIsLoading(true);
      setError(null);
      setMessages((prev) =>
        prev.map((msg) => (msg.id === targetId ? retryingMessage : msg))
      );

      return dispatchToAssistant(retryingMessage, priorHistory);
    },
    [isLoading, error, dispatchToAssistant]
  );

  return {
    messages,
    inputValue,
    setInputValue,
    isLoading,
    error,
    activeLanguage,
    setActiveLanguage,
    citizenProfile,
    currentIntent,
    conversationState,
    aiProvider: service.provider ?? aiProvider ?? 'mock',
    sendMessage,
    retryMessage,
    resetConversation,
    clearError,
  };
}
