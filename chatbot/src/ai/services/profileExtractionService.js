import {
  containsForbiddenSensitiveInput,
  hasCorrectionIntent,
  sanitizeUntrustedInput,
} from '../utils/conversationUtils.js';

const STATE_MATCHERS = [
  { canonical: 'Andhra Pradesh', pattern: /\b(andhra pradesh)\b|आंध्र\s*प्रदेश/i },
  { canonical: 'Arunachal Pradesh', pattern: /\b(arunachal pradesh)\b|अरुणाचल\s*प्रदेश/i },
  { canonical: 'Assam', pattern: /\b(assam)\b|असम/i },
  { canonical: 'Bihar', pattern: /\b(bihar)\b|बिहार/i },
  { canonical: 'Chhattisgarh', pattern: /\b(chhattisgarh)\b|छत्तीसगढ़/i },
  { canonical: 'Goa', pattern: /\b(goa)\b|गोवा/i },
  { canonical: 'Gujarat', pattern: /\b(gujarat)\b|गुजरात/i },
  { canonical: 'Haryana', pattern: /\b(haryana)\b|हरियाणा/i },
  { canonical: 'Himachal Pradesh', pattern: /\b(himachal pradesh)\b|हिमाचल\s*प्रदेश/i },
  { canonical: 'Jharkhand', pattern: /\b(jharkhand)\b|झारखंड/i },
  { canonical: 'Karnataka', pattern: /\b(karnataka)\b|कर्नाटक/i },
  { canonical: 'Kerala', pattern: /\b(kerala)\b|केरल/i },
  { canonical: 'Madhya Pradesh', pattern: /\b(madhya pradesh)\b|मध्य\s*प्रदेश/i },
  { canonical: 'Maharashtra', pattern: /\b(maharashtra)\b|महाराष्ट्र/i },
  { canonical: 'Manipur', pattern: /\b(manipur)\b|मणिपुर/i },
  { canonical: 'Meghalaya', pattern: /\b(meghalaya)\b|मेघालय/i },
  { canonical: 'Mizoram', pattern: /\b(mizoram)\b|मिजोरम/i },
  { canonical: 'Nagaland', pattern: /\b(nagaland)\b|नागालैंड/i },
  { canonical: 'Odisha', pattern: /\b(odisha|orissa)\b|ओडिशा/i },
  { canonical: 'Punjab', pattern: /\b(punjab)\b|पंजाब/i },
  { canonical: 'Rajasthan', pattern: /\b(rajasthan)\b|राजस्थान/i },
  { canonical: 'Sikkim', pattern: /\b(sikkim)\b|सिक्किम/i },
  { canonical: 'Tamil Nadu', pattern: /\b(tamil nadu)\b|तमिलनाडु/i },
  { canonical: 'Telangana', pattern: /\b(telangana)\b|तेलंगाना/i },
  { canonical: 'Tripura', pattern: /\b(tripura)\b|त्रिपुरा/i },
  { canonical: 'Uttar Pradesh', pattern: /\b(uttar pradesh)\b|उत्तर\s*प्रदेश/i },
  { canonical: 'Uttarakhand', pattern: /\b(uttarakhand)\b|उत्तराखंड/i },
  { canonical: 'West Bengal', pattern: /\b(west bengal)\b|पश्चिम\s*बंगाल/i },
  { canonical: 'Delhi', pattern: /\b(delhi|new delhi)\b|दिल्ली/i },
  { canonical: 'Chandigarh', pattern: /\b(chandigarh)\b|चंडीगढ़/i },
  { canonical: 'Jammu and Kashmir', pattern: /\b(jammu and kashmir|jammu|kashmir)\b/i },
  { canonical: 'Ladakh', pattern: /\b(ladakh)\b/i },
  { canonical: 'Puducherry', pattern: /\b(puducherry|pondicherry)\b/i },
];

const STATE_ABBREVIATIONS = {
  mp: 'Madhya Pradesh',
  up: 'Uttar Pradesh',
  mh: 'Maharashtra',
  rj: 'Rajasthan',
  gj: 'Gujarat',
  wb: 'West Bengal',
  tn: 'Tamil Nadu',
  ka: 'Karnataka',
  ap: 'Andhra Pradesh',
  hp: 'Himachal Pradesh',
};

const OCCUPATION_MATCHERS = [
  { type: 'farmer', category: 'agriculture', pattern: /\b(farmer|farming|kisan|kisaan|kheti)\b|किसान|खेती/i },
  { type: 'student', category: 'education', pattern: /\b(student|studying|padhai|college|school|b\.?tech|b\.?sc|b\.?a|diploma|iti)\b|छात्र|छात्रा|विद्यार्थी|पढ़ाई/i },
  { type: 'worker', category: 'labor', pattern: /\b(daily wage|labour|labor|worker|mazdoor)\b|मज़दूर|मजदूर/i },
  { type: 'business', category: 'self_employed', pattern: /\b(business|shopkeeper|self[- ]?employed|entrepreneur|vyapari)\b|व्यापारी/i },
  { type: 'unemployed', category: 'job_seeker', pattern: /\b(unemployed|job seeker|berozgar)\b|बेरोज़गार|बेरोजगार/i },
  { type: 'salaried', category: 'salaried', pattern: /\b(salaried|teacher|employee|naukri)\b/i },
  { type: 'homemaker', category: 'homemaker', pattern: /\b(homemaker|housewife)\b/i },
];

const INTEREST_MATCHERS = [
  { tag: 'scholarship', pattern: /\b(scholarship|fellowship|chhatravritti)\b|छात्रवृत्ति/i },
  { tag: 'agriculture', pattern: /\b(farmer|farming|agriculture|kisan|kisaan|crop)\b|किसान/i },
  { tag: 'housing', pattern: /\b(housing|home|awas|house)\b|आवास/i },
  { tag: 'health', pattern: /\b(health|medical|hospital|swasthya|insurance)\b|स्वास्थ्य/i },
  { tag: 'pension', pattern: /\b(pension|senior citizen|old age)\b|पेंशन/i },
  { tag: 'education', pattern: /\b(education|school|college|padhai)\b|शिक्षा/i },
  { tag: 'employment', pattern: /\b(employment|skill|rojgar|rozgar|loan)\b|रोज़गार/i },
];

const HINDI_NUMBER_WORDS = {
  एक: 1,
  दो: 2,
  तीन: 3,
  चार: 4,
  पांच: 5,
  पाँच: 5,
  छह: 6,
  सात: 7,
  आठ: 8,
  नौ: 9,
  दस: 10,
};

/**
 * Creates a fresh citizen profile following the extensible Phase 5 schema.
 */
export function createEmptyCitizenProfile() {
  return {
    personalInformation: {
      age: null,
      gender: null,
      state: null,
      district: null,
    },
    occupation: {
      type: null,
      category: null,
    },
    economicInformation: {
      annualIncome: null,
      incomeCategory: null,
    },
    socialInformation: {
      category: null,
      disabilityStatus: null,
    },
    interests: [],
    consent: {
      profileCollectionAccepted: false,
      asked: false,
    },
    missingFields: [],
  };
}

function parseAge(clean, pendingField) {
  const explicitMatch =
    clean.match(/\b(\d{1,3})\s*(?:years?\s*old|yrs?|saal)\b/i) ??
    clean.match(/(\d{1,3})\s*(?:साल|वर्ष)/) ??
    clean.match(/\b(?:age|umar)\s*(?:is|hai|:)?\s*(\d{1,3})\b/i) ??
    clean.match(/उम्र\s*(\d{1,3})/);

  const candidate = explicitMatch
    ? Number(explicitMatch[1])
    : pendingField === 'age' && /^\d{1,3}$/.test(clean)
      ? Number(clean)
      : null;

  if (candidate !== null && Number.isInteger(candidate) && candidate >= 1 && candidate <= 120) {
    return candidate;
  }
  return null;
}

function parseAnnualIncome(clean, pendingField) {
  const incomePattern =
    /(?:income|annual income|salary|kamai|aay|आय)\s*(?:is|hai|around|:)?\s*(?:rs\.?|inr|₹)?\s*([\d,.]+|एक|दो|तीन|चार|पाँच|पांच|छह|सात|आठ|नौ|दस)\s*(lakh|lakhs|lac|लाख|thousand|k|हज़ार|हजार|crore)?/i;

  const fallbackRupeePattern =
    /(?:rs\.?|inr|₹)\s*([\d,.]+)\s*(lakh|lakhs|lac|लाख|thousand|k|हज़ार|हजार)?/i;

  const bareFollowUpPattern =
    /^([\d,.]+|एक|दो|तीन|चार|पाँच|पांच)\s*(lakh|lakhs|lac|लाख|thousand|k|हज़ार|हजार)?$/i;

  const match =
    clean.match(incomePattern) ??
    clean.match(fallbackRupeePattern) ??
    (pendingField === 'annualIncome' ? clean.match(bareFollowUpPattern) : null);

  if (!match) {
    return null;
  }

  const rawNum = match[1];
  const baseValue =
    HINDI_NUMBER_WORDS[rawNum] ?? Number(String(rawNum).replace(/,/g, ''));
  if (!Number.isFinite(baseValue) || baseValue < 0) {
    return null;
  }

  const unit = (match[2] || '').toLowerCase();
  if (unit === 'lakh' || unit === 'lakhs' || unit === 'lac' || unit === 'लाख') {
    return Math.round(baseValue * 100000);
  }
  if (unit === 'thousand' || unit === 'k' || unit === 'हज़ार' || unit === 'हजार') {
    return Math.round(baseValue * 1000);
  }
  if (unit === 'crore') {
    return Math.round(baseValue * 10000000);
  }
  return Math.round(baseValue);
}

function parseState(clean, pendingField) {
  for (const entry of STATE_MATCHERS) {
    if (entry.pattern.test(clean)) {
      return entry.canonical;
    }
  }

  if (pendingField === 'state') {
    const abbr = clean.trim().toLowerCase();
    if (STATE_ABBREVIATIONS[abbr]) {
      return STATE_ABBREVIATIONS[abbr];
    }
  }
  return null;
}

function parseDistrict(clean) {
  const match = clean.match(
    /\b(?:district|jila)\s+(?:is\s+)?([A-Za-z]+(?:\s+[A-Za-z]+)?)/i
  );
  return match ? match[1].trim() : null;
}

function parseGender(clean) {
  if (/\b(female|woman)\b|महिला/i.test(clean)) {
    return 'female';
  }
  if (/\b(male|man)\b|पुरुष/i.test(clean)) {
    return 'male';
  }
  if (/\b(transgender)\b/i.test(clean)) {
    return 'transgender';
  }
  return null;
}

/**
 * Extracts ONLY explicitly provided, non-sensitive citizen attributes from a message.
 * Never infers sensitive attributes, never fabricates missing fields, and rejects
 * forbidden credentials (Aadhaar numbers, passwords, OTPs, bank account numbers).
 *
 * @param {Object} params
 * @param {string} params.message
 * @param {Object|null} [params.pendingFollowUp=null]
 * @param {Object} [params.existingProfile]
 * @returns {{ updates: Object, updatedFieldNames: string[], isCorrection: boolean, hasForbiddenSensitiveData: boolean }}
 */
export function extractProfileUpdates({
  message,
  pendingFollowUp = null,
  existingProfile = createEmptyCitizenProfile(),
}) {
  const clean = sanitizeUntrustedInput(message);
  if (!clean) {
    return {
      updates: {},
      updatedFieldNames: [],
      isCorrection: false,
      hasForbiddenSensitiveData: false,
    };
  }

  if (containsForbiddenSensitiveInput(clean)) {
    return {
      updates: {},
      updatedFieldNames: [],
      isCorrection: false,
      hasForbiddenSensitiveData: true,
    };
  }

  const pendingField = pendingFollowUp?.field ?? null;
  const isCorrection = hasCorrectionIntent(clean);
  const updates = {};
  const updatedFieldNames = [];

  const age = parseAge(clean, pendingField);
  if (age !== null && age !== existingProfile.personalInformation?.age) {
    updates.personalInformation = { ...(updates.personalInformation ?? {}), age };
    updatedFieldNames.push('age');
  }

  const state = parseState(clean, pendingField);
  if (state && state !== existingProfile.personalInformation?.state) {
    updates.personalInformation = { ...(updates.personalInformation ?? {}), state };
    updatedFieldNames.push('state');
  }

  const district = parseDistrict(clean);
  if (district && district !== existingProfile.personalInformation?.district) {
    updates.personalInformation = {
      ...(updates.personalInformation ?? {}),
      district,
    };
    updatedFieldNames.push('district');
  }

  const gender = parseGender(clean);
  if (gender && gender !== existingProfile.personalInformation?.gender) {
    updates.personalInformation = { ...(updates.personalInformation ?? {}), gender };
    updatedFieldNames.push('gender');
  }

  for (const occ of OCCUPATION_MATCHERS) {
    if (occ.pattern.test(clean)) {
      if (occ.type !== existingProfile.occupation?.type) {
        updates.occupation = { type: occ.type, category: occ.category };
        updatedFieldNames.push('occupation');
      }
      break;
    }
  }

  const annualIncome = parseAnnualIncome(clean, pendingField);
  if (
    annualIncome !== null &&
    annualIncome !== existingProfile.economicInformation?.annualIncome
  ) {
    updates.economicInformation = { annualIncome };
    updatedFieldNames.push('annualIncome');
  }

  const extractedInterests = [];
  for (const item of INTEREST_MATCHERS) {
    if (
      item.pattern.test(clean) &&
      !(existingProfile.interests ?? []).includes(item.tag)
    ) {
      extractedInterests.push(item.tag);
    }
  }
  if (extractedInterests.length > 0) {
    updates.interests = extractedInterests;
    updatedFieldNames.push('interests');
  }

  return {
    updates,
    updatedFieldNames,
    isCorrection,
    hasForbiddenSensitiveData: false,
  };
}

/**
 * Merges validated profile updates into an immutable copy of the citizen profile.
 */
export function mergeCitizenProfile(profile, updates = {}, missingFields = []) {
  const next = {
    personalInformation: {
      ...profile.personalInformation,
      ...(updates.personalInformation ?? {}),
    },
    occupation: {
      ...profile.occupation,
      ...(updates.occupation ?? {}),
    },
    economicInformation: {
      ...profile.economicInformation,
      ...(updates.economicInformation ?? {}),
    },
    socialInformation: {
      ...profile.socialInformation,
      ...(updates.socialInformation ?? {}),
    },
    interests: Array.from(
      new Set([...(profile.interests ?? []), ...(updates.interests ?? [])])
    ),
    consent: {
      ...profile.consent,
      ...(updates.consent ?? {}),
    },
    missingFields: [...missingFields],
  };

  return next;
}
