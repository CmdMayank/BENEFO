import {
  DATA_SOURCE_FLAGS,
  ELIGIBILITY_STATUSES,
  CONVERSATION_STATUS,
  MESSAGE_ROLES,
  MESSAGE_STATUSES,
  createMessage,
  normalizeConversationResponse,
  createEmptyCitizenProfile,
  mergeCitizenProfile,
  sanitizeAiProfileUpdates,
  containsForbiddenSensitiveInput,
} from 'scheme-sahayak-widget';
import { api } from './api';

function mapBackendSchemeSummary(raw = {}) {
  return {
    id: raw.id || raw.schemeId || '',
    name: raw.name || 'Unnamed Scheme',
    description: raw.shortDescription || raw.fullDescription || null,
    governmentLevel: raw.level || null,
    state: raw.state || null,
    category: raw.sector || raw.category || null,
    department: raw.ministry || null,
    beneficiaries: Array.isArray(raw.tags) ? raw.tags : [],
    benefits:
      raw.financialBenefit ||
      (Array.isArray(raw.benefits) ? raw.benefits.join('; ') : null),
    eligibilitySummary: raw.eligibleAudience || null,
    source: raw.sourcePortal || 'BENEFO Official Policy Registry',
    lastVerified: raw.lastUpdated || null,
    isDemoData: false,
  };
}

function mapBackendSchemeDetails(raw = {}) {
  return {
    id: raw.id || raw.schemeId || '',
    name: raw.name || 'Unnamed Scheme',
    description: raw.fullDescription || raw.shortDescription || null,
    governmentLevel: raw.level || null,
    state: raw.state || null,
    category: raw.sector || raw.category || null,
    department: raw.ministry || null,
    beneficiaries: Array.isArray(raw.tags) ? raw.tags : null,
    benefits:
      Array.isArray(raw.benefits) && raw.benefits.length > 0
        ? raw.benefits
        : raw.financialBenefit || null,
    eligibilityConditions: raw.criteriaSummary || raw.eligibleAudience || null,
    requiredDocuments: Array.isArray(raw.requiredDocuments) ? raw.requiredDocuments : null,
    applicationProcess: Array.isArray(raw.applicationSteps)
      ? raw.applicationSteps
      : null,
    officialWebsite: raw.officialUrl || null,
    applicationUrl: raw.officialUrl || null,
    source: raw.sourcePortal || 'BENEFO Official Policy Registry',
    lastVerified: raw.lastUpdated || null,
    isDemoData: false,
  };
}

function mapBackendEligibilityStatus(rawStatus) {
  const key = String(rawStatus || '').trim().toLowerCase();
  if (key === 'eligible') return ELIGIBILITY_STATUSES.ELIGIBLE;
  if (key === 'not_eligible') return ELIGIBILITY_STATUSES.NOT_ELIGIBLE;
  if (key === 'needs_information' || key === 'more_info_required') {
    return ELIGIBILITY_STATUSES.NEEDS_MORE_INFORMATION;
  }
  return ELIGIBILITY_STATUSES.UNVERIFIED;
}

function toFlatBackendProfilePayload(citizenProfile = {}) {
  const flat = {};
  const personal = citizenProfile.personalInformation || {};
  const location = citizenProfile.location || {};
  const economic = citizenProfile.economicInformation || {};
  const occupation = citizenProfile.occupation || {};
  const housing = citizenProfile.housing || {};
  const assets = citizenProfile.assets || {};

  const fullName = personal.name ?? citizenProfile.fullName;
  if (fullName) flat.fullName = fullName;

  const age = personal.age ?? citizenProfile.age;
  if (typeof age === 'number' && !Number.isNaN(age)) flat.age = age;

  const gender = personal.gender ?? citizenProfile.gender;
  if (gender) flat.gender = gender;

  const category = personal.category ?? citizenProfile.socialCategory;
  if (category) flat.socialCategory = category;

  const state = location.state ?? citizenProfile.state;
  if (state) flat.state = state;

  const district = location.district ?? citizenProfile.district;
  if (district) flat.district = district;

  const residenceType = location.urbanOrRural ?? citizenProfile.residenceType;
  if (residenceType) flat.residenceType = residenceType;

  const annualIncome = economic.annualIncome ?? citizenProfile.annualFamilyIncome;
  if (typeof annualIncome === 'number' && !Number.isNaN(annualIncome)) {
    flat.annualFamilyIncome = annualIncome;
  }

  const occ =
    (typeof occupation === 'object' ? occupation.type : occupation) ??
    citizenProfile.primaryOccupation;
  if (occ) flat.primaryOccupation = occ;

  if (typeof assets.landOwnedAcres === 'number') {
    flat.landHoldingAcres = assets.landOwnedAcres;
    flat.hasCultivableLand = assets.landOwnedAcres > 0;
  }

  if (housing.type) {
    flat.hasPuccaHouse = String(housing.type).toLowerCase().includes('pucca');
  }

  if (typeof citizenProfile.version === 'number') {
    flat.version = citizenProfile.version;
  }

  return flat;
}

function toWidgetCitizenProfile(backendProfile = {}) {
  const base = createEmptyCitizenProfile();
  return mergeCitizenProfile(base, {
    personalInformation: {
      name: backendProfile.fullName ?? null,
      age: backendProfile.age ?? null,
      gender: backendProfile.gender ?? null,
      category: backendProfile.socialCategory ?? null,
    },
    location: {
      state: backendProfile.state ?? null,
      district: backendProfile.district ?? null,
      urbanOrRural: backendProfile.residenceType ?? null,
    },
    economicInformation: {
      annualIncome: backendProfile.annualFamilyIncome ?? null,
    },
    occupation: {
      type: backendProfile.primaryOccupation ?? null,
    },
    housing: {
      type:
        backendProfile.hasPuccaHouse === true
          ? 'Pucca'
          : backendProfile.hasPuccaHouse === false
            ? 'Kutcha'
            : null,
    },
    assets: {
      landOwnedAcres: backendProfile.landHoldingAcres ?? null,
    },
    consent: {
      profileCollectionAccepted: true,
      asked: true,
    },
  });
}

function toServiceError(err, fallbackMessage) {
  return {
    code: err?.code || 'BACKEND_ERROR',
    message: err?.message || fallbackMessage,
    retryable: Boolean(err?.retryable ?? (err?.status >= 500 || err?.status === 0)),
    status: err?.status ?? 500,
  };
}

/**
 * Adapts BENEFO FastAPI `/api/v1` endpoints into the service interface
 * accepted by `SchemeSahayakWidget` (`services` prop).
 * Never falls back silently to mock data on backend failure.
 */
export function createBenefoWidgetServices({
  enableBackendAi = false,
  getAccessToken,
} = {}) {
  let latestProfileVersion = 1;
  let activeConversationId = null;
  let activeConversationVersion = 0;

  const services = {
    schemeSearch: {
      dataProvider: 'backend',
      async searchSchemes(params = {}) {
        const page = Math.max(1, Number(params.page) || 1);
        const limit = Math.max(1, Math.min(50, Number(params.limit) || 10));
        try {
          const res = await api.schemes.list({
            search: params.q || undefined,
            category: params.category || undefined,
            state: params.state || undefined,
          });
          let mapped = (Array.isArray(res?.schemes) ? res.schemes : []).map(
            mapBackendSchemeSummary
          );
          if (params.governmentLevel) {
            const lvl = String(params.governmentLevel).toLowerCase();
            mapped = mapped.filter((s) =>
              String(s.governmentLevel || '').toLowerCase().includes(lvl)
            );
          }
          if (params.sortBy === 'name') {
            mapped = [...mapped].sort((a, b) => a.name.localeCompare(b.name));
          }
          const total = mapped.length;
          const totalPages = Math.max(1, Math.ceil(total / limit));
          const start = (page - 1) * limit;
          return {
            ok: true,
            items: mapped.slice(start, start + limit),
            pagination: { page, limit, total, totalPages },
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: true,
            error: null,
          };
        } catch (err) {
          return {
            ok: false,
            items: [],
            pagination: { page, limit, total: 0, totalPages: 0 },
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: false,
            error: toServiceError(err, 'Unable to search government schemes right now.'),
          };
        }
      },
    },

    schemeDetails: {
      dataProvider: 'backend',
      async getSchemeDetails(schemeId) {
        const cleanId = typeof schemeId === 'string' ? schemeId.trim() : '';
        if (!cleanId) {
          return {
            ok: false,
            scheme: null,
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: false,
            error: {
              code: 'INVALID_SCHEME_ID',
              message: 'A valid scheme identifier is required.',
              retryable: false,
            },
          };
        }
        try {
          const res = await api.schemes.getById(cleanId);
          return {
            ok: true,
            scheme: mapBackendSchemeDetails(res?.scheme || res),
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: Boolean(res?.scheme?.isVerified ?? true),
            error: null,
          };
        } catch (err) {
          return {
            ok: false,
            scheme: null,
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: false,
            error: toServiceError(err, 'Unable to load scheme details right now.'),
          };
        }
      },
    },

    documentInfo: {
      dataProvider: 'backend',
      async getSchemeDocuments(schemeId) {
        const cleanId = typeof schemeId === 'string' ? schemeId.trim() : '';
        if (!cleanId) {
          return {
            ok: false,
            checklist: null,
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: false,
            error: {
              code: 'INVALID_SCHEME_ID',
              message: 'Please select a scheme to view its document checklist.',
              retryable: false,
            },
          };
        }
        try {
          const res = await api.schemes.getDocumentChecklist(cleanId);
          const requirements = Array.isArray(res?.requirements) ? res.requirements : [];
          return {
            ok: true,
            checklist: {
              schemeId: res?.schemeId || cleanId,
              documents: requirements.map((req, idx) => ({
                id: req.id || `doc-${idx + 1}`,
                name: req.label || 'Required Document',
                description:
                  req.status === 'uploaded' && req.matchedDocument
                    ? `Uploaded in vault (${req.matchedDocument.name})`
                    : Array.isArray(req.documentTypeCodes) && req.documentTypeCodes.length > 0
                      ? `Accepted document codes: ${req.documentTypeCodes.join(', ')}`
                      : null,
                mandatory: typeof req.mandatory === 'boolean' ? req.mandatory : true,
                acceptedFormats: ['PDF', 'JPEG', 'PNG'],
                source: 'BENEFO Policy Document Checklist',
              })),
              hasDocumentData: requirements.length > 0,
              lastVerified: null,
              isDemoData: false,
            },
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: true,
            error: null,
          };
        } catch (err) {
          return {
            ok: false,
            checklist: null,
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: false,
            error: toServiceError(err, 'Unable to load required documents right now.'),
          };
        }
      },
    },

    eligibility: {
      dataProvider: 'backend',
      async checkEligibility({ schemeId, citizenProfile = {} } = {}) {
        const cleanId = typeof schemeId === 'string' ? schemeId.trim() : '';
        if (!cleanId) {
          return {
            ok: false,
            assessment: null,
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: false,
            error: {
              code: 'SCHEME_ID_REQUIRED',
              message: 'Please choose a scheme before checking eligibility.',
              retryable: false,
            },
          };
        }

        const flatProfile = toFlatBackendProfilePayload(citizenProfile);
        try {
          const res = await api.eligibility.check(
            cleanId,
            Object.keys(flatProfile).length > 0 ? flatProfile : null
          );
          return {
            ok: true,
            assessment: {
              schemeId: res?.schemeId || cleanId,
              status: mapBackendEligibilityStatus(res?.status),
              matchedCriteria: Array.isArray(res?.satisfiedConditions)
                ? res.satisfiedConditions
                : [],
              unmatchedCriteria: Array.isArray(res?.unsatisfiedConditions)
                ? res.unsatisfiedConditions
                : [],
              missingInformation: Array.isArray(res?.missingFields) && res.missingFields.length > 0
                ? res.missingFields
                : Array.isArray(res?.missingConditions)
                  ? res.missingConditions
                  : [],
              explanation:
                res?.explanation || 'Eligibility evaluated against BENEFO policy rules.',
              source: res?.policyStatus === 'verified' ? 'BENEFO Verified Policy Engine' : 'BENEFO Policy Engine',
              lastVerified: null,
              isOfficial: Boolean(res?.isVerified),
              isDemoData: false,
            },
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: Boolean(res?.isVerified),
            error: null,
          };
        } catch (err) {
          return {
            ok: false,
            assessment: null,
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: false,
            error: toServiceError(err, 'Eligibility service is temporarily unavailable.'),
          };
        }
      },
    },

    citizenProfile: {
      dataProvider: 'backend',
      async getProfile() {
        try {
          const res = await api.profile.getMe();
          latestProfileVersion = res?.profileVersion ?? res?.profile?.version ?? 1;
          return {
            ok: true,
            profile: toWidgetCitizenProfile(res?.profile || {}),
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: true,
            error: null,
          };
        } catch (err) {
          return {
            ok: false,
            profile: null,
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: false,
            error: toServiceError(err, 'Unable to load your citizen profile.'),
          };
        }
      },

      async updateProfile(profileUpdates = {}, options = {}) {
        const consentAccepted = Boolean(
          options?.consentAccepted ?? profileUpdates?.consent?.profileCollectionAccepted
        );
        if (!consentAccepted) {
          return {
            ok: false,
            profile: null,
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: false,
            error: {
              code: 'CONSENT_REQUIRED',
              message: 'Citizen consent is required before saving personal profile details.',
              retryable: false,
            },
          };
        }

        const sanitized = sanitizeAiProfileUpdates(profileUpdates);
        const flatUpdates = {
          ...toFlatBackendProfilePayload(sanitized),
          version: latestProfileVersion,
        };

        try {
          const res = await api.profile.updateMe(flatUpdates);
          latestProfileVersion = res?.profileVersion ?? res?.profile?.version ?? latestProfileVersion + 1;
          return {
            ok: true,
            profile: toWidgetCitizenProfile(res?.profile || flatUpdates),
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: true,
            error: null,
          };
        } catch (err) {
          return {
            ok: false,
            profile: null,
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: false,
            error: toServiceError(err, 'Unable to save profile updates.'),
          };
        }
      },
    },
  };

  if (enableBackendAi) {
    services.conversation = {
      provider: 'gemini',
      dataProvider: 'backend',
      isProviderConfigured: true,
      resetConversation() {
        activeConversationId = null;
        activeConversationVersion = 0;
      },
      async sendMessage(request, runtimeContext = {}) {
        const messageText = String(request?.message ?? '').trim();
        if (containsForbiddenSensitiveInput(messageText)) {
          throw new Error(
            'Please avoid entering sensitive IDs such as Aadhaar, PAN, OTP, or bank account numbers in chat.'
          );
        }

        const tokenProvider = runtimeContext.getAccessToken ?? getAccessToken;
        const token = typeof tokenProvider === 'function' ? await tokenProvider() : null;
        if (!token) {
          throw new Error('Please sign in to your BENEFO account to use the AI backend assistant.');
        }

        const rawLang = String(request?.language || 'auto').trim().toLowerCase();
        const lang = ['auto', 'en', 'hi', 'hinglish'].includes(rawLang) ? rawLang : 'auto';
        const isUuid =
          typeof request?.message_id === 'string' &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
            request.message_id
          );
        const res = await api.voice.chat(messageText, lang, {
          conversationId: activeConversationId,
          conversationVersion: activeConversationId ? activeConversationVersion : null,
          clientMessageId: isUuid ? request.message_id : undefined,
        });

        if (res?.conversationId) activeConversationId = res.conversationId;
        if (typeof res?.conversationVersion === 'number') {
          activeConversationVersion = res.conversationVersion;
        }

        const matched = res?.matchedScheme ? [mapBackendSchemeSummary(res.matchedScheme)] : [];
        const recs = Array.isArray(res?.recommendations)
          ? res.recommendations.map(mapBackendSchemeSummary)
          : [];
        const combinedSchemes = matched.length > 0 ? matched : recs;

        let structuredData = null;
        if (res?.evaluation) {
          structuredData = {
            type: 'eligibility_result',
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: Boolean(res.evaluation.isVerified ?? res?.matchedScheme?.isVerified ?? true),
            schemeName: res?.matchedScheme?.name || res.evaluation.schemeName || res.evaluation.schemeId,
            assessment: {
              schemeId: res.evaluation.schemeId,
              status: mapBackendEligibilityStatus(res.evaluation.status),
              matchedCriteria: res.evaluation.satisfiedConditions || [],
              unmatchedCriteria: res.evaluation.unsatisfiedConditions || [],
              missingInformation: res.evaluation.missingConditions || [],
              explanation: res.evaluation.explanation || '',
              source: res?.matchedScheme?.sourcePortal || 'BENEFO Official Policy Engine',
              isOfficial: Boolean(res.evaluation.isVerified ?? true),
            },
          };
        } else if (Array.isArray(res?.matchedScheme?.requiredDocuments) && res.matchedScheme.requiredDocuments.length > 0) {
          structuredData = {
            type: 'document_checklist',
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: true,
            schemeName: res.matchedScheme.name,
            checklist: {
              schemeId: res.matchedScheme.id,
              hasDocumentData: true,
              documents: res.matchedScheme.requiredDocuments.map((docLabel, idx) => ({
                id: `doc-${idx + 1}`,
                name: typeof docLabel === 'string' ? docLabel : docLabel?.label || 'Required Document',
                mandatory: true,
                acceptedFormats: ['PDF', 'JPEG', 'PNG'],
              })),
            },
          };
        } else if (combinedSchemes.length > 0) {
          structuredData = {
            type: 'scheme_list',
            dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
            isVerified: true,
            items: combinedSchemes,
          };
        }

        return {
          ...normalizeConversationResponse({
            status: CONVERSATION_STATUS.SUCCESS,
            sessionId: activeConversationId,
            replyMessage: createMessage({
              id: res?.messageId,
              role: MESSAGE_ROLES.ASSISTANT,
              content: res?.text || 'No response generated.',
              status: MESSAGE_STATUSES.SENT,
              language: res?.language || lang,
              isDemo: false,
              structuredData,
            }),
            notice:
              res?.providerMode === 'deterministic_fallback'
                ? 'Live Gemini phrasing unavailable on server; showing deterministic policy guidance.'
                : '',
          }),
          aiMeta: {
            language: res?.language || lang,
            provider: res?.providerMode || 'gemini',
            isLiveAI: Boolean(res?.isLiveAI),
          },
        };
      },
    };
  }

  return services;
}
