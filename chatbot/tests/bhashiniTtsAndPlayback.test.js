import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  DEFAULT_TTS_PATH,
  TTS_STATUS,
  createBhashiniTtsAdapter,
  resolveTtsLanguageCode,
} from '../src/services/bhashiniTtsAdapter.js';
import {
  PLAYBACK_STATES,
  createAudioPlaybackService,
} from '../src/services/audioPlaybackService.js';

describe('Phase 6: BHASHINI TTS Adapter & Audio Playback Service', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('10-12: synthesizes Hindi and English speech via POST /api/voice/synthesize (JSON and binary stream)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        expect(url).toBe(`https://api.example.test${DEFAULT_TTS_PATH}`);
        expect(init.method).toBe('POST');
        expect(init.headers.Authorization).toBe('Bearer tts-token');
        const body = JSON.parse(init.body);
        expect(['hi', 'en']).toContain(body.language);
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({
            audio: 'data:audio/mpeg;base64,SUQz',
            mimeType: 'audio/mpeg',
            language: body.language,
            provider: 'bhashini',
            requestId: 'tts-1',
          }),
        };
      })
    );

    const adapter = createBhashiniTtsAdapter({
      apiBaseUrl: 'https://api.example.test',
      enableBackendTts: true,
      getAccessToken: async () => 'tts-token',
    });

    const hiRes = await adapter.synthesize({ text: 'नमस्ते', language: 'hi', sessionId: 's1' });
    expect(hiRes.status).toBe(TTS_STATUS.SUCCESS);
    expect(hiRes.audioUrl).toBe('data:audio/mpeg;base64,SUQz');
    expect(hiRes.language).toBe('hi');

    const enRes = await adapter.synthesize({ text: 'Hello', language: 'en' });
    expect(enRes.status).toBe(TTS_STATUS.SUCCESS);
    expect(enRes.language).toBe('en');

    // Binary audio response support
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:binary-tts-url'),
      revokeObjectURL: vi.fn(),
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        headers: {
          get: (name) => (name.toLowerCase() === 'content-type' ? 'audio/wav' : 'req-bin-1'),
        },
        blob: async () => new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/wav' }),
      }))
    );

    const binRes = await adapter.synthesize({ text: 'Namaste', language: 'hinglish' });
    expect(binRes.status).toBe(TTS_STATUS.SUCCESS);
    expect(binRes.audioUrl).toBe('blob:binary-tts-url');
    expect(binRes.isObjectUrl).toBe(true);
    expect(resolveTtsLanguageCode('hinglish')).toBe('hi');
  });

  it('13-17: handles invalid audio, unconfigured state, network failures, timeouts, and cancellation', async () => {
    // 14. Unconfigured state
    const unconfigured = createBhashiniTtsAdapter();
    expect(unconfigured.isConfigured).toBe(false);
    const unconfRes = await unconfigured.synthesize({ text: 'Namaste', language: 'hi' });
    expect(unconfRes.status).toBe(TTS_STATUS.UNCONFIGURED);
    expect(unconfRes.audioUrl).toBeNull();

    // 13. Invalid audio response
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ audio: 'not-valid-audio-format###' }),
      }))
    );
    const configured = createBhashiniTtsAdapter({
      apiBaseUrl: 'https://api.example.test',
      enableBackendTts: true,
    });
    const invalidRes = await configured.synthesize({ text: 'Hello', language: 'en' });
    expect(invalidRes.status).toBe(TTS_STATUS.ERROR);
    expect(invalidRes.error?.code).toBe('INVALID_AUDIO_RESPONSE');

    // 15. Network failure
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed'); }));
    const netRes = await configured.synthesize({ text: 'Hello', language: 'en' });
    expect(netRes.error?.code).toBe('NETWORK_ERROR');

    // 16. Timeout
    vi.stubGlobal(
      'fetch',
      vi.fn((_url, init) => new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => {
          const e = new Error('Aborted');
          e.name = 'AbortError';
          reject(e);
        });
      }))
    );
    const timeoutTts = createBhashiniTtsAdapter({
      apiBaseUrl: 'https://api.example.test',
      enableBackendTts: true,
      timeoutMs: 15,
    });
    const timeoutRes = await timeoutTts.synthesize({ text: 'Hello', language: 'en' });
    expect(timeoutRes.error?.code).toBe('TTS_TIMEOUT');

    // 17. Cancellation
    const abortCtrl = new AbortController();
    const pending = configured.synthesize(
      { text: 'Hello', language: 'en' },
      { signal: abortCtrl.signal }
    );
    abortCtrl.abort();
    const cancelRes = await pending;
    expect(cancelRes.error?.code).toBe('TTS_CANCELLED');
  });

  it('18-23: plays, pauses, resumes, stops, replays, and interrupts previous playback when switching messages', async () => {
    const instances = [];
    class MockAudio {
      constructor(src) {
        this.src = src;
        this.currentTime = 0;
        this.listeners = {};
        this.play = vi.fn(async () => {});
        this.pause = vi.fn(() => {});
        instances.push(this);
      }
      addEventListener(type, fn) {
        this.listeners[type] = fn;
      }
      removeEventListener(type) {
        delete this.listeners[type];
      }
    }
    vi.stubGlobal('Audio', MockAudio);

    const player = createAudioPlaybackService();
    const states = [];

    await player.play({
      messageId: 'm1',
      audioUrl: 'data:audio/mpeg;base64,AAA',
      onStateChange: (state, id) => states.push(`${id}:${state}`),
    });
    expect(player.getActiveMessageId()).toBe('m1');
    expect(states).toContain('m1:playing');

    player.pause();
    expect(instances[0].pause).toHaveBeenCalledTimes(1);

    await player.resume();
    expect(instances[0].play).toHaveBeenCalledTimes(2);

    // Switching to m2 immediately stops m1
    await player.play({
      messageId: 'm2',
      audioUrl: 'data:audio/mpeg;base64,BBB',
      onStateChange: (state, id) => states.push(`${id}:${state}`),
    });
    expect(instances[0].pause).toHaveBeenCalledTimes(2);
    expect(player.getActiveMessageId()).toBe('m2');

    // Stop resets active message
    const stoppedId = player.stop();
    expect(stoppedId).toBe('m2');
    expect(player.getActiveMessageId()).toBeNull();
    expect(PLAYBACK_STATES.STOPPED).toBe('stopped');
  });
});
