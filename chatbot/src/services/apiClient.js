/**
 * Centralized HTTP API client and provider-mode configuration for Phase 7 services.
 * Reuses host-supplied `apiBaseUrl` and `getAccessToken` without embedding secrets
 * or persisting sensitive information in browser storage.
 */

export const DATA_PROVIDERS = Object.freeze({
  MOCK: 'mock',
  BACKEND: 'backend',
});

export const DATA_SOURCE_FLAGS = Object.freeze({
  MOCK: 'mock',
  VERIFIED_BACKEND: 'verified_backend',
});

export const DEFAULT_API_TIMEOUT_MS = 15000;

/**
 * Resolves the active data provider configuration without silently mixing mock and real data.
 */
export function resolveDataProviderConfig({
  dataProvider,
  apiBaseUrl = '',
  useMockData,
} = {}) {
  if (dataProvider === DATA_PROVIDERS.BACKEND || useMockData === false) {
    return {
      dataProvider: DATA_PROVIDERS.BACKEND,
      apiBaseUrl: String(apiBaseUrl || '').trim(),
      useMockData: false,
    };
  }

  return {
    dataProvider: DATA_PROVIDERS.MOCK,
    apiBaseUrl: String(apiBaseUrl || '').trim(),
    useMockData: true,
  };
}

export function normalizeApiError(statusCode, payload, fallbackMessage) {
  const backendError = payload?.error;

  if (statusCode === 401 || statusCode === 403) {
    return {
      code: backendError?.code ?? 'AUTH_ERROR',
      message:
        backendError?.message ??
        'Authentication required or expired. Please sign in again.',
      statusCode,
      retryable: false,
    };
  }

  if (statusCode === 404) {
    return {
      code: backendError?.code ?? 'NOT_FOUND',
      message: backendError?.message ?? 'Requested resource was not found.',
      statusCode,
      retryable: false,
    };
  }

  return {
    code: backendError?.code ?? (statusCode ? `HTTP_${statusCode}` : 'API_ERROR'),
    message:
      (typeof backendError?.message === 'string' && backendError.message.trim()
        ? backendError.message
        : null) ??
      fallbackMessage ??
      'Service is currently unavailable. Please try again.',
    statusCode: statusCode ?? null,
    retryable:
      typeof backendError?.retryable === 'boolean'
        ? backendError.retryable
        : !statusCode || statusCode >= 500 || statusCode === 429,
  };
}

/**
 * Creates a reusable HTTP client for FastAPI endpoints with timeout, cancellation,
 * auth header injection, and consistent error normalization.
 */
export function createApiClient({
  apiBaseUrl = '',
  getAccessToken,
  timeoutMs = DEFAULT_API_TIMEOUT_MS,
  transport = null,
} = {}) {
  const baseUrl = String(apiBaseUrl || '').replace(/\/+$/, '');
  const hasCustomTransport = typeof transport === 'function';

  return {
    isConfigured: hasCustomTransport || Boolean(baseUrl),
    baseUrl,

    async request(path, options = {}) {
      const {
        method = 'GET',
        query = null,
        body = null,
        headers: extraHeaders = {},
        signal: externalSignal,
        fallbackErrorMessage,
      } = options;

      if (!hasCustomTransport && !baseUrl) {
        return {
          ok: false,
          data: null,
          error: {
            code: 'BACKEND_UNCONFIGURED',
            message:
              'Backend API base URL is not configured yet.',
            statusCode: null,
            retryable: false,
          },
        };
      }

      const tokenProvider = options.getAccessToken ?? getAccessToken;
      const token =
        typeof tokenProvider === 'function' ? await tokenProvider() : null;

      const normalizedPath = path.startsWith('/') ? path : `/${path}`;
      let queryString = '';
      if (query && typeof query === 'object') {
        const searchParams = new URLSearchParams();
        for (const [key, value] of Object.entries(query)) {
          if (value !== undefined && value !== null && String(value).trim() !== '') {
            searchParams.set(key, String(value));
          }
        }
        const serialized = searchParams.toString();
        if (serialized) {
          queryString = `?${serialized}`;
        }
      }

      const fullUrl = `${baseUrl}${normalizedPath}${queryString}`;
      const headers = {
        ...(body !== null ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extraHeaders,
      };

      if (hasCustomTransport) {
        try {
          const raw = await transport({
            url: fullUrl,
            path: normalizedPath,
            method,
            query,
            body,
            headers,
            signal: externalSignal,
          });
          if (raw?.error) {
            return {
              ok: false,
              data: null,
              error: normalizeApiError(raw.statusCode ?? 400, raw, fallbackErrorMessage),
            };
          }
          return { ok: true, data: raw?.data ?? raw, error: null };
        } catch (err) {
          return {
            ok: false,
            data: null,
            error: {
              code: err?.name === 'AbortError' ? 'REQUEST_CANCELLED' : 'NETWORK_ERROR',
              message:
                err instanceof Error && err.message
                  ? err.message
                  : 'Network error while communicating with backend.',
              statusCode: null,
              retryable: true,
            },
          };
        }
      }

      const controller = new AbortController();
      let timedOut = false;
      const timeoutHandle =
        timeoutMs > 0
          ? setTimeout(() => {
              timedOut = true;
              controller.abort();
            }, timeoutMs)
          : null;

      const onExternalAbort = () => controller.abort();
      if (externalSignal) {
        if (externalSignal.aborted) {
          controller.abort();
        } else {
          externalSignal.addEventListener('abort', onExternalAbort, { once: true });
        }
      }

      try {
        const response = await fetch(fullUrl, {
          method,
          headers,
          body: body !== null ? JSON.stringify(body) : undefined,
          signal: controller.signal,
        });

        let payload = null;
        try {
          const text = await response.text();
          payload = text ? JSON.parse(text) : {};
        } catch {
          return {
            ok: false,
            data: null,
            error: {
              code: 'INVALID_API_RESPONSE',
              message: 'Backend returned an invalid JSON response.',
              statusCode: response.status,
              retryable: true,
            },
          };
        }

        if (!response.ok) {
          return {
            ok: false,
            data: null,
            error: normalizeApiError(response.status, payload, fallbackErrorMessage),
          };
        }

        return { ok: true, data: payload, error: null };
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return {
            ok: false,
            data: null,
            error: timedOut
              ? {
                  code: 'NETWORK_TIMEOUT',
                  message: 'Request timed out. Please try again.',
                  statusCode: null,
                  retryable: true,
                }
              : {
                  code: 'REQUEST_CANCELLED',
                  message: 'Request was cancelled.',
                  statusCode: null,
                  retryable: true,
                },
          };
        }

        return {
          ok: false,
          data: null,
          error: {
            code: 'NETWORK_ERROR',
            message:
              'Network connection error while reaching the backend service.',
            statusCode: null,
            retryable: true,
          },
        };
      } finally {
        if (timeoutHandle) {
          clearTimeout(timeoutHandle);
        }
        if (externalSignal) {
          externalSignal.removeEventListener('abort', onExternalAbort);
        }
      }
    },
  };
}
