import {
  DATA_PROVIDERS,
  DATA_SOURCE_FLAGS,
  createApiClient,
  resolveDataProviderConfig,
} from './apiClient.js';
import {
  createEmptyCitizenProfile,
  mergeCitizenProfile,
} from '../ai/services/profileExtractionService.js';
import { sanitizeAiProfileUpdates } from '../ai/utils/responseNormalizer.js';

export const DEFAULT_CITIZEN_PROFILE_PATH = '/api/citizens/profile';

/**
 * Normalizes a backend or mock citizen profile payload into the Phase 5 schema.
 */
export function normalizeCitizenProfileResponse(rawProfile = {}) {
  const base = createEmptyCitizenProfile();
  const sanitized = sanitizeAiProfileUpdates(rawProfile);

  return mergeCitizenProfile(base, {
    ...sanitized,
    consent: {
      profileCollectionAccepted: Boolean(
        rawProfile?.consent?.profileCollectionAccepted
      ),
      asked: Boolean(
        rawProfile?.consent?.asked ?? rawProfile?.consent?.profileCollectionAccepted
      ),
    },
  });
}

/**
 * Citizen Profile API service (GET / PUT `/api/citizens/profile`).
 * Enforces explicit consent before synchronizing personal profile data and
 * keeps mock state purely in memory.
 */
export function createCitizenProfileService({
  apiBaseUrl = '',
  endpointPath = DEFAULT_CITIZEN_PROFILE_PATH,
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

  let inMemoryMockProfile = createEmptyCitizenProfile();

  return {
    dataProvider: mode.dataProvider,

    async getProfile(context = {}) {
      if (mode.dataProvider === DATA_PROVIDERS.MOCK) {
        return {
          ok: true,
          profile: inMemoryMockProfile,
          dataSource: DATA_SOURCE_FLAGS.MOCK,
          isVerified: false,
          error: null,
        };
      }

      const res = await client.request(endpointPath, {
        method: 'GET',
        signal: context.signal,
        getAccessToken: context.getAccessToken,
        fallbackErrorMessage: 'Unable to retrieve your citizen profile right now.',
      });

      if (!res.ok) {
        return {
          ok: false,
          profile: null,
          dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
          isVerified: false,
          error: res.error,
        };
      }

      return {
        ok: true,
        profile: normalizeCitizenProfileResponse(res.data?.profile ?? res.data),
        dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
        isVerified: true,
        error: null,
      };
    },

    async updateProfile(profileUpdates = {}, options = {}) {
      const {
        consentAccepted = Boolean(
          profileUpdates?.consent?.profileCollectionAccepted
        ),
        signal,
        getAccessToken: runtimeTokenFn,
      } = options;

      if (!consentAccepted) {
        return {
          ok: false,
          profile: null,
          dataSource:
            mode.dataProvider === DATA_PROVIDERS.MOCK
              ? DATA_SOURCE_FLAGS.MOCK
              : DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
          isVerified: false,
          error: {
            code: 'CONSENT_REQUIRED',
            message:
              'Citizen consent is required before saving personal profile details.',
            retryable: false,
          },
        };
      }

      const safeUpdates = sanitizeAiProfileUpdates(profileUpdates);
      const payloadToSync = {
        ...safeUpdates,
        consent: {
          profileCollectionAccepted: true,
          asked: true,
        },
      };

      if (mode.dataProvider === DATA_PROVIDERS.MOCK) {
        inMemoryMockProfile = mergeCitizenProfile(
          inMemoryMockProfile,
          payloadToSync
        );
        return {
          ok: true,
          profile: inMemoryMockProfile,
          dataSource: DATA_SOURCE_FLAGS.MOCK,
          isVerified: false,
          error: null,
        };
      }

      const res = await client.request(endpointPath, {
        method: 'PUT',
        body: payloadToSync,
        signal,
        getAccessToken: runtimeTokenFn,
        fallbackErrorMessage: 'Unable to update your citizen profile right now.',
      });

      if (!res.ok) {
        return {
          ok: false,
          profile: null,
          dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
          isVerified: false,
          error: res.error,
        };
      }

      return {
        ok: true,
        profile: normalizeCitizenProfileResponse(res.data?.profile ?? res.data),
        dataSource: DATA_SOURCE_FLAGS.VERIFIED_BACKEND,
        isVerified: true,
        error: null,
      };
    },

    resetMockProfile() {
      inMemoryMockProfile = createEmptyCitizenProfile();
    },
  };
}
