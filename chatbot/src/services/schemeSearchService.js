import {
  DATA_PROVIDERS,
  DATA_SOURCE_FLAGS,
  createApiClient,
  resolveDataProviderConfig,
} from './apiClient.js';
import { MOCK_SCHEME_CATALOG } from './mockSchemeCatalog.js';

export const DEFAULT_SCHEME_SEARCH_PATH = '/api/schemes';

/**
 * Normalizes a single scheme summary item from mock or backend API.
 */
export function normalizeSchemeSummary(raw = {}, isDemo = false) {
  return {
    id: raw.id ?? raw.schemeId ?? '',
    name: raw.name ?? raw.officialName ?? 'Unnamed Scheme',
    description: raw.description ?? null,
    governmentLevel: raw.governmentLevel ?? raw.level ?? null,
    state: raw.state ?? null,
    category: raw.category ?? null,
    department: raw.department ?? null,
    beneficiaries: Array.isArray(raw.beneficiaries) ? raw.beneficiaries : [],
    benefits: raw.benefits ?? null,
    eligibilitySummary: raw.eligibilitySummary ?? null,
    source: raw.source ?? (isDemo ? 'Demo Mock Catalog (Unverified)' : null),
    lastVerified: raw.lastVerified ?? null,
    isDemoData: Boolean(raw.isDemoData ?? isDemo),
  };
}

function matchesMockQuery(scheme, params) {
  const {
    q = '',
    category = '',
    governmentLevel = '',
    state = '',
    beneficiary = '',
    department = '',
  } = params;

  if (category && String(scheme.category).toLowerCase() !== String(category).toLowerCase()) {
    return false;
  }

  if (
    governmentLevel &&
    !String(scheme.governmentLevel || '')
      .toLowerCase()
      .includes(String(governmentLevel).toLowerCase())
  ) {
    return false;
  }

  if (
    state &&
    scheme.state &&
    scheme.state.toLowerCase() !== 'all states' &&
    scheme.state.toLowerCase() !== String(state).toLowerCase()
  ) {
    return false;
  }

  if (beneficiary) {
    const target = String(beneficiary).toLowerCase();
    const matchedBeneficiary = (scheme.beneficiaries ?? []).some((b) =>
      b.toLowerCase().includes(target)
    );
    if (!matchedBeneficiary) {
      return false;
    }
  }

  if (
    department &&
    !String(scheme.department || '')
      .toLowerCase()
      .includes(String(department).toLowerCase())
  ) {
    return false;
  }

  if (q && String(q).trim()) {
    const terms = String(q)
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    const haystack = [
      scheme.name,
      scheme.description,
      scheme.category,
      scheme.state,
      scheme.department,
      ...(scheme.beneficiaries ?? []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    if (terms.length > 0 && !terms.some((term) => haystack.includes(term))) {
      return false;
    }
  }

  return true;
}

/**
 * Government Scheme Search API service (`GET /api/schemes`).
 */
export function createSchemeSearchService({
  apiBaseUrl = '',
  endpointPath = DEFAULT_SCHEME_SEARCH_PATH,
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

    async searchSchemes(params = {}, context = {}) {
      const page = Math.max(1, Number(params.page) || 1);
      const limit = Math.max(1, Math.min(50, Number(params.limit) || 10));

      if (mode.dataProvider === DATA_PROVIDERS.MOCK) {
        let matched = MOCK_SCHEME_CATALOG.filter((item) =>
          matchesMockQuery(item, params)
        );

        if (params.sortBy === 'name') {
          matched = [...matched].sort((a, b) => a.name.localeCompare(b.name));
        }

        const total = matched.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const start = (page - 1) * limit;
        const paged = matched
          .slice(start, start + limit)
          .map((item) => normalizeSchemeSummary(item, true));

        return {
          ok: true,
          items: paged,
          pagination: { page, limit, total, totalPages },
          dataSource: DATA_SOURCE_FLAGS.MOCK,
          isVerified: false,
          error: null,
        };
      }

      const res = await client.request(endpointPath, {
        method: 'GET',
        query: {
          q: params.q,
          category: params.category,
          governmentLevel: params.governmentLevel,
          state: params.state,
          beneficiary: params.beneficiary,
          department: params.department,
          sortBy: params.sortBy,
          page,
          limit,
        },
        signal: context.signal,
        getAccessToken: context.getAccessToken,
        fallbackErrorMessage: 'Unable to search government schemes right now.',
      });

      if (!res.ok) {
        return {
          ok: false,
          items: [],
          pagination: { page, limit, total: 0, totalPages: 0 },
          dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
          isVerified: false,
          error: res.error,
        };
      }

      const rawItems = Array.isArray(res.data?.items)
        ? res.data.items
        : Array.isArray(res.data?.schemes)
          ? res.data.schemes
          : Array.isArray(res.data)
            ? res.data
            : [];

      const items = rawItems.map((item) => normalizeSchemeSummary(item, false));
      const total = Number(res.data?.pagination?.total ?? res.data?.total ?? items.length);
      const totalPages = Number(
        res.data?.pagination?.totalPages ?? Math.max(1, Math.ceil(total / limit))
      );

      return {
        ok: true,
        items,
        pagination: { page, limit, total, totalPages },
        dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
        isVerified: true,
        error: null,
      };
    },
  };
}
