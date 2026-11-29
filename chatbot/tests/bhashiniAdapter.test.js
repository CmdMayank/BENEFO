import { describe, it, expect, vi, afterEach } from 'vitest';
import { ASR_STATUS, createAsrAdapter, normalizeAsrResponse } from '../src/services/asrAdapter.js';
import {
  DEFAULT_TRANSCRIPTION_PATH,
  createBhashiniAsrAdapter,
  resolveBhashiniLanguageCode,
} from '../src/services/bhashiniAdapter.js';

describe('ASR & BHASHINI Adapter Contracts', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('stays unconfigured and never generates fake transcripts when backend is absent', async () => {
    const adapter = createBhashiniAsrAdapter();
    expect(adapter.isConfigured).toBe(false);
    expect(adapter.provider).toBe('bhashini');

    const result = await adapter.transcribe(
      { blob: new Blob(['audio'], { type: 'audio/webm' }), mimeType: 'audio/webm', durationMs: 1200 },
      { language: 'hi' }
    );

    expect(result.status).toBe(ASR_STATUS.UNCONFIGURED);
    expect(result.transcript).toBeNull();
    expect(result.error?.code).toBe('ASR_UNCONFIGURED');
  });

  it('posts multipart FormData to /api/voice/transcribe with auth header when configured', async () => {
    const fetchMock = vi.fn(async (url, init) => {
      expect(url).toBe(`https://api.example.test${DEFAULT_TRANSCRIPTION_PATH}`);
      expect(init.method).toBe('POST');
      expect(init.headers.Authorization).toBe('Bearer host-jwt');
      expect(init.body.get('language')).toBe('hi');
      expect(init.body.get('sessionId')).toBe('sess-42');
      expect(init.body.get('audio')).toBeTruthy();

      return {
        ok: true,
        status: 200,
        json: async () => ({
          transcript: 'Mujhe kisaan yojana ke baare mein bataiye',
          language: 'hi',
          provider: 'bhashini',
          requestId: 'req-99',
        }),
      };
    });

    vi.stubGlobal('fetch', fetchMock);

    const adapter = createBhashiniAsrAdapter({
      apiBaseUrl: 'https://api.example.test/',
      enableBackendFetch: true,
      getAccessToken: async () => 'host-jwt',
    });

    expect(adapter.isConfigured).toBe(true);

    const result = await adapter.transcribe(
      { blob: new Blob(['audio'], { type: 'audio/webm' }), mimeType: 'audio/webm', durationMs: 2200 },
      { language: 'hi-IN', sessionId: 'sess-42' }
    );

    expect(result).toMatchObject({
      status: ASR_STATUS.SUCCESS,
      transcript: 'Mujhe kisaan yojana ke baare mein bataiye',
      language: 'hi',
      provider: 'bhashini',
      requestId: 'req-99',
      error: null,
    });
  });

  it('normalizes backend validation/transcription errors with retryable flag', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 502,
        json: async () => ({
          error: {
            code: 'TRANSCRIPTION_FAILED',
            message: 'Speech could not be transcribed.',
            retryable: true,
          },
        }),
      }))
    );

    const adapter = createBhashiniAsrAdapter({
      apiBaseUrl: 'https://api.example.test',
      enableBackendFetch: true,
    });

    const result = await adapter.transcribe(
      { blob: new Blob(['audio'], { type: 'audio/webm' }), durationMs: 1000 },
      { language: 'en' }
    );

    expect(result.status).toBe(ASR_STATUS.ERROR);
    expect(result.transcript).toBeNull();
    expect(result.error).toEqual({
      code: 'TRANSCRIPTION_FAILED',
      message: 'Speech could not be transcribed.',
      retryable: true,
    });
  });

  it('rejects empty transcript responses from backend', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          transcript: '   ',
          language: 'hi',
          provider: 'bhashini',
        }),
      }))
    );

    const adapter = createBhashiniAsrAdapter({
      apiBaseUrl: 'https://api.example.test',
      enableBackendFetch: true,
    });

    const result = await adapter.transcribe(
      { blob: new Blob(['audio'], { type: 'audio/webm' }), durationMs: 1000 },
      { language: 'hi' }
    );

    expect(result.status).toBe(ASR_STATUS.ERROR);
    expect(result.transcript).toBeNull();
    expect(result.error?.code).toBe('EMPTY_TRANSCRIPT');
    expect(result.error?.retryable).toBe(true);
  });

  it('handles network failures and transcription timeouts gracefully', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      })
    );

    const adapter = createBhashiniAsrAdapter({
      apiBaseUrl: 'https://api.example.test',
      enableBackendFetch: true,
    });

    const netErr = await adapter.transcribe(
      { blob: new Blob(['audio'], { type: 'audio/webm' }), durationMs: 1000 },
      { language: 'en' }
    );
    expect(netErr.error?.code).toBe('NETWORK_ERROR');
    expect(netErr.error?.retryable).toBe(true);

    vi.stubGlobal(
      'fetch',
      vi.fn((_url, init) => {
        return new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () => {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            reject(err);
          });
        });
      })
    );

    const timeoutAdapter = createBhashiniAsrAdapter({
      apiBaseUrl: 'https://api.example.test',
      enableBackendFetch: true,
      timeoutMs: 15,
    });

    const timeoutRes = await timeoutAdapter.transcribe(
      { blob: new Blob(['audio'], { type: 'audio/webm' }), durationMs: 1000 },
      { language: 'en' }
    );
    expect(timeoutRes.error?.code).toBe('TRANSCRIPTION_TIMEOUT');
    expect(timeoutRes.error?.retryable).toBe(true);
  });

  it('normalizes language codes, rejects unsupported languages, and handles cancellation safely', async () => {
    expect(resolveBhashiniLanguageCode('hi-IN')).toBe('hi');
    expect(resolveBhashiniLanguageCode('en-IN')).toBe('en');
    expect(resolveBhashiniLanguageCode('hinglish')).toBe('hi');
    expect(resolveBhashiniLanguageCode('fr')).toBeNull();

    const invalid = await createAsrAdapter().transcribe(null);
    expect(invalid.status).toBe(ASR_STATUS.ERROR);
    expect(normalizeAsrResponse({ status: ASR_STATUS.SUCCESS, transcript: '' }).transcript).toBeNull();

    const configured = createBhashiniAsrAdapter({
      apiBaseUrl: 'https://api.example.test',
      enableBackendFetch: true,
    });
    const unsupported = await configured.transcribe(
      { blob: new Blob(['audio'], { type: 'audio/webm' }), durationMs: 1000 },
      { language: 'fr' }
    );
    expect(unsupported.status).toBe(ASR_STATUS.UNSUPPORTED);
    expect(unsupported.error?.code).toBe('UNSUPPORTED_LANGUAGE');

    vi.stubGlobal(
      'fetch',
      vi.fn((_url, init) => new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => {
          const err = new Error('Cancelled');
          err.name = 'AbortError';
          reject(err);
        });
      }))
    );
    const abortController = new AbortController();
    const pending = configured.transcribe(
      { blob: new Blob(['audio'], { type: 'audio/webm' }), durationMs: 1000 },
      { language: 'en', signal: abortController.signal }
    );
    abortController.abort();
    const cancelled = await pending;
    expect(cancelled.status).toBe(ASR_STATUS.ERROR);
    expect(cancelled.error?.code).toBe('TRANSCRIPTION_CANCELLED');
  });
});
