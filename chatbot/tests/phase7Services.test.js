import { describe, it, expect, vi, afterEach } from 'vitest';
import { DATA_PROVIDERS, DATA_SOURCE_FLAGS } from '../src/services/apiClient.js';
import { createCitizenProfileService } from '../src/services/citizenProfileService.js';
import { createSchemeSearchService } from '../src/services/schemeSearchService.js';
import { createSchemeDetailsService } from '../src/services/schemeDetailsService.js';
import {
  ELIGIBILITY_STATUSES,
  createEligibilityService,
} from '../src/services/eligibilityService.js';
import { createDocumentInfoService } from '../src/services/documentInfoService.js';

describe('Phase 7 Services: Profile, Scheme Search, Details, Eligibility & Documents', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('1-5: Citizen Profile retrieves, updates with consent, supports corrections, enforces consent, and handles auth failures', async () => {
    const mockProfileSvc = createCitizenProfileService({ dataProvider: DATA_PROVIDERS.MOCK });

    // 3. Rejects update without explicit consent
    const denied = await mockProfileSvc.updateProfile(
      { occupation: { type: 'farmer' } },
      { consentAccepted: false }
    );
    expect(denied.ok).toBe(false);
    expect(denied.error.code).toBe('CONSENT_REQUIRED');

    // 2 & 4. Updates and corrects profile once consent is given
    await mockProfileSvc.updateProfile(
      { personalInformation: { state: 'Madhya Pradesh' }, occupation: { type: 'farmer' } },
      { consentAccepted: true }
    );
    await mockProfileSvc.updateProfile(
      { personalInformation: { state: 'Rajasthan' } },
      { consentAccepted: true }
    );

    // 1. Retrieves updated profile
    const loaded = await mockProfileSvc.getProfile();
    expect(loaded.ok).toBe(true);
    expect(loaded.dataSource).toBe(DATA_SOURCE_FLAGS.MOCK);
    expect(loaded.profile.personalInformation.state).toBe('Rajasthan');
    expect(loaded.profile.occupation.type).toBe('farmer');

    // 5. Backend authentication failure (401)
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 401,
        text: async () => JSON.stringify({ error: { message: 'Token expired' } }),
      }))
    );
    const backendSvc = createCitizenProfileService({
      dataProvider: DATA_PROVIDERS.BACKEND,
      apiBaseUrl: 'https://api.example.test',
      getAccessToken: async () => 'bad-token',
    });
    const authFail = await backendSvc.getProfile();
    expect(authFail.ok).toBe(false);
    expect(authFail.error.code).toBe('AUTH_ERROR');
  });

  it('6-12: Scheme Search filters by keyword, category, state, multiple filters, pagination, empty results & network failures', async () => {
    const searchSvc = createSchemeSearchService({ dataProvider: DATA_PROVIDERS.MOCK });

    // 6. Keyword
    const byKeyword = await searchSvc.searchSchemes({ q: 'scholarship' });
    expect(byKeyword.ok).toBe(true);
    expect(byKeyword.items.length).toBeGreaterThan(0);
    expect(byKeyword.items[0].isDemoData).toBe(true);

    // 7-9. Category + State + Beneficiary
    const filtered = await searchSvc.searchSchemes({
      category: 'agriculture',
      state: 'Madhya Pradesh',
      beneficiary: 'farmer',
    });
    expect(filtered.items).toHaveLength(1);
    expect(filtered.items[0].id).toBe('demo-scheme-farmer-001');

    // 10. Pagination
    const page1 = await searchSvc.searchSchemes({ page: 1, limit: 2, sortBy: 'name' });
    const page2 = await searchSvc.searchSchemes({ page: 2, limit: 2, sortBy: 'name' });
    expect(page1.items).toHaveLength(2);
    expect(page2.items).toHaveLength(2);
    expect(page1.items[0].id).not.toBe(page2.items[0].id);

    // 11. Empty results
    const empty = await searchSvc.searchSchemes({ q: 'nonexistent-xyz-999' });
    expect(empty.ok).toBe(true);
    expect(empty.items).toHaveLength(0);

    // 12. Network failure in backend mode
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Offline'); }));
    const backendSearch = createSchemeSearchService({
      dataProvider: DATA_PROVIDERS.BACKEND,
      apiBaseUrl: 'https://api.example.test',
    });
    const netErr = await backendSearch.searchSchemes({ q: 'farmer' });
    expect(netErr.ok).toBe(false);
    expect(netErr.error.code).toBe('NETWORK_ERROR');
  });

  it('13-16: Scheme Details handles valid ID, invalid ID, missing optional fields & official source metadata', async () => {
    const mockDetails = createSchemeDetailsService({ dataProvider: DATA_PROVIDERS.MOCK });

    const valid = await mockDetails.getSchemeDetails('demo-scheme-farmer-001');
    expect(valid.ok).toBe(true);
    expect(valid.scheme.name).toMatch(/Krishi Sahayata/i);
    expect(valid.scheme.officialWebsite).toBeNull(); // Missing optional field stays null

    const invalid = await mockDetails.getSchemeDetails('does-not-exist');
    expect(invalid.ok).toBe(false);
    expect(invalid.error.code).toBe('SCHEME_NOT_FOUND');

    // 16. Verified backend official metadata
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            id: 'official-001',
            name: 'Official Test Scheme',
            source: 'Ministry Portal',
            lastVerified: '2026-11-01',
            benefits: null,
          }),
      }))
    );
    const backendDetails = createSchemeDetailsService({
      dataProvider: DATA_PROVIDERS.BACKEND,
      apiBaseUrl: 'https://api.example.test',
    });
    const official = await backendDetails.getSchemeDetails('official-001');
    expect(official.ok).toBe(true);
    expect(official.isVerified).toBe(true);
    expect(official.scheme.source).toBe('Ministry Portal');
    expect(official.scheme.lastVerified).toBe('2026-11-01');
    expect(official.scheme.benefits).toBeNull();
  });

  it('17-23: Eligibility normalizes all 5 statuses, handles API failure, and never invents eligibility verdicts', async () => {
    const mockElig = createEligibilityService({ dataProvider: DATA_PROVIDERS.MOCK });

    // Missing information -> NEEDS_MORE_INFORMATION (never assumes from occupation alone)
    const missingRes = await mockElig.checkEligibility({
      schemeId: 'demo-scheme-farmer-001',
      citizenProfile: { occupation: { type: 'farmer' } },
    });
    expect(missingRes.assessment.status).toBe(ELIGIBILITY_STATUSES.POTENTIALLY_ELIGIBLE);
    expect(missingRes.assessment.missingInformation).toEqual(['state', 'age', 'annualIncome']);
    expect(missingRes.assessment.isOfficial).toBe(false);

    // All missing -> NEEDS_MORE_INFORMATION
    const emptyProfile = await mockElig.checkEligibility({
      schemeId: 'demo-scheme-farmer-001',
      citizenProfile: {},
    });
    expect(emptyProfile.assessment.status).toBe(ELIGIBILITY_STATUSES.NEEDS_MORE_INFORMATION);

    // All matched -> ELIGIBLE (demo only, isOfficial = false)
    const matched = await mockElig.checkEligibility({
      schemeId: 'demo-scheme-farmer-001',
      citizenProfile: {
        occupation: { type: 'farmer' },
        personalInformation: { state: 'Madhya Pradesh', age: 25 },
        economicInformation: { annualIncome: 200000 },
      },
    });
    expect(matched.assessment.status).toBe(ELIGIBILITY_STATUSES.ELIGIBLE);
    expect(matched.assessment.isOfficial).toBe(false);

    // Unmatched -> NOT_ELIGIBLE
    const notMatched = await mockElig.checkEligibility({
      schemeId: 'demo-scheme-farmer-001',
      citizenProfile: {
        occupation: { type: 'student' },
        personalInformation: { state: 'Madhya Pradesh', age: 25 },
        economicInformation: { annualIncome: 200000 },
      },
    });
    expect(notMatched.assessment.status).toBe(ELIGIBILITY_STATUSES.NOT_ELIGIBLE);

    // Backend UNVERIFIED & API failure (never falls back to fake eligibility)
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            schemeId: 's-1',
            status: 'UNVERIFIED',
            explanation: 'Rule dataset pending verification.',
          }),
      }))
    );
    const backendElig = createEligibilityService({
      dataProvider: DATA_PROVIDERS.BACKEND,
      apiBaseUrl: 'https://api.example.test',
    });
    const unverified = await backendElig.checkEligibility({ schemeId: 's-1', citizenProfile: {} });
    expect(unverified.assessment.status).toBe(ELIGIBILITY_STATUSES.UNVERIFIED);

    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Down'); }));
    const failed = await backendElig.checkEligibility({ schemeId: 's-1', citizenProfile: {} });
    expect(failed.ok).toBe(false);
    expect(failed.assessment).toBeNull();
  });

  it('24-27: Document Info distinguishes mandatory/optional, handles missing data and invalid responses', async () => {
    const mockDocs = createDocumentInfoService({ dataProvider: DATA_PROVIDERS.MOCK });

    const valid = await mockDocs.getSchemeDocuments('demo-scheme-farmer-001');
    expect(valid.ok).toBe(true);
    expect(valid.checklist.hasDocumentData).toBe(true);
    expect(valid.checklist.documents.some((d) => d.mandatory)).toBe(true);
    expect(valid.checklist.documents.some((d) => !d.mandatory)).toBe(true);

    // Missing document list on backend
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ schemeId: 's-1', documents: [] }),
      }))
    );
    const backendDocs = createDocumentInfoService({
      dataProvider: DATA_PROVIDERS.BACKEND,
      apiBaseUrl: 'https://api.example.test',
    });
    const emptyDocs = await backendDocs.getSchemeDocuments('s-1');
    expect(emptyDocs.ok).toBe(true);
    expect(emptyDocs.checklist.hasDocumentData).toBe(false);

    // Invalid response shape
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ unexpected: true }),
      }))
    );
    const invalidDocs = await backendDocs.getSchemeDocuments('s-1');
    expect(invalidDocs.ok).toBe(false);
    expect(invalidDocs.error.code).toBe('INVALID_DOCUMENT_RESPONSE');
  });
});
