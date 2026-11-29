import {
  AI_DEMO_NOTICE,
  AI_PROVIDERS,
  CONVERSATION_STATES,
  INTENTS,
  SUPPORTED_CONVERSATION_LANGUAGES,
} from '../config/aiConfig.js';
import {
  detectMessageLanguage,
  isConsentAccepted,
  isConsentDeclined,
  isSkipReply,
  sanitizeUntrustedInput,
} from '../utils/conversationUtils.js';
import { detectIntent } from './intentDetectionService.js';
import { extractProfileUpdates } from './profileExtractionService.js';
import {
  computeMissingFields,
  createContextManager,
} from './contextManager.js';
import { createAiProvider } from './aiProvider.js';
import { normalizeAiResponse } from '../utils/responseNormalizer.js';
import { DATA_SOURCE_FLAGS } from '../../services/apiClient.js';
import { createCitizenProfileService } from '../../services/citizenProfileService.js';
import { createSchemeSearchService } from '../../services/schemeSearchService.js';
import { createSchemeDetailsService } from '../../services/schemeDetailsService.js';
import { createEligibilityService } from '../../services/eligibilityService.js';
import { createDocumentInfoService } from '../../services/documentInfoService.js';

const FOLLOW_UP_PROMPTS = {
  occupation: {
    en: 'What is your occupation (for example, farmer, student, worker, or business)? You can also say "skip".',
    hi: 'आपका व्यवसाय या काम क्या है (जैसे किसान, छात्र, मज़दूर, या व्यापारी)? आप चाहें तो "skip" कह सकते हैं।',
    hinglish:
      'Aapka occupation kya hai (jaise farmer, student, worker, ya business)? Aap chahein toh "skip" likh sakte hain.',
  },
  state: {
    en: 'Which state or union territory do you live in? (Or say "skip".)',
    hi: 'आप किस राज्य या केंद्र शासित प्रदेश में रहते हैं? (या "skip" कहें।)',
    hinglish:
      'Aap kis state mein rehte hain? (Ya aap "skip" bhi likh sakte hain.)',
  },
  age: {
    en: 'What is your age? (Optional — you can say "skip".)',
    hi: 'आपकी उम्र कितनी है? (वैकल्पिक — आप "skip" भी कह सकते हैं।)',
    hinglish: 'Aapki age kitni hai? (Optional hai — aap "skip" likh sakte hain.)',
  },
  annualIncome: {
    en: 'What is your approximate annual household income? (Optional — say "skip" to continue.)',
    hi: 'आपकी अनुमानित वार्षिक पारिवारिक आय कितनी है? (वैकल्पिक — आगे बढ़ने के लिए "skip" कहें।)',
    hinglish:
      'Aapki approximate annual income kitni hai? (Optional hai — aage badhne ke liye "skip" likh sakte hain.)',
  },
};

function pickLangText(language, variants) {
  return variants[language] ?? variants.en;
}

function summarizeCollectedProfile(profile, language) {
  const parts = [];
  if (profile.occupation?.type) {
    parts.push(`occupation: ${profile.occupation.type}`);
  }
  if (profile.personalInformation?.state) {
    parts.push(`state: ${profile.personalInformation.state}`);
  }
  if (profile.personalInformation?.age !== null) {
    parts.push(`age: ${profile.personalInformation.age}`);
  }
  if (profile.economicInformation?.annualIncome !== null) {
    parts.push(
      `annual income: ₹${profile.economicInformation.annualIncome.toLocaleString('en-IN')}`
    );
  }

  if (parts.length === 0) {
    return '';
  }

  if (language === SUPPORTED_CONVERSATION_LANGUAGES.HI) {
    return `नोट की गई जानकारी: ${parts.join(', ')}।`;
  }
  if (language === SUPPORTED_CONVERSATION_LANGUAGES.HINGLISH) {
    return `Abhi tak note ki gayi details: ${parts.join(', ')}.`;
  }
  return `Noted for this session: ${parts.join(', ')}.`;
}

function createFollowUpForField(field, language) {
  if (!field || !FOLLOW_UP_PROMPTS[field]) {
    return null;
  }
  return {
    field,
    question: pickLangText(language, FOLLOW_UP_PROMPTS[field]),
    optional: true,
  };
}

function extractSchemeQueryFilters(rawText, profile) {
  const text = rawText.toLowerCase();
  let category = '';
  let beneficiary = '';

  if (/\b(farmer|farmers|agriculture|kisan|kisaan|crop)\b|किसान/i.test(text)) {
    category = 'agriculture';
    beneficiary = 'farmer';
  } else if (/\b(scholarship|scholarships|student|students|education|fellowship)\b|छात्रवृत्ति/i.test(text)) {
    category = 'education';
    beneficiary = 'student';
  } else if (/\b(woman|women|mahila|girl)\b|महिला/i.test(text)) {
    category = 'women';
    beneficiary = 'woman';
  } else if (/\b(business|small business|msme|entrepreneur|startup|udyam)\b|व्यापार/i.test(text)) {
    category = 'business';
    beneficiary = 'business';
  } else if (/\b(housing|awas|home|house)\b|आवास/i.test(text)) {
    category = 'housing';
  } else if (/\b(senior citizen|pension|old age|elderly|retired)\b|पेंशन/i.test(text)) {
    category = 'pension';
    beneficiary = 'senior citizen';
  }

  const state = profile.personalInformation?.state ?? '';

  if (!category && !beneficiary && profile.occupation?.type) {
    beneficiary = profile.occupation.type;
  }

  const hasExplicitTarget = Boolean(
    category || beneficiary || state || /\b(for|in)\s+[a-z]{3,}/i.test(text)
  );

  return {
    hasExplicitTarget,
    params: {
      q: !category && !beneficiary ? rawText : '',
      category,
      beneficiary,
      state,
      page: 1,
      limit: 5,
    },
  };
}

function parseExplicitSchemeAction(rawText) {
  const detailsMatch = rawText.match(/^view details for\s+([a-z0-9_-]+)/i);
  if (detailsMatch) {
    return { action: 'DETAILS', schemeId: detailsMatch[1] };
  }

  const eligMatch = rawText.match(/^check eligibility for\s+([a-z0-9_-]+)/i);
  if (eligMatch) {
    return { action: 'ELIGIBILITY', schemeId: eligMatch[1] };
  }

  const docMatch = rawText.match(/^required documents for\s+([a-z0-9_-]+)/i);
  if (docMatch) {
    return { action: 'DOCUMENTS', schemeId: docMatch[1] };
  }

  return null;
}

function buildMockAssistantTurn({
  intent,
  language,
  snapshot,
  extraction,
  isSkip,
  consentOutcome,
}) {
  const profile = snapshot.citizenProfile;

  if (extraction.hasForbiddenSensitiveData) {
    return {
      message: pickLangText(language, {
        en: 'For your safety, please do not share Aadhaar numbers, passwords, OTPs, or bank credentials here. Tell me your state, occupation, or scheme interest instead.',
        hi: 'आपकी सुरक्षा के लिए कृपया आधार नंबर, पासवर्ड, ओटीपी या बैंक विवरण यहाँ साझा न करें। आप अपना राज्य, व्यवसाय या योजना का विषय बता सकते हैं।',
        hinglish:
          'Security ke liye kripya Aadhaar number, password, OTP, ya bank details yahan share na karein. Aap apna state, occupation, ya scheme category bata sakte hain.',
      }),
      intent,
      language,
      conversationState: CONVERSATION_STATES.CLARIFYING,
      followUpQuestion: snapshot.pendingFollowUp,
      provider: AI_PROVIDERS.MOCK,
    };
  }

  if (consentOutcome === 'asked') {
    const summary = summarizeCollectedProfile(
      {
        ...profile,
        occupation: {
          ...profile.occupation,
          ...(extraction.updates.occupation ?? {}),
        },
        personalInformation: {
          ...profile.personalInformation,
          ...(extraction.updates.personalInformation ?? {}),
        },
        economicInformation: {
          ...profile.economicInformation,
          ...(extraction.updates.economicInformation ?? {}),
        },
      },
      language
    );
    return {
      message: pickLangText(language, {
        en: `Before I note your profile details (${summary.replace(/^Noted for this session:\s*/i, '').replace(/\.$/, '')}) in memory for this session, may I save them to tailor follow-up questions? Reply "Yes" to allow or "Skip" to continue without saving.`,
        hi: 'इस सत्र में आपकी सहायता के लिए क्या मैं आपकी बताई गई जानकारी (जैसे व्यवसाय, राज्य या उम्र) अस्थायी रूप से नोट कर लूँ? अनुमति देने के लिए "हाँ" लिखें या बिना सेव किए आगे बढ़ने के लिए "Skip" लिखें।',
        hinglish:
          'Is session mein aapki madad ke liye kya main aapki share ki gayi profile details temporary memory mein note kar loon? Allow karne ke liye "Yes" ya "Haan" likhein, ya bina save kiye aage badhne ke liye "Skip" likhein.',
      }),
      intent: INTENTS.CITIZEN_PROFILE,
      language,
      conversationState: CONVERSATION_STATES.AWAITING_CONSENT,
      followUpQuestion: null,
      provider: AI_PROVIDERS.MOCK,
    };
  }

  if (consentOutcome === 'declined') {
    return {
      message: pickLangText(language, {
        en: 'No problem — I will not store your personal profile details. You can still ask about general scheme categories, required documents, or how applications work.',
        hi: 'कोई बात नहीं — मैं आपकी व्यक्तिगत जानकारी सेव नहीं करूँगा। आप फिर भी योजनाओं की श्रेणियों, आवश्यक दस्तावेज़ों या आवेदन प्रक्रिया के बारे में पूछ सकते हैं।',
        hinglish:
          'Koi baat nahi — main aapki personal profile details save nahi karunga. Aap phir bhi scheme categories, required documents, ya application process ke baare mein pooch sakte hain.',
      }),
      intent,
      language,
      conversationState: CONVERSATION_STATES.ACTIVE,
      followUpQuestion: null,
      provider: AI_PROVIDERS.MOCK,
    };
  }

  if (intent === INTENTS.GREETING) {
    return {
      message: pickLangText(language, {
        en: 'Namaste! 🙏 I am BENEFO. I can help you explore government scheme categories, prepare profile details, and understand required documents. What would you like help with today?',
        hi: 'नमस्ते! 🙏 मैं BENEFO हूँ। मैं आपको सरकारी योजनाओं की जानकारी, प्रोफ़ाइल तैयारी और आवश्यक दस्तावेज़ समझने में मदद कर सकता हूँ। बताइए, आपको किस सेवा में सहायता चाहिए?',
        hinglish:
          'Namaste! 🙏 Main BENEFO hoon. Main aapko government schemes, profile preparation, aur required documents samajhne mein madad kar sakta hoon. Aapko kis service ke baare mein madad chahiye?',
      }),
      intent: INTENTS.GREETING,
      language,
      conversationState: CONVERSATION_STATES.ACTIVE,
      followUpQuestion: null,
      provider: AI_PROVIDERS.MOCK,
    };
  }

  if (intent === INTENTS.DOCUMENT_REQUIREMENTS) {
    const contextNote = summarizeCollectedProfile(profile, language);
    return {
      message: pickLangText(language, {
        en: `Common documents for welfare schemes usually include proof of identity, address/domicile proof, bank account details, and category or income certificates where relevant. ${contextNote} Search for a scheme first to view its scheme-specific document checklist.`,
        hi: `सरकारी योजनाओं के लिए आमतौर पर पहचान पत्र, निवास प्रमाण पत्र, बैंक खाता विवरण और आवश्यकतानुसार आय या श्रेणी प्रमाण पत्र मांगे जाते हैं। ${contextNote} किसी विशेष योजना की दस्तावेज़ सूची देखने के लिए पहले योजना खोजें।`,
        hinglish: `Aksar government schemes ke liye identity proof, address/domicile proof, bank account details, aur zaroorat padne par income ya category certificates chahiye hote hain. ${contextNote} Scheme-specific checklist ke liye pehle scheme search karein.`,
      }).trim(),
      intent: INTENTS.DOCUMENT_REQUIREMENTS,
      language,
      conversationState: CONVERSATION_STATES.ACTIVE,
      followUpQuestion: null,
      provider: AI_PROVIDERS.MOCK,
    };
  }

  if (intent === INTENTS.APPLICATION_PROCESS) {
    return {
      message: pickLangText(language, {
        en: 'Typically, applications follow: check eligibility, prepare required documents, submit via the official state/central portal or Common Service Centre (CSC), and track your application ID.',
        hi: 'आमतौर पर आवेदन प्रक्रिया में पात्रता जांचना, आवश्यक दस्तावेज़ तैयार करना, आधिकारिक पोर्टल या जन सेवा केंद्र (CSC) से फॉर्म भरना और आवेदन संख्या ट्रैक करना शामिल होता है।',
        hinglish:
          'Aksar application process mein eligibility check karna, documents ready rakhna, official portal ya CSC center se apply karna, aur application status track karna shamil hota hai.',
      }),
      intent: INTENTS.APPLICATION_PROCESS,
      language,
      conversationState: CONVERSATION_STATES.ACTIVE,
      followUpQuestion: null,
      provider: AI_PROVIDERS.MOCK,
    };
  }

  if (intent === INTENTS.BENEFITS_QUERY) {
    return {
      message: pickLangText(language, {
        en: 'Select or search a specific scheme first so I can display its benefit details.',
        hi: 'लाभ विवरण देखने के लिए पहले कोई विशिष्ट योजना खोजें या चुनें।',
        hinglish:
          'Benefits dekhne ke liye pehle koi scheme search ya select karein.',
      }),
      intent: INTENTS.BENEFITS_QUERY,
      language,
      conversationState: CONVERSATION_STATES.ACTIVE,
      followUpQuestion: null,
      provider: AI_PROVIDERS.MOCK,
    };
  }

  if (intent === INTENTS.GENERAL_GOVERNMENT_INFORMATION) {
    return {
      message: pickLangText(language, {
        en: 'BENEFO helps citizens discover government schemes, prepare profile details, check eligibility criteria, and organize required documents. You can tell me your occupation, state, or age to begin.',
        hi: 'BENEFO नागरिकों को सरकारी योजनाओं को खोजने, प्रोफ़ाइल विवरण तैयार करने, पात्रता समझने और दस्तावेज़ों की जानकारी पाने में मदद करता है। शुरू करने के लिए आप अपना व्यवसाय, राज्य या उम्र बता सकते हैं।',
        hinglish:
          'BENEFO citizens ko government schemes discover karne, profile details prepare karne, eligibility check karne, aur documents ki jaankari paane mein madad karta hai. Shuru karne ke liye aap apna occupation, state, ya age bata sakte hain.',
      }),
      intent: INTENTS.GENERAL_GOVERNMENT_INFORMATION,
      language,
      conversationState: CONVERSATION_STATES.ACTIVE,
      followUpQuestion: null,
      provider: AI_PROVIDERS.MOCK,
    };
  }

  if (intent === INTENTS.CLARIFICATION) {
    const activeFollowUp = snapshot.pendingFollowUp;
    return {
      message: activeFollowUp
        ? pickLangText(language, {
            en: `I asked for that detail so we can match relevant schemes and check eligibility. ${activeFollowUp.question}`,
            hi: `मैंने यह जानकारी इसलिए पूछी ताकि उपयुक्त योजनाएं खोजने और पात्रता जांचने में मदद मिल सके। ${activeFollowUp.question}`,
            hinglish: `Maine yeh detail isliye poochi taaki relevant schemes aur eligibility check karne mein madad mile. ${activeFollowUp.question}`,
          })
        : pickLangText(language, {
            en: 'I can help you search government schemes, prepare your profile (occupation, state, age), check eligibility, or view document checklists. What would you like to ask?',
            hi: 'मैं सरकारी योजनाओं की खोज, प्रोफ़ाइल जानकारी तैयार करने, पात्रता जांचने या दस्तावेज़ों के बारे में मार्गदर्शन करने में मदद कर सकता हूँ। आप क्या जानना चाहते हैं?',
            hinglish:
              'Main government schemes search karne, aapki profile details prepare karne, eligibility check karne, ya required documents samajhne mein madad kar sakta hoon. Aap kya jaanna chahte hain?',
          }),
      intent: INTENTS.CLARIFICATION,
      language,
      conversationState: activeFollowUp
        ? CONVERSATION_STATES.COLLECTING_PROFILE
        : CONVERSATION_STATES.ACTIVE,
      followUpQuestion: activeFollowUp,
      provider: AI_PROVIDERS.MOCK,
    };
  }

  if (
    intent === INTENTS.SCHEME_DISCOVERY ||
    intent === INTENTS.ELIGIBILITY_QUERY ||
    intent === INTENTS.CITIZEN_PROFILE ||
    intent === INTENTS.FOLLOW_UP_ANSWER
  ) {
    const missing = computeMissingFields(
      snapshot.currentIntent ?? intent,
      profile,
      snapshot.skippedFields
    );
    const nextField = missing[0] ?? null;
    const followUp = createFollowUpForField(nextField, language);
    const summary = summarizeCollectedProfile(profile, language);

    if (followUp) {
      const ackPrefix = extraction.isCorrection
        ? pickLangText(language, {
            en: 'Updated your details. ',
            hi: 'आपकी जानकारी अपडेट कर दी गई है। ',
            hinglish: 'Aapki detail update kar di gayi hai. ',
          })
        : isSkip
          ? pickLangText(language, {
              en: 'Skipped that question. ',
              hi: 'ठीक है, यह प्रश्न छोड़ दिया गया है। ',
              hinglish: 'Theek hai, yeh question skip kar diya hai. ',
            })
          : summary
            ? `${summary} `
            : '';

      return {
        message: `${ackPrefix}${followUp.question}`,
        intent,
        language,
        conversationState: CONVERSATION_STATES.COLLECTING_PROFILE,
        followUpQuestion: followUp,
        provider: AI_PROVIDERS.MOCK,
      };
    }

    return {
      message: `${summary || pickLangText(language, {
        en: 'Thanks for sharing your context.',
        hi: 'जानकारी साझा करने के लिए धन्यवाद।',
        hinglish: 'Jaankari share karne ke liye shukriya.',
      })} You can now ask me to search schemes for your profile.`,
      intent,
      language,
      conversationState: CONVERSATION_STATES.READY_FOR_NEXT_PHASE,
      followUpQuestion: null,
      provider: AI_PROVIDERS.MOCK,
    };
  }

  return {
    message: pickLangText(language, {
      en: 'I can help you find government schemes, check eligibility, or review required documents. Try asking about schemes for farmers, students, women, housing, or senior citizens.',
      hi: 'मैं आपको सरकारी योजनाएं खोजने, पात्रता जांचने या आवश्यक दस्तावेज़ देखने में मदद कर सकता हूँ। आप किसानों, छात्रों, महिलाओं, आवास या वरिष्ठ नागरिकों की योजनाओं के बारे में पूछ सकते हैं।',
      hinglish:
        'Main aapko government schemes search karne, eligibility check karne, ya required documents dekhne mein madad kar sakta hoon. Aap farmers, students, women, housing, ya senior citizens ke liye schemes pooch sakte hain.',
    }),
    intent: INTENTS.UNKNOWN,
    language,
    conversationState: CONVERSATION_STATES.ACTIVE,
    followUpQuestion: null,
    provider: AI_PROVIDERS.MOCK,
  };
}

/**
 * Creates the Phase 5 + Phase 7 Conversation Engine connecting ContextManager,
 * Intent Detection, Citizen Profile Extraction, Follow-Up Engine, AI Provider,
 * and Phase 7 Government Scheme / Eligibility / Document API Services.
 */
export function createConversationEngine({
  provider = AI_PROVIDERS.MOCK,
  dataProvider,
  useMockData,
  apiBaseUrl,
  endpointPath,
  getAccessToken,
  transport = null,
  enableBackendAi = false,
  timeoutMs,
  historyLimit,
  initialLanguage = 'en',
  conversationId = null,
  customProvider = null,
  services = null,
  simulatedDelayMs = 350,
} = {}) {
  const contextManager = createContextManager({
    conversationId,
    initialLanguage,
    historyLimit,
  });

  const resolvedDataProvider =
    dataProvider ?? (useMockData === false ? 'backend' : 'mock');

  const profileService =
    services?.citizenProfile ??
    createCitizenProfileService({
      apiBaseUrl,
      dataProvider: resolvedDataProvider,
      useMockData,
      getAccessToken,
    });

  const schemeSearchService =
    services?.schemeSearch ??
    createSchemeSearchService({
      apiBaseUrl,
      dataProvider: resolvedDataProvider,
      useMockData,
      getAccessToken,
    });

  const schemeDetailsService =
    services?.schemeDetails ??
    createSchemeDetailsService({
      apiBaseUrl,
      dataProvider: resolvedDataProvider,
      useMockData,
      getAccessToken,
    });

  const eligibilityService =
    services?.eligibility ??
    createEligibilityService({
      apiBaseUrl,
      dataProvider: resolvedDataProvider,
      useMockData,
      getAccessToken,
    });

  const documentInfoService =
    services?.documentInfo ??
    createDocumentInfoService({
      apiBaseUrl,
      dataProvider: resolvedDataProvider,
      useMockData,
      getAccessToken,
    });

  const aiProvider = createAiProvider({
    provider,
    apiBaseUrl,
    endpointPath,
    getAccessToken,
    transport,
    enableBackendAi,
    timeoutMs,
    customProvider,
    mockResponder: async (payload) => {
      if (simulatedDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, simulatedDelayMs));
      }
      return buildMockAssistantTurn(payload.__mockContext);
    },
  });

  async function runPhase7Action(actionType, schemeId, snapshot, language) {
    if (actionType === 'DETAILS') {
      const res = await schemeDetailsService.getSchemeDetails(schemeId);
      if (!res.ok) {
        return {
          message: res.error?.message ?? 'Unable to load scheme details.',
          intent: INTENTS.BENEFITS_QUERY,
          structuredData: null,
        };
      }
      contextManager.setSelectedScheme(res.scheme);
      const sourceTag =
        res.dataSource === DATA_SOURCE_FLAGS.MOCK
          ? 'Demo data (unverified sample)'
          : `Verified source: ${res.scheme.source || 'Official catalog'}`;
      return {
        message: `${res.scheme.name}: ${res.scheme.description || 'Details available below.'} (${sourceTag})`,
        intent: INTENTS.BENEFITS_QUERY,
        structuredData: {
          type: 'scheme_details',
          scheme: res.scheme,
          dataSource: res.dataSource,
          isVerified: res.isVerified,
        },
      };
    }

    if (actionType === 'ELIGIBILITY') {
      const res = await eligibilityService.checkEligibility({
        schemeId,
        citizenProfile: snapshot.citizenProfile,
      });
      if (!res.ok) {
        return {
          message: res.error?.message ?? 'Eligibility service is unavailable.',
          intent: INTENTS.ELIGIBILITY_QUERY,
          structuredData: null,
        };
      }
      const schemeName =
        snapshot.lastSearchResults.find((s) => s.id === schemeId)?.name ??
        snapshot.selectedScheme?.name ??
        schemeId;
      return {
        message: res.assessment.explanation,
        intent: INTENTS.ELIGIBILITY_QUERY,
        structuredData: {
          type: 'eligibility_result',
          schemeName,
          assessment: res.assessment,
          dataSource: res.dataSource,
          isVerified: res.isVerified,
        },
      };
    }

    if (actionType === 'DOCUMENTS') {
      const res = await documentInfoService.getSchemeDocuments(schemeId);
      if (!res.ok) {
        return {
          message: res.error?.message ?? 'Document information is unavailable.',
          intent: INTENTS.DOCUMENT_REQUIREMENTS,
          structuredData: null,
        };
      }
      const schemeName =
        snapshot.lastSearchResults.find((s) => s.id === schemeId)?.name ??
        snapshot.selectedScheme?.name ??
        schemeId;
      return {
        message: res.checklist.hasDocumentData
          ? `Here is the document checklist for ${schemeName}${res.dataSource === DATA_SOURCE_FLAGS.MOCK ? ' (Demo mock data)' : ''}:`
          : `No verified document checklist is currently available for ${schemeName}.`,
        intent: INTENTS.DOCUMENT_REQUIREMENTS,
        structuredData: {
          type: 'document_checklist',
          schemeName,
          checklist: res.checklist,
          dataSource: res.dataSource,
          isVerified: res.isVerified,
          language,
        },
      };
    }

    return null;
  }

  return {
    provider: aiProvider.provider,
    dataProvider: resolvedDataProvider,
    isProviderConfigured: aiProvider.isConfigured,
    getContextSnapshot: () => contextManager.getSnapshot(),
    resetConversation: (lang) => {
      contextManager.resetContext(lang);
      profileService.resetMockProfile?.();
    },

    async processMessage(request, runtimeContext = {}) {
      const rawText = sanitizeUntrustedInput(
        typeof request === 'string' ? request : request?.message ?? ''
      );

      if (!rawText) {
        return normalizeAiResponse(
          {
            provider: aiProvider.provider,
            error: {
              code: 'EMPTY_MESSAGE',
              message: 'Please enter a message before sending.',
              retryable: false,
            },
          },
          { provider: aiProvider.provider }
        );
      }

      const preSnapshot = contextManager.getSnapshot();
      const detectedLang = detectMessageLanguage(
        rawText,
        request?.language ?? preSnapshot.language
      );
      contextManager.updateLanguage(detectedLang);

      // Handle explicit card action commands cleanly (View details / Check eligibility / Documents)
      const explicitAction = parseExplicitSchemeAction(rawText);
      if (explicitAction) {
        const actionResult = await runPhase7Action(
          explicitAction.action,
          explicitAction.schemeId,
          preSnapshot,
          detectedLang
        );
        if (actionResult) {
          contextManager.setIntent(actionResult.intent);
          contextManager.recordAssistantResponse({
            message: actionResult.message,
            conversationState: CONVERSATION_STATES.ACTIVE,
          });
          return {
            ok: true,
            message: actionResult.message,
            intent: actionResult.intent,
            language: detectedLang,
            profileUpdates: {},
            followUpQuestion: null,
            conversationState: CONVERSATION_STATES.ACTIVE,
            provider: aiProvider.provider,
            requestId: null,
            structuredData: actionResult.structuredData,
            notice:
              actionResult.structuredData?.dataSource === DATA_SOURCE_FLAGS.MOCK
                ? AI_DEMO_NOTICE
                : '',
            error: null,
          };
        }
      }

      const intentResult = detectIntent({
        message: rawText,
        context: preSnapshot,
      });

      const isSkip = isSkipReply(rawText);
      const extraction = extractProfileUpdates({
        message: rawText,
        pendingFollowUp: preSnapshot.pendingFollowUp,
        existingProfile: preSnapshot.citizenProfile,
      });

      let consentOutcome = null;

      if (preSnapshot.awaitingConsent) {
        if (isConsentAccepted(rawText)) {
          const consentedProfile = contextManager.resolveConsent(true);
          await profileService.updateProfile(consentedProfile, {
            consentAccepted: true,
          });
          consentOutcome = 'accepted';
        } else if (isConsentDeclined(rawText) || isSkip) {
          contextManager.resolveConsent(false);
          consentOutcome = 'declined';
        }
      }

      if (isSkip && preSnapshot.pendingFollowUp?.field) {
        contextManager.markFieldSkipped(preSnapshot.pendingFollowUp.field);
      }

      if (
        !intentResult.isFollowUp &&
        intentResult.primaryIntent !== INTENTS.CLARIFICATION
      ) {
        contextManager.setIntent(intentResult.primaryIntent);
      } else if (!preSnapshot.currentIntent) {
        contextManager.setIntent(intentResult.primaryIntent);
      }

      const currentSnapshot = contextManager.getSnapshot();
      const personalFields = [
        'age',
        'state',
        'district',
        'gender',
        'occupation',
        'annualIncome',
      ];
      const hasNewProfileData = extraction.updatedFieldNames.some((field) =>
        personalFields.includes(field)
      );

      if (hasNewProfileData) {
        if (
          currentSnapshot.citizenProfile.consent.profileCollectionAccepted ||
          currentSnapshot.pendingFollowUp ||
          extraction.isCorrection
        ) {
          if (!currentSnapshot.citizenProfile.consent.profileCollectionAccepted) {
            contextManager.resolveConsent(true);
          }
          const updatedProfile = contextManager.applyProfileUpdates(
            extraction.updates,
            extraction.updatedFieldNames
          );
          await profileService.updateProfile(updatedProfile, {
            consentAccepted: true,
          });
          if (currentSnapshot.pendingFollowUp) {
            contextManager.setPendingFollowUp(null);
          }
        } else if (!currentSnapshot.citizenProfile.consent.asked) {
          contextManager.requestProfileConsent(extraction.updates);
          consentOutcome = 'asked';
        }
      } else if (
        intentResult.primaryIntent === INTENTS.SCHEME_DISCOVERY ||
        intentResult.primaryIntent === INTENTS.ELIGIBILITY_QUERY ||
        intentResult.primaryIntent === INTENTS.CITIZEN_PROFILE
      ) {
        if (
          !currentSnapshot.citizenProfile.consent.asked &&
          !currentSnapshot.citizenProfile.consent.profileCollectionAccepted
        ) {
          contextManager.resolveConsent(true);
        }
      }

      const updatedSnapshot = contextManager.getSnapshot();

      // Phase 7 API Orchestration for Scheme Search, Details, Eligibility & Documents
      if (consentOutcome !== 'asked' && !extraction.hasForbiddenSensitiveData) {
        if (intentResult.primaryIntent === INTENTS.SCHEME_DISCOVERY) {
          const { hasExplicitTarget, params } = extractSchemeQueryFilters(
            rawText,
            updatedSnapshot.citizenProfile
          );

          if (hasExplicitTarget) {
            const searchRes = await schemeSearchService.searchSchemes(params);
            if (!searchRes.ok) {
              return {
                ok: true,
                message:
                  searchRes.error?.message ??
                  'Scheme search service is currently unavailable. Please try again later.',
                intent: INTENTS.SCHEME_DISCOVERY,
                language: detectedLang,
                profileUpdates: {},
                followUpQuestion: null,
                conversationState: CONVERSATION_STATES.ACTIVE,
                provider: aiProvider.provider,
                requestId: null,
                structuredData: null,
                notice: '',
                error: null,
              };
            }

            const searchKey = JSON.stringify(params);
            contextManager.setSearchResults(searchRes.items, searchKey);

            const isMock = searchRes.dataSource === DATA_SOURCE_FLAGS.MOCK;
            const textMsg =
              searchRes.items.length > 0
                ? isMock
                  ? `Found ${searchRes.items.length} demo scheme record(s) (unverified sample data). Select a scheme below to view details, check eligibility, or inspect required documents:`
                  : `Found ${searchRes.items.length} verified government scheme(s) matching your query:`
                : 'No matching schemes were found for those filters. Try broadening your category or state.';

            contextManager.recordAssistantResponse({
              message: textMsg,
              conversationState: CONVERSATION_STATES.ACTIVE,
            });

            return {
              ok: true,
              message: textMsg,
              intent: INTENTS.SCHEME_DISCOVERY,
              language: detectedLang,
              profileUpdates: {},
              followUpQuestion: null,
              conversationState: CONVERSATION_STATES.ACTIVE,
              provider: aiProvider.provider,
              requestId: null,
              structuredData:
                searchRes.items.length > 0
                  ? {
                      type: 'scheme_list',
                      items: searchRes.items,
                      pagination: searchRes.pagination,
                      dataSource: searchRes.dataSource,
                      isVerified: searchRes.isVerified,
                    }
                  : null,
              notice: isMock ? AI_DEMO_NOTICE : '',
              error: null,
            };
          }
        }

        const activeSchemeId =
          updatedSnapshot.selectedScheme?.id ??
          (updatedSnapshot.lastSearchResults.length === 1
            ? updatedSnapshot.lastSearchResults[0].id
            : null);

        if (
          intentResult.primaryIntent === INTENTS.ELIGIBILITY_QUERY &&
          activeSchemeId
        ) {
          const actionResult = await runPhase7Action(
            'ELIGIBILITY',
            activeSchemeId,
            updatedSnapshot,
            detectedLang
          );
          if (actionResult) {
            contextManager.recordAssistantResponse({
              message: actionResult.message,
              conversationState: CONVERSATION_STATES.ACTIVE,
            });
            return {
              ok: true,
              message: actionResult.message,
              intent: actionResult.intent,
              language: detectedLang,
              profileUpdates: {},
              followUpQuestion: null,
              conversationState: CONVERSATION_STATES.ACTIVE,
              provider: aiProvider.provider,
              requestId: null,
              structuredData: actionResult.structuredData,
              notice:
                actionResult.structuredData?.dataSource === DATA_SOURCE_FLAGS.MOCK
                  ? AI_DEMO_NOTICE
                  : '',
              error: null,
            };
          }
        }

        if (
          (intentResult.primaryIntent === INTENTS.BENEFITS_QUERY ||
            intentResult.primaryIntent === INTENTS.APPLICATION_PROCESS) &&
          activeSchemeId
        ) {
          const actionResult = await runPhase7Action(
            'DETAILS',
            activeSchemeId,
            updatedSnapshot,
            detectedLang
          );
          if (actionResult) {
            contextManager.recordAssistantResponse({
              message: actionResult.message,
              conversationState: CONVERSATION_STATES.ACTIVE,
            });
            return {
              ok: true,
              message: actionResult.message,
              intent: intentResult.primaryIntent,
              language: detectedLang,
              profileUpdates: {},
              followUpQuestion: null,
              conversationState: CONVERSATION_STATES.ACTIVE,
              provider: aiProvider.provider,
              requestId: null,
              structuredData: actionResult.structuredData,
              notice:
                actionResult.structuredData?.dataSource === DATA_SOURCE_FLAGS.MOCK
                  ? AI_DEMO_NOTICE
                  : '',
              error: null,
            };
          }
        }

        if (
          intentResult.primaryIntent === INTENTS.DOCUMENT_REQUIREMENTS &&
          activeSchemeId
        ) {
          const actionResult = await runPhase7Action(
            'DOCUMENTS',
            activeSchemeId,
            updatedSnapshot,
            detectedLang
          );
          if (actionResult) {
            contextManager.recordAssistantResponse({
              message: actionResult.message,
              conversationState: CONVERSATION_STATES.ACTIVE,
            });
            return {
              ok: true,
              message: actionResult.message,
              intent: INTENTS.DOCUMENT_REQUIREMENTS,
              language: detectedLang,
              profileUpdates: {},
              followUpQuestion: null,
              conversationState: CONVERSATION_STATES.ACTIVE,
              provider: aiProvider.provider,
              requestId: null,
              structuredData: actionResult.structuredData,
              notice:
                actionResult.structuredData?.dataSource === DATA_SOURCE_FLAGS.MOCK
                  ? AI_DEMO_NOTICE
                  : '',
              error: null,
            };
          }
        }
      }

      const providerPayload = {
        conversationId: updatedSnapshot.conversationId,
        message: rawText,
        language: detectedLang,
        intent: intentResult.primaryIntent,
        secondaryIntents: intentResult.secondaryIntents,
        profile: updatedSnapshot.citizenProfile,
        pendingFollowUp: updatedSnapshot.pendingFollowUp,
        history: contextManager.trimHistoryForProvider(request?.history ?? []),
        __mockContext: {
          intent: intentResult.primaryIntent,
          language: detectedLang,
          snapshot: updatedSnapshot,
          extraction,
          isSkip,
          consentOutcome,
        },
      };

      const aiResponse = await aiProvider.generateResponse(providerPayload, {
        ...runtimeContext,
        language: detectedLang,
        intent: intentResult.primaryIntent,
      });

      if (!aiResponse.ok) {
        return aiResponse;
      }

      if (
        updatedSnapshot.citizenProfile.consent.profileCollectionAccepted &&
        aiResponse.profileUpdates &&
        Object.keys(aiResponse.profileUpdates).length > 0
      ) {
        contextManager.applyProfileUpdates(aiResponse.profileUpdates, []);
      }

      contextManager.setPendingFollowUp(aiResponse.followUpQuestion ?? null);
      contextManager.recordAssistantResponse({
        message: aiResponse.message,
        conversationState: aiResponse.conversationState,
      });

      return {
        ...aiResponse,
        structuredData: null,
        notice:
          aiResponse.provider === AI_PROVIDERS.MOCK
            ? aiResponse.notice || AI_DEMO_NOTICE
            : aiResponse.notice,
      };
    },
  };
}
