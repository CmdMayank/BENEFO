import {
  DATA_PROVIDERS,
  DATA_SOURCE_FLAGS,
  createApiClient,
  resolveDataProviderConfig,
} from './apiClient.js';
import { MOCK_SCHEME_CATALOG } from './mockSchemeCatalog.js';

export const DEFAULT_DOCUMENTS_BASE_PATH = '/api/schemes';

/**
 * Normalizes a scheme document checklist response.
 */
export function normalizeDocumentsResponse(raw = {}, fallback = {}) {
  const rawDocs = Array.isArray(raw.documents) ? raw.documents : null;

  return {
    schemeId: raw.schemeId ?? fallback.schemeId ?? null,
    documents: rawDocs
      ? rawDocs.map((doc, idx) => ({
          id: doc.id ?? `doc-${idx + 1}`,
          name: doc.name ?? 'Required Document',
          description: doc.description ?? null,
          mandatory: typeof doc.mandatory === 'boolean' ? doc.mandatory : true,
          acceptedFormats: Array.isArray(doc.acceptedFormats)
            ? doc.acceptedFormats
            : [],
          source: doc.source ?? fallback.source ?? null,
        }))
      : [],
    hasDocumentData: Boolean(rawDocs && rawDocs.length > 0),
    lastVerified: raw.lastVerified ?? null,
    isDemoData: Boolean(raw.isDemoData ?? fallback.isDemoData),
  };
}

/**
 * Government Scheme Document Information API service (`GET /api/schemes/{schemeId}/documents`).
 */
export function createDocumentInfoService({
  apiBaseUrl = '',
  basePath = DEFAULT_DOCUMENTS_BASE_PATH,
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

    async getSchemeDocuments(schemeId, context = {}) {
      const cleanId = typeof schemeId === 'string' ? schemeId.trim() : '';
      if (!cleanId) {
        return {
          ok: false,
          checklist: null,
          dataSource:
            mode.dataProvider === DATA_PROVIDERS.MOCK
              ? DATA_SOURCE_FLAGS.MOCK
              : DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
          isVerified: false,
          error: {
            code: 'INVALID_SCHEME_ID',
            message: 'Please select a scheme to view its required document checklist.',
            retryable: false,
          },
        };
      }

      if (mode.dataProvider === DATA_PROVIDERS.MOCK) {
        const scheme = MOCK_SCHEME_CATALOG.find((item) => item.id === cleanId);
        if (!scheme) {
          return {
            ok: false,
            checklist: null,
            dataSource: DATA_SOURCE_FLAGS.MOCK,
            isVerified: false,
            error: {
              code: 'SCHEME_NOT_FOUND',
              message: `No document checklist found for scheme "${cleanId}".`,
              retryable: false,
            },
          };
        }

        return {
          ok: true,
          checklist: normalizeDocumentsResponse(
            {
              schemeId: scheme.id,
              documents: scheme.documents,
              lastVerified: scheme.lastVerified,
              isDemoData: true,
            },
            { schemeId: scheme.id, source: scheme.source, isDemoData: true }
          ),
          dataSource: DATA_SOURCE_FLAGS.MOCK,
          isVerified: false,
          error: null,
        };
      }

      const res = await client.request(
        `${basePath.replace(/\/+$/, '')}/${encodeURIComponent(cleanId)}/documents`,
        {
          method: 'GET',
          signal: context.signal,
          getAccessToken: context.getAccessToken,
          fallbackErrorMessage:
            'Unable to retrieve document requirements for this scheme right now.',
        }
      );

      if (!res.ok) {
        return {
          ok: false,
          checklist: null,
          dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
          isVerified: false,
          error: res.error,
        };
      }

      if (!Array.isArray(res.data?.documents)) {
        return {
          ok: false,
          checklist: null,
          dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
          isVerified: false,
          error: {
            code: 'INVALID_DOCUMENT_RESPONSE',
            message: 'Document requirements response format was invalid.',
            retryable: true,
          },
        };
      }

      return {
        ok: true,
        checklist: normalizeDocumentsResponse(res.data, {
          schemeId: cleanId,
          isDemoData: false,
        }),
        dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
        isVerified: true,
        error: null,
      };
    },
  };
}
