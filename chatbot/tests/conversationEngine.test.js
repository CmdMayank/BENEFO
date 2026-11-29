import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  AI_PROVIDERS,
  CONVERSATION_STATES,
  INTENTS,
} from '../src/ai/config/aiConfig.js';
import { detectMessageLanguage } from '../src/ai/utils/conversationUtils.js';
import { normalizeAiResponse } from '../src/ai/utils/responseNormalizer.js';
import { detectIntent } from '../src/ai/services/intentDetectionService.js';
import {
  createEmptyCitizenProfile,
  extractProfileUpdates,
} from '../src/ai/services/profileExtractionService.js';
import {
  computeMissingFields,
  createContextManager,
} from '../src/ai/services/contextManager.js';
import { createGeminiAdapter } from '../src/ai/services/geminiAdapter.js';
import { createConversationEngine } from '../src/ai/services/conversationEngine.js';

describe('Phase 5: Intent Detection, Profile Extraction, Context & Gemini Adapter', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('1-6: detects intents accurately and classifies short follow-up answers only with context', () => {
    expect(detectIntent({ message: 'Namaste' }).primaryIntent).toBe(INTENTS.GREETING);

    const schemeDiscovery = detectIntent({
      message: 'I want to know about government schemes for farmers.',
    });
    expect(schemeDiscovery.primaryIntent).toBe(INTENTS.SCHEME_DISCOVERY);
    expect(schemeDiscovery.secondaryIntents).toContain(INTENTS.CITIZEN_PROFILE);

    expect(
      detectIntent({ message: 'Am I eligible for this scheme?' }).primaryIntent
    ).toBe(INTENTS.ELIGIBILITY_QUERY);

    expect(
      detectIntent({ message: 'Which documents are required?' }).primaryIntent
    ).toBe(INTENTS.DOCUMENT_REQUIREMENTS);

    expect(
      detectIntent({ message: 'I am a farmer.' }).primaryIntent
    ).toBe(INTENTS.CITIZEN_PROFILE);

    // Without context, "25" is UNKNOWN rather than FOLLOW_UP_ANSWER
    expect(detectIntent({ message: '25' }).primaryIntent).toBe(INTENTS.UNKNOWN);

    // With pendingFollowUp context, "25" is FOLLOW_UP_ANSWER
    expect(
      detectIntent({
        message: '25',
        context: { pendingFollowUp: { field: 'age', question: 'Age?' } },
      }).primaryIntent
    ).toBe(INTENTS.FOLLOW_UP_ANSWER);
  });

  it('7, 8 & 24: extracts multilingual citizen profile fields, supports corrections, and blocks fabrication/sensitive PII', () => {
    // English
    const enExtract = extractProfileUpdates({
      message: 'I am a farmer and my annual income is 2 lakh.',
    });
    expect(enExtract.updates.occupation.type).toBe('farmer');
    expect(enExtract.updates.economicInformation.annualIncome).toBe(200000);
    expect(enExtract.updates.personalInformation).toBeUndefined(); // No fabricated age/state

    // Hindi Devanagari
    const hiExtract = extractProfileUpdates({
      message: 'मैं एक किसान हूँ और मेरी सालाना आय दो लाख रुपये है।',
    });
    expect(hiExtract.updates.occupation.type).toBe('farmer');
    expect(hiExtract.updates.economicInformation.annualIncome).toBe(200000);

    // Hinglish
    const hinglishExtract = extractProfileUpdates({
      message: 'Main farmer hoon aur meri annual income 2 lakh hai.',
    });
    expect(hinglishExtract.updates.occupation.type).toBe('farmer');
    expect(hinglishExtract.updates.economicInformation.annualIncome).toBe(200000);

    // Profile correction
    const existing = createEmptyCitizenProfile();
    existing.personalInformation.state = 'Madhya Pradesh';
    const correction = extractProfileUpdates({
      message: 'Actually my state is Rajasthan',
      existingProfile: existing,
    });
    expect(correction.isCorrection).toBe(true);
    expect(correction.updates.personalInformation.state).toBe('Rajasthan');

    // Rejects Aadhaar / OTP / passwords
    const sensitive = extractProfileUpdates({
      message: 'My Aadhaar is 1234 5678 9012 and OTP is 4567',
    });
    expect(sensitive.hasForbiddenSensitiveData).toBe(true);
    expect(sensitive.updates).toEqual({});
  });

  it('9-12 & 16: maintains context, asks consent & non-repeating follow-ups, supports skip and reset', async () => {
    const engine = createConversationEngine({
      provider: AI_PROVIDERS.MOCK,
      simulatedDelayMs: 0,
      historyLimit: 6,
    });

    // User volunteers personal info upfront -> engine asks consent first
    const t1 = await engine.processMessage({ message: 'I am a farmer from Madhya Pradesh' });
    expect(t1.ok).toBe(true);
    expect(t1.conversationState).toBe(CONVERSATION_STATES.AWAITING_CONSENT);
    expect(engine.getContextSnapshot().citizenProfile.occupation.type).toBeNull();

    // User accepts consent -> stores profile and asks next missing field (age)
    const t2 = await engine.processMessage({ message: 'Yes' });
    expect(t2.ok).toBe(true);
    expect(engine.getContextSnapshot().citizenProfile.consent.profileCollectionAccepted).toBe(true);
    expect(engine.getContextSnapshot().citizenProfile.occupation.type).toBe('farmer');
    expect(engine.getContextSnapshot().citizenProfile.personalInformation.state).toBe('Madhya Pradesh');
    expect(t2.followUpQuestion?.field).toBe('age');

    // User skips age -> does not ask age again and moves forward cleanly to annualIncome
    const t3 = await engine.processMessage({ message: 'skip' });
    expect(t3.ok).toBe(true);
    expect(engine.getContextSnapshot().citizenProfile.personalInformation.age).toBeNull();
    expect(engine.getContextSnapshot().skippedFields).toContain('age');
    expect(t3.followUpQuestion?.field).toBe('annualIncome');

    // Skip annualIncome as well -> no further follow-up questions remain
    const t3b = await engine.processMessage({ message: 'skip' });
    expect(t3b.followUpQuestion).toBeNull();

    // Contextual topic switch to documents preserves profile
    const t4 = await engine.processMessage({ message: 'What about documents?' });
    expect(t4.intent).toBe(INTENTS.DOCUMENT_REQUIREMENTS);
    expect(t4.message).toMatch(/farmer/i);

    // Conversation reset clears profile, intent, and state
    engine.resetConversation('en');
    const resetSnap = engine.getContextSnapshot();
    expect(resetSnap.currentIntent).toBeNull();
    expect(resetSnap.citizenProfile.occupation.type).toBeNull();
    expect(resetSnap.skippedFields).toEqual([]);
  });

  it('13: detects English, Hindi, and Hinglish while preserving language preference on neutral text', () => {
    expect(detectMessageLanguage('I am a farmer', 'en')).toBe('en');
    expect(detectMessageLanguage('मैं एक किसान हूँ', 'en')).toBe('hi');
    expect(detectMessageLanguage('Main farmer hoon aur mujhe yojana chahiye', 'en')).toBe('hinglish');
    expect(detectMessageLanguage('25', 'hi')).toBe('hi');
  });

  it('14 & 15: normalizes AI responses, handles malformed JSON, and sanitizes untrusted profile updates', () => {
    const malformed = normalizeAiResponse('{not valid json', {
      language: 'en',
      intent: INTENTS.SCHEME_DISCOVERY,
    });
    expect(malformed.ok).toBe(false);
    expect(malformed.error.code).toBe('MALFORMED_AI_RESPONSE');

    const emptyMsg = normalizeAiResponse({ message: '   ', intent: INTENTS.GREETING });
    expect(emptyMsg.ok).toBe(false);
    expect(emptyMsg.error.code).toBe('EMPTY_AI_RESPONSE');

    const valid = normalizeAiResponse({
      message: 'Namaste!',
      intent: 'NOT_A_REAL_INTENT',
      language: 'hi',
      profileUpdates: {
        personalInformation: { age: 25, aadhaarNumber: '123456789012' },
        arbitraryFlag: true,
      },
    });
    expect(valid.ok).toBe(true);
    expect(valid.intent).toBe(INTENTS.UNKNOWN);
    expect(valid.profileUpdates).toEqual({ personalInformation: { age: 25 } });
  });

  it('17 & 18: handles unconfigured Gemini adapter and backend errors/timeouts without exposing secrets', async () => {
    const unconfigured = createGeminiAdapter();
    expect(unconfigured.isConfigured).toBe(false);
    const unconfRes = await unconfigured.generateResponse({ message: 'Hello', language: 'en' });
    expect(unconfRes.ok).toBe(false);
    expect(unconfRes.error.code).toBe('GEMINI_BACKEND_UNCONFIGURED');

    // Network failure
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    const configured = createGeminiAdapter({
      apiBaseUrl: 'https://api.example.test',
      enableBackendAi: true,
      getAccessToken: async () => 'secret-token',
    });
    const netErr = await configured.generateResponse({ message: 'Hello', language: 'en' });
    expect(netErr.ok).toBe(false);
    expect(netErr.error.code).toBe('NETWORK_ERROR');

    // Timeout
    vi.stubGlobal(
      'fetch',
      vi.fn((_url, init) => new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => {
          const e = new Error('Aborted');
          e.name = 'AbortError';
          reject(e);
        });
      }))
    );
    const timeoutGemini = createGeminiAdapter({
      apiBaseUrl: 'https://api.example.test',
      enableBackendAi: true,
      timeoutMs: 15,
    });
    const timeoutRes = await timeoutGemini.generateResponse({ message: 'Hello', language: 'en' });
    expect(timeoutRes.ok).toBe(false);
    expect(timeoutRes.error.code).toBe('AI_REQUEST_TIMEOUT');

    // Successful secure backend proxy call
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        expect(url).toBe('https://api.example.test/api/ai/chat');
        expect(init.headers.Authorization).toBe('Bearer secret-token');
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              message: 'Namaste from secure backend!',
              intent: INTENTS.GREETING,
              language: 'en',
              provider: 'gemini',
              requestId: 'gem-1',
            }),
        };
      })
    );
    const okRes = await configured.generateResponse({ message: 'Namaste', language: 'en' });
    expect(okRes.ok).toBe(true);
    expect(okRes.provider).toBe('gemini');
    expect(okRes.message).toBe('Namaste from secure backend!');
  });

  it('trims conversation history cleanly according to configured limit', () => {
    const cm = createContextManager({ historyLimit: 2 });
    const trimmed = cm.trimHistoryForProvider([
      { role: 'user', content: '1' },
      { role: 'assistant', content: '2' },
      { role: 'user', content: '3' },
    ]);
    expect(trimmed).toHaveLength(2);
    expect(trimmed[0].content).toBe('2');
    expect(computeMissingFields(INTENTS.SCHEME_DISCOVERY, createEmptyCitizenProfile())).toEqual([
      'occupation',
      'state',
      'age',
    ]);
  });
});
