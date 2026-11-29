import {
  DATA_PROVIDERS,
  DATA_SOURCE_FLAGS,
  createApiClient,
  resolveDataProviderConfig,
} from './apiClient.js';
import { MOCK_SCHEME_CATALOG } from './mockSchemeCatalog.js';

export const DEFAULT_SCHEME_DETAILS_PATH = '/api/schemes';

/**
 * Normalizes a full scheme details payload.
 * Distinguishes missing optional fields (`null`) from explicit zero/none values.
 */
export function normalizeSchemeDetails(raw = {}, isDemo = false) {
  return {
    id: raw.id ?? raw.schemeId ?? '',
    name: raw.name ?? raw.officialName ?? 'Unnamed Scheme',
    description: raw.description ?? null,
    governmentLevel: raw.governmentLevel ?? raw.level ?? null,
    state: raw.state ?? null,
    category: raw.category ?? null,
    department: raw.department ?? null,
    beneficiaries: Array.isArray(raw.beneficiaries) ? raw.beneficiaries : null,
    benefits: raw.benefits ?? null,
    eligibilityConditions:
      raw.eligibilityConditions ?? raw.eligibilitySummary ?? null,
    requiredDocuments: Array.isArray(raw.requiredDocuments)
      ? raw.requiredDocuments
      : Array.isArray(raw.documents)
        ? raw.documents
        : null,
    applicationProcess: raw.applicationProcess ?? null,
    officialWebsite: raw.officialWebsite ?? null,
    applicationUrl: raw.applicationUrl ?? null,
    source: raw.source ?? (isDemo ? 'Demo Mock Catalog (Unverified)' : null),
    lastVerified: raw.lastVerified ?? null,
    isDemoData: Boolean(raw.isDemoData ?? isDemo),
  };
}

/**
 * Government Scheme Details API service (`GET /api/schemes/{schemeId}`).
 */
export function createSchemeDetailsService({
  apiBaseUrl = '',
  basePath = DEFAULT_SCHEME_DETAILS_PATH,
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

    async getSchemeDetails(schemeId, context = {}) {
      const cleanId = typeof schemeId === 'string' ? schemeId.trim() : '';
      if (!cleanId) {
        return {
          ok: false,
          scheme: null,
          dataSource:
            mode.dataProvider === DATA_PROVIDERS.MOCK
              ? DATA_SOURCE_FLAGS.MOCK
              : DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
          isVerified: false,
          error: {
            code: 'INVALID_SCHEME_ID',
            message: 'A valid scheme identifier is required to view scheme details.',
            retryable: false,
          },
        };
      }

      if (mode.dataProvider === DATA_PROVIDERS.MOCK) {
        const found = MOCK_SCHEME_CATALOG.find((item) => item.id === cleanId);
        if (!found) {
          return {
            ok: false,
            scheme: null,
            dataSource: DATA_SOURCE_FLAGS.MOCK,
            isVerified: false,
            error: {
              code: 'SCHEME_NOT_FOUND',
              message: `No scheme details were found for ID "${cleanId}".`,
              retryable: false,
            },
          };
        }

        return {
          ok: true,
          scheme: normalizeSchemeDetails(found, true),
          dataSource: DATA_SOURCE_FLAGS.MOCK,
          isVerified: false,
          error: null,
        };
      }

      const res = await client.request(
        `${basePath.replace(/\/+$/, '')}/${encodeURIComponent(cleanId)}`,
        {
          method: 'GET',
          signal: context.signal,
          getAccessToken: context.getAccessToken,
          fallbackErrorMessage: 'Unable to load scheme details right now.',
        }
      );

      if (!res.ok) {
        return {
          ok: false,
          scheme: null,
          dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
          isVerified: false,
          error: res.error,
        };
      }

      return {
        ok: true,
        scheme: normalizeSchemeDetails(res.data?.scheme ?? res.data, false),
        dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
        isVerified: true,
        error: null,
      };
    },
  };
}
