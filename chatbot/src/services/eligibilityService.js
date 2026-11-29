import {
  DATA_PROVIDERS,
  DATA_SOURCE_FLAGS,
  createApiClient,
  resolveDataProviderConfig,
} from './apiClient.js';
import { MOCK_SCHEME_CATALOG } from './mockSchemeCatalog.js';

export const DEFAULT_ELIGIBILITY_PATH = '/api/eligibility/check';

export const ELIGIBILITY_STATUSES = Object.freeze({
  ELIGIBLE: 'ELIGIBLE',
  NOT_ELIGIBLE: 'NOT_ELIGIBLE',
  POTENTIALLY_ELIGIBLE: 'POTENTIALLY_ELIGIBLE',
  NEEDS_MORE_INFORMATION: 'NEEDS_MORE_INFORMATION',
  UNVERIFIED: 'UNVERIFIED',
});

/**
 * Converts the Phase 5 nested citizen profile into the flat eligibility payload
 * while preserving missing values as `null` (never fabricated).
 */
export function buildEligibilityProfilePayload(citizenProfile = {}) {
  const rawOccupation = citizenProfile.occupation;
  const occupation =
    rawOccupation && typeof rawOccupation === 'object'
      ? rawOccupation.type ?? null
      : rawOccupation ?? null;

  return {
    age: citizenProfile.personalInformation?.age ?? citizenProfile.age ?? null,
    state: citizenProfile.personalInformation?.state ?? citizenProfile.state ?? null,
    district:
      citizenProfile.personalInformation?.district ?? citizenProfile.district ?? null,
    occupation,
    annualIncome:
      citizenProfile.economicInformation?.annualIncome ??
      citizenProfile.annualIncome ??
      null,
    gender: citizenProfile.personalInformation?.gender ?? citizenProfile.gender ?? null,
  };
}

/**
 * Normalizes any eligibility response into a consistent envelope.
 */
export function normalizeEligibilityResponse(raw = {}, fallback = {}) {
  const status = Object.values(ELIGIBILITY_STATUSES).includes(raw.status)
    ? raw.status
    : ELIGIBILITY_STATUSES.UNVERIFIED;

  return {
    schemeId: raw.schemeId ?? fallback.schemeId ?? null,
    status,
    matchedCriteria: Array.isArray(raw.matchedCriteria) ? raw.matchedCriteria : [],
    unmatchedCriteria: Array.isArray(raw.unmatchedCriteria)
      ? raw.unmatchedCriteria
      : [],
    missingInformation: Array.isArray(raw.missingInformation)
      ? raw.missingInformation
      : [],
    explanation:
      typeof raw.explanation === 'string' && raw.explanation.trim()
        ? raw.explanation
        : 'Eligibility assessment details are unavailable.',
    source: raw.source ?? fallback.source ?? null,
    lastVerified: raw.lastVerified ?? null,
    isOfficial: Boolean(raw.isOfficial ?? fallback.isOfficial),
    isDemoData: Boolean(raw.isDemoData ?? fallback.isDemoData),
  };
}

function evaluateMockEligibility(scheme, flatProfile) {
  const rules = scheme.demoEligibilityRules ?? {};
  const matchedCriteria = [];
  const unmatchedCriteria = [];
  const missingInformation = [];

  if (Array.isArray(rules.occupation)) {
    if (!flatProfile.occupation) {
      missingInformation.push('occupation');
    } else if (
      rules.occupation.some(
        (occ) => occ.toLowerCase() === String(flatProfile.occupation).toLowerCase()
      )
    ) {
      matchedCriteria.push(`Occupation matches (${flatProfile.occupation})`);
    } else {
      unmatchedCriteria.push(
        `Occupation (${flatProfile.occupation}) does not match demo requirement (${rules.occupation.join(', ')})`
      );
    }
  }

  if (Array.isArray(rules.state)) {
    if (!flatProfile.state) {
      missingInformation.push('state');
    } else if (
      rules.state.some(
        (st) => st.toLowerCase() === String(flatProfile.state).toLowerCase()
      )
    ) {
      matchedCriteria.push(`State matches (${flatProfile.state})`);
    } else {
      unmatchedCriteria.push(
        `State (${flatProfile.state}) does not match demo requirement (${rules.state.join(', ')})`
      );
    }
  }

  if (typeof rules.minAge === 'number' || typeof rules.maxAge === 'number') {
    if (flatProfile.age === null || flatProfile.age === undefined) {
      missingInformation.push('age');
    } else {
      const minOk =
        typeof rules.minAge !== 'number' || flatProfile.age >= rules.minAge;
      const maxOk =
        typeof rules.maxAge !== 'number' || flatProfile.age <= rules.maxAge;
      if (minOk && maxOk) {
        matchedCriteria.push(`Age (${flatProfile.age}) meets demo age range`);
      } else {
        unmatchedCriteria.push(`Age (${flatProfile.age}) falls outside demo age range`);
      }
    }
  }

  if (typeof rules.maxAnnualIncome === 'number') {
    if (
      flatProfile.annualIncome === null ||
      flatProfile.annualIncome === undefined
    ) {
      missingInformation.push('annualIncome');
    } else if (flatProfile.annualIncome <= rules.maxAnnualIncome) {
      matchedCriteria.push(
        `Annual income (₹${Number(flatProfile.annualIncome).toLocaleString('en-IN')}) is within demo threshold`
      );
    } else {
      unmatchedCriteria.push(
        `Annual income (₹${Number(flatProfile.annualIncome).toLocaleString('en-IN')}) exceeds demo threshold (₹${rules.maxAnnualIncome.toLocaleString('en-IN')})`
      );
    }
  }

  let status = ELIGIBILITY_STATUSES.UNVERIFIED;
  let explanation = '';

  if (unmatchedCriteria.length > 0) {
    status = ELIGIBILITY_STATUSES.NOT_ELIGIBLE;
    explanation =
      '[Demo Assessment — Not Official] One or more demo criteria do not match your current profile. You can correct your details and re-check.';
  } else if (missingInformation.length > 0) {
    status =
      matchedCriteria.length > 0
        ? ELIGIBILITY_STATUSES.POTENTIALLY_ELIGIBLE
        : ELIGIBILITY_STATUSES.NEEDS_MORE_INFORMATION;
    explanation = `[Demo Assessment — Not Official] Additional information is needed before full demo assessment: ${missingInformation.join(', ')}.`;
  } else if (matchedCriteria.length > 0) {
    status = ELIGIBILITY_STATUSES.ELIGIBLE;
    explanation =
      '[Demo Assessment — Not Official] All demo criteria match. Final official verification requires connecting the FastAPI eligibility engine and does not guarantee approval.';
  }

  return normalizeEligibilityResponse(
    {
      schemeId: scheme.id,
      status,
      matchedCriteria,
      unmatchedCriteria,
      missingInformation,
      explanation,
      source: scheme.source,
      lastVerified: null,
      isOfficial: false,
      isDemoData: true,
    },
    { schemeId: scheme.id, isOfficial: false, isDemoData: true }
  );
}

/**
 * Official Eligibility Checker API service (`POST /api/eligibility/check`).
 * Never invents official eligibility verdicts when the backend fails.
 */
export function createEligibilityService({
  apiBaseUrl = '',
  endpointPath = DEFAULT_ELIGIBILITY_PATH,
  dataProvider,
  useMockData,
  getAccessToken,
  timeoutMs,
  transport = null,
} = {}) {
  const mode = resolveDataProviderConfig({ dataProvider, apiBaseUrl, useMockData });
  const client = createApiClient({
    apiBaseUrl: mode.apiBaseUrl,
    getAccessToken,
    timeoutMs,
    transport,
  });

  return {
    dataProvider: mode.dataProvider,

    async checkEligibility({ schemeId, citizenProfile = {} } = {}, context = {}) {
      const cleanId = typeof schemeId === 'string' ? schemeId.trim() : '';
      if (!cleanId) {
        return {
          ok: false,
          assessment: null,
          dataSource:
            mode.dataProvider === DATA_PROVIDERS.MOCK
              ? DATA_SOURCE_FLAGS.MOCK
              : DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
          isVerified: false,
          error: {
            code: 'SCHEME_ID_REQUIRED',
            message: 'Please select a scheme before checking eligibility.',
            retryable: false,
          },
        };
      }

      const flatProfile = buildEligibilityProfilePayload(citizenProfile);

      if (mode.dataProvider === DATA_PROVIDERS.MOCK) {
        const scheme = MOCK_SCHEME_CATALOG.find((item) => item.id === cleanId);
        if (!scheme) {
          return {
            ok: false,
            assessment: null,
            dataSource: DATA_SOURCE_FLAGS.MOCK,
            isVerified: false,
            error: {
              code: 'SCHEME_NOT_FOUND',
              message: `No demo scheme found for ID "${cleanId}".`,
              retryable: false,
            },
          };
        }

        return {
          ok: true,
          assessment: evaluateMockEligibility(scheme, flatProfile),
          dataSource: DATA_SOURCE_FLAGS.MOCK,
          isVerified: false,
          error: null,
        };
      }

      const res = await client.request(endpointPath, {
        method: 'POST',
        body: {
          schemeId: cleanId,
          citizenProfile: flatProfile,
        },
        signal: context.signal,
        getAccessToken: context.getAccessToken,
        fallbackErrorMessage:
          'Eligibility verification service is currently unavailable. Please try again later.',
      });

      if (!res.ok) {
        return {
          ok: false,
          assessment: null,
          dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
          isVerified: false,
          error: res.error,
        };
      }

      return {
        ok: true,
        assessment: normalizeEligibilityResponse(res.data, {
          schemeId: cleanId,
          isOfficial: true,
          isDemoData: false,
        }),
        dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
        isVerified: true,
        error: null,
      };
    },
  };
}
