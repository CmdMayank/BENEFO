import {
  CONVERSATION_STATUS,
  MESSAGE_ROLES,
  MESSAGE_STATUSES,
  createMessage,
  normalizeConversationResponse,
} from './messageContracts.js';

/**
 * Explicit development/demo configuration so mock responses are never mistaken
 * for verified government scheme information or real eligibility checks.
 */
export const MOCK_CHAT_CONFIG = Object.freeze({
  isDemoMode: true,
  simulatedDelayMs: 650,
  demoNotice:
    'Demo mode: Simulated assistant responses are shown. Verified government scheme data & eligibility checks connect in a later phase.',
});

const INDIAN_STATES_PATTERN =
  /\b(andhra pradesh|arunachal pradesh|assam|bihar|chhattisgarh|goa|gujarat|haryana|himachal pradesh|jharkhand|karnataka|kerala|madhya pradesh|maharashtra|manipur|meghalaya|mizoram|nagaland|odisha|punjab|rajasthan|sikkim|tamil nadu|telangana|tripura|uttar pradesh|uttarakhand|west bengal|delhi|jammu|kashmir|ladakh|chandigarh|puducherry|mp|up|mh|rj|gj|wb|tn|ka)\b/i;

const EDUCATION_PATTERN =
  /\b(10th|12th|school|college|b\.?tech|b\.?sc|b\.?a|b\.?com|m\.?tech|m\.?sc|mba|phd|diploma|iti|graduate|graduation|postgraduate|undergraduate|engineering|medical|polytechnic|class \d+)\b/i;

const simulatedOnceFailures = new Set();

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getLastAssistantText(history = []) {
  for (let index = history.length - 1; index >= 0; index -= 1) {
    const item = history[index];
    if (item?.role === MESSAGE_ROLES.ASSISTANT || item?.sender === 'assistant') {
      return (item.content ?? item.text ?? '').toLowerCase();
    }
  }
  return '';
}

function buildMockReplyText(messageText, history = []) {
  const text = messageText.trim().toLowerCase();
  const lastAssistant = getLastAssistantText(history);

  // Follow-up flow: user responds with their state after a scholarship/eligibility prompt
  if (
    lastAssistant.includes('kis state mein rehte hain') &&
    (INDIAN_STATES_PATTERN.test(text) || text.split(/\s+/).length <= 4)
  ) {
    return 'Samajh gaya. Aap abhi kya padhai kar rahe hain?';
  }

  // Follow-up flow: user shares education level after being asked what they study
  if (
    lastAssistant.includes('kya padhai kar rahe hain') &&
    (EDUCATION_PATTERN.test(text) || text.split(/\s+/).length <= 6)
  ) {
    return 'Dhanyavaad! Yeh Phase 2 demo preview hai. Jab real scheme database aur eligibility engine connect honge, tab main aapke state aur padhai ke hisaab se verified scholarship options dikha paunga.';
  }

  // 1. General greetings
  if (
    /^(hi|hello|hey|namaste|namaskar|pranam|good morning|good afternoon|good evening|hlo|salam)\b/i.test(
      text
    )
  ) {
    return 'Namaste! 🙏 Main BENEFO hoon. Aapko kis government service ke baare mein madad chahiye?';
  }

  // Verified scheme / official details request guard (Rule: never invent real scheme facts)
  if (
    /\b(official link|apply link|deadline|last date|kitna paisa|amount|rupees|rs\.?|verify|verified|exact scheme|real scheme|list all schemes|guarantee|confirm my eligibility)\b/i.test(
      text
    )
  ) {
    return 'Main abhi Phase 2 demo mode mein hoon. Main koi unverified scheme naam, amount, deadline ya application link nahi de sakta. Verified government scheme database aur official eligibility engine agle integration phase mein connect honge.';
  }

  // 2. Scholarship information
  if (/\b(scholarship|fellowship|stipend|chhatravritti|student|padhai)\b/i.test(text)) {
    return 'Bilkul! Main scholarship schemes ke baare mein aapki madad kar sakta hoon. Aap kis state mein rehte hain?';
  }

  // 3. Eligibility checking
  if (/\b(eligibility|eligible|patrata|qualify|criteria|check my eligibility)\b/i.test(text)) {
    return 'Main aapki eligibility samajhne mein madad kar sakta hoon (Demo flow). Kripya batayein: aap kis state mein rehte hain aur kis category ki scheme dekh rahe hain (jaise education, kisan, health, ya senior citizen)? Note: Final verified eligibility check agle phase mein connect hoga.';
  }

  // 4. Required documents
  if (/\b(document|documents|required documents|kagaz|paperwork|certificate|aadhaar|aadhar|pan|income|caste|domicile)\b/i.test(text)) {
    return 'Aksar welfare schemes ke liye identity proof, address/domicile proof, bank account details, aur zaroorat padne par income ya education certificates ki zaroorat hoti hai. Har scheme ke exact aur verified document checklist ko real database connect hone ke baad dikhaya jayega.';
  }

  // 5. Government schemes discovery
  if (/\b(scheme|schemes|yojana|yojna|government|sarkari|welfare|benefit|benefits|find government schemes)\b/i.test(text)) {
    return 'Main aapko government schemes discover karne mein guide kar sakta hoon. Aap kis subject mein madad chahte hain — jaise Scholarship, Eligibility Check, ya Required Documents? (Demo mode: verified scheme listings agle phase mein judengi.)';
  }

  // 6. Citizen profile information
  if (/\b(profile|my age|income|farmer|kisan|occupation|unemployed|woman|women|senior citizen|student|differently abled|state)\b/i.test(text)) {
    return 'Shukriya apni jaankari share karne ke liye. Main is session mein aapka context yaad rakh sakta hoon (browser storage mein koi sensitive data save nahi hota). Aap kis tarah ki government service ya assistance dhoondh rahe hain?';
  }

  // 7. Unrecognized questions
  return 'Samajh gaya! Yeh Phase 2 demo preview hai — abhi main sirf basic topics (schemes, scholarships, eligibility flow, aur documents) par demo guidance de sakta hoon. Real AI assistant aur verified scheme database agle phase mein connect kiye jayenge.';
}

/**
 * Consistent mock service entrypoint mirroring the future backend API signature.
 * Can be replaced with `POST /api/assistant/message` in a later phase without modifying UI components.
 *
 * @param {string|Object} messageOrRequest User message text or canonical request envelope.
 * @param {Object} [context={}] Conversation context (`history`, `language`, `sessionId`, `simulateError`).
 * @returns {Promise<Object>} Normalized assistant response envelope.
 */
export async function sendMessageToAssistant(messageOrRequest, context = {}) {
  const isRequestObject =
    messageOrRequest && typeof messageOrRequest === 'object';
  const rawMessage = isRequestObject
    ? messageOrRequest.message ?? ''
    : String(messageOrRequest ?? '');
  const history = isRequestObject
    ? messageOrRequest.history ?? context.history ?? []
    : context.history ?? [];
  const language = isRequestObject
    ? messageOrRequest.language ?? context.language ?? 'en'
    : context.language ?? 'en';
  const sessionId = isRequestObject
    ? messageOrRequest.session_id ?? messageOrRequest.sessionId ?? null
    : context.sessionId ?? null;
  const messageId = isRequestObject ? messageOrRequest.message_id : null;

  const delayMs =
    typeof context.delayMs === 'number'
      ? context.delayMs
      : MOCK_CHAT_CONFIG.simulatedDelayMs;

  if (delayMs > 0) {
    await sleep(delayMs);
  }

  // Deterministic test hook for verifying failed-send & retry states in QA.
  const normalizedLower = rawMessage.trim().toLowerCase();
  const shouldTriggerSimulatedOnce =
    normalizedLower === '/simulate-error' &&
    messageId &&
    !simulatedOnceFailures.has(messageId);

  if (context.simulateError || shouldTriggerSimulatedOnce) {
    if (messageId) {
      simulatedOnceFailures.add(messageId);
    }
    throw new Error(
      'Unable to reach the demo assistant service. Please retry sending your message.'
    );
  }

  const replyText = buildMockReplyText(rawMessage, history);

  return normalizeConversationResponse({
    status: CONVERSATION_STATUS.MOCK_DEMO,
    sessionId,
    replyMessage: createMessage({
      role: MESSAGE_ROLES.ASSISTANT,
      content: replyText,
      status: MESSAGE_STATUSES.SENT,
      language,
      isDemo: true,
    }),
    notice: MOCK_CHAT_CONFIG.demoNotice,
  });
}

/**
 * Creates a conversation service adapter backed by `sendMessageToAssistant`.
 *
 * @param {Object} [options]
 * @param {number} [options.delayMs] Optional custom simulated response delay.
 * @returns {{ sendMessage: Function }}
 */
export function createMockChatService(options = {}) {
  return {
    async sendMessage(request) {
      return sendMessageToAssistant(request, options);
    },
  };
}
