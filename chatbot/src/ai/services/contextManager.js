import {
  CONVERSATION_STATES,
  DEFAULT_CONVERSATION_HISTORY_LIMIT,
  FOLLOW_UP_FIELD_ORDER,
  INTENTS,
} from '../config/aiConfig.js';
import {
  createEmptyCitizenProfile,
  mergeCitizenProfile,
} from './profileExtractionService.js';

function isFieldPopulated(profile, field) {
  switch (field) {
    case 'occupation':
      return Boolean(profile.occupation?.type);
    case 'state':
      return Boolean(profile.personalInformation?.state);
    case 'age':
      return (
        profile.personalInformation?.age !== null &&
        profile.personalInformation?.age !== undefined
      );
    case 'annualIncome':
      return (
        profile.economicInformation?.annualIncome !== null &&
        profile.economicInformation?.annualIncome !== undefined
      );
    default:
      return false;
  }
}

/**
 * Determines which fields are still missing for the current conversational intent,
 * excluding fields already answered or explicitly skipped by the citizen.
 */
export function computeMissingFields(intent, profile, skippedFields = []) {
  const skipped = new Set(skippedFields);
  const relevantFields =
    intent === INTENTS.ELIGIBILITY_QUERY || intent === INTENTS.SCHEME_DISCOVERY
      ? ['occupation', 'state', 'age']
      : intent === INTENTS.CITIZEN_PROFILE
        ? FOLLOW_UP_FIELD_ORDER
        : [];

  return relevantFields.filter(
    (field) => !isFieldPopulated(profile, field) && !skipped.has(field)
  );
}

/**
 * Creates an in-memory conversation context manager for a Scheme Sahayak session.
 * Never persists sensitive citizen data in localStorage or sessionStorage.
 */
export function createContextManager({
  conversationId = null,
  initialLanguage = 'en',
  historyLimit = DEFAULT_CONVERSATION_HISTORY_LIMIT,
} = {}) {
  let state = {
    conversationId: conversationId ?? `conv-${Date.now()}`,
    language: initialLanguage,
    currentIntent: null,
    lastTopic: null,
    citizenProfile: createEmptyCitizenProfile(),
    pendingFollowUp: null,
    awaitingConsent: false,
    pendingConsentUpdates: null,
    skippedFields: [],
    answeredFields: [],
    previousAssistantResponses: [],
    selectedScheme: null,
    lastSearchResults: [],
    lastSearchKey: null,
    conversationState: CONVERSATION_STATES.ACTIVE,
    historyLimit,
  };

  function getSnapshot() {
    return {
      ...state,
      citizenProfile: {
        ...state.citizenProfile,
        personalInformation: { ...state.citizenProfile.personalInformation },
        occupation: { ...state.citizenProfile.occupation },
        economicInformation: { ...state.citizenProfile.economicInformation },
        socialInformation: { ...state.citizenProfile.socialInformation },
        interests: [...state.citizenProfile.interests],
        consent: { ...state.citizenProfile.consent },
        missingFields: [...state.citizenProfile.missingFields],
      },
      skippedFields: [...state.skippedFields],
      answeredFields: [...state.answeredFields],
      previousAssistantResponses: [...state.previousAssistantResponses],
      lastSearchResults: [...state.lastSearchResults],
      selectedScheme: state.selectedScheme ? { ...state.selectedScheme } : null,
    };
  }

  function updateLanguage(nextLanguage) {
    if (nextLanguage) {
      state = { ...state, language: nextLanguage };
    }
  }

  function setIntent(intent, topic = null) {
    state = {
      ...state,
      currentIntent: intent,
      lastTopic: topic ?? state.lastTopic,
    };
  }

  function setSelectedScheme(scheme) {
    state = {
      ...state,
      selectedScheme: scheme ? { id: scheme.id, name: scheme.name } : null,
    };
  }

  function setSearchResults(items = [], searchKey = null) {
    state = {
      ...state,
      lastSearchResults: Array.isArray(items) ? items : [],
      lastSearchKey: searchKey,
      selectedScheme:
        items.length === 1
          ? { id: items[0].id, name: items[0].name }
          : state.selectedScheme,
    };
  }

  function requestProfileConsent(pendingUpdates) {
    state = {
      ...state,
      awaitingConsent: true,
      pendingConsentUpdates: pendingUpdates,
      citizenProfile: mergeCitizenProfile(state.citizenProfile, {
        consent: { ...state.citizenProfile.consent, asked: true },
      }),
      conversationState: CONVERSATION_STATES.AWAITING_CONSENT,
    };
  }

  function resolveConsent(accepted) {
    const pendingUpdates = state.pendingConsentUpdates;
    const nextProfile = mergeCitizenProfile(state.citizenProfile, {
      ...(accepted && pendingUpdates ? pendingUpdates : {}),
      consent: {
        asked: true,
        profileCollectionAccepted: Boolean(accepted),
      },
    });

    const missing = computeMissingFields(
      state.currentIntent ?? INTENTS.SCHEME_DISCOVERY,
      nextProfile,
      state.skippedFields
    );
    nextProfile.missingFields = missing;

    state = {
      ...state,
      awaitingConsent: false,
      pendingConsentUpdates: null,
      citizenProfile: nextProfile,
      conversationState: accepted
        ? CONVERSATION_STATES.COLLECTING_PROFILE
        : CONVERSATION_STATES.ACTIVE,
    };

    return nextProfile;
  }

  function applyProfileUpdates(updates = {}, fieldNames = []) {
    const nextAnswered = Array.from(
      new Set([...state.answeredFields, ...fieldNames])
    );
    const nextSkipped = state.skippedFields.filter(
      (field) => !fieldNames.includes(field)
    );
    const merged = mergeCitizenProfile(state.citizenProfile, updates);
    merged.missingFields = computeMissingFields(
      state.currentIntent ?? INTENTS.SCHEME_DISCOVERY,
      merged,
      nextSkipped
    );

    state = {
      ...state,
      citizenProfile: merged,
      answeredFields: nextAnswered,
      skippedFields: nextSkipped,
    };
    return merged;
  }

  function markFieldSkipped(field) {
    if (!field) {
      return;
    }
    const nextSkipped = Array.from(new Set([...state.skippedFields, field]));
    const missing = computeMissingFields(
      state.currentIntent ?? INTENTS.SCHEME_DISCOVERY,
      state.citizenProfile,
      nextSkipped
    );
    state = {
      ...state,
      skippedFields: nextSkipped,
      pendingFollowUp: null,
      citizenProfile: {
        ...state.citizenProfile,
        missingFields: missing,
      },
    };
  }

  function setPendingFollowUp(followUp) {
    state = {
      ...state,
      pendingFollowUp: followUp,
      conversationState: followUp
        ? CONVERSATION_STATES.COLLECTING_PROFILE
        : state.conversationState,
    };
  }

  function recordAssistantResponse({ message, conversationState }) {
    const trimmedHistory = [
      ...state.previousAssistantResponses,
      message,
    ].slice(-state.historyLimit);

    state = {
      ...state,
      previousAssistantResponses: trimmedHistory,
      conversationState: conversationState ?? state.conversationState,
    };
  }

  function trimHistoryForProvider(messages = []) {
    if (!Array.isArray(messages) || messages.length === 0) {
      return [];
    }
    return messages.slice(-state.historyLimit).map((item) => ({
      role: item.role ?? (item.sender === 'user' ? 'user' : 'assistant'),
      content: item.content ?? item.text ?? '',
      timestamp: item.timestamp ?? null,
    }));
  }

  function resetContext(nextLanguage = initialLanguage) {
    state = {
      conversationId: conversationId ?? `conv-${Date.now()}`,
      language: nextLanguage,
      currentIntent: null,
      lastTopic: null,
      citizenProfile: createEmptyCitizenProfile(),
      pendingFollowUp: null,
      awaitingConsent: false,
      pendingConsentUpdates: null,
      skippedFields: [],
      answeredFields: [],
      previousAssistantResponses: [],
      selectedScheme: null,
      lastSearchResults: [],
      lastSearchKey: null,
      conversationState: CONVERSATION_STATES.ACTIVE,
      historyLimit,
    };
  }

  return {
    getSnapshot,
    updateLanguage,
    setIntent,
    setSelectedScheme,
    setSearchResults,
    requestProfileConsent,
    resolveConsent,
    applyProfileUpdates,
    markFieldSkipped,
    setPendingFollowUp,
    recordAssistantResponse,
    trimHistoryForProvider,
    resetContext,
  };
}
