import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { SchemeSahayakWidget } from '../src/index.js';
import { DATA_PROVIDERS } from '../src/services/apiClient.js';
import { ASR_STATUS } from '../src/services/asrAdapter.js';
import { TTS_STATUS } from '../src/services/bhashiniTtsAdapter.js';

function setupBrowserAudioMocks() {
  const stopTrackMock = vi.fn();
  const audioInstances = [];

  class MockMediaRecorder {
    static isTypeSupported(type) {
      return type === 'audio/webm';
    }
    constructor(stream, options = {}) {
      this.stream = stream;
      this.mimeType = options.mimeType || 'audio/webm';
      this.state = 'inactive';
      this.ondataavailable = null;
      this.onstop = null;
    }
    start() {
      this.state = 'recording';
    }
    stop() {
      this.state = 'inactive';
      this.ondataavailable?.({ data: new Blob([new Uint8Array(64)], { type: this.mimeType }) });
      this.onstop?.();
    }
  }

  class MockAudio {
    constructor(src) {
      this.src = src;
      this.currentTime = 0;
      this.play = vi.fn(async () => {});
      this.pause = vi.fn(() => {});
      audioInstances.push(this);
    }
    addEventListener() {}
    removeEventListener() {}
  }

  Object.defineProperty(globalThis.navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: vi.fn(async () => ({ getTracks: () => [{ stop: stopTrackMock }] })),
    },
  });
  vi.stubGlobal('MediaRecorder', MockMediaRecorder);
  vi.stubGlobal('Audio', MockAudio);
  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL: vi.fn(() => 'blob:e2e-audio'),
    revokeObjectURL: vi.fn(),
  });

  return { stopTrackMock, audioInstances };
}

describe('Phase 8: End-to-End Citizen Journey & Host Integration (Mock/Frontend Integration Tests)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('completes full host-embedded journey: launch, EN/HI/Hinglish, consent, profile correction, search, details, eligibility, documents, close/reopen', async () => {
    const onOpen = vi.fn();
    const onClose = vi.fn();

    render(
      <div className="host-app">
        <nav aria-label="Host navigation">Host Portal Nav</nav>
        <main>
          <h1>Main Website Content</h1>
        </main>
        <SchemeSahayakWidget
          zIndex={10500}
          dataProvider={DATA_PROVIDERS.MOCK}
          useMockData
          onOpen={onOpen}
          onClose={onClose}
        />
      </div>
    );

    // Host content renders unobstructed and widget starts closed
    expect(screen.getByText('Main Website Content')).toBeTruthy();
    const launcher = screen.getByRole('button', { name: /open benefo assistant/i });
    expect(launcher.getAttribute('aria-expanded')).toBe('false');
    expect(launcher.closest('.ss-widget').style.getPropertyValue('--ss-z-index')).toBe('10500');

    // Launch widget
    fireEvent.click(launcher);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog', { name: /benefo assistant/i })).toBeTruthy();

    const input = screen.getByLabelText(/type your message or use voice input/i);

    // 1. English greeting
    fireEvent.change(input, { target: { value: 'Hello' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });
    await waitFor(() => {
      expect(screen.getByText(/i am benefo/i)).toBeTruthy();
    });

    // 2. Hindi Devanagari greeting
    fireEvent.change(input, { target: { value: 'नमस्ते' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });
    await waitFor(() => {
      expect(screen.getByText(/मैं BENEFO हूँ/i)).toBeTruthy();
    });

    // 3. Hinglish profile share -> asks consent -> Yes -> profile correction
    fireEvent.change(input, { target: { value: 'Main kisan hoon aur Rajasthan mein rehta hoon' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });
    await waitFor(() => {
      expect(screen.getByText(/temporary memory mein note kar loon/i)).toBeTruthy();
    });

    fireEvent.change(input, { target: { value: 'Yes' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });
    await waitFor(() => {
      expect(screen.getByText(/occupation: farmer/i)).toBeTruthy();
    });

    // Profile correction to Madhya Pradesh
    fireEvent.change(input, { target: { value: 'Actually my state is Madhya Pradesh' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });
    await waitFor(() => {
      expect(screen.getByText(/updated your details/i)).toBeTruthy();
    });

    // 4. Search schemes -> View details -> Check eligibility (missing info) -> Documents
    fireEvent.change(input, { target: { value: 'What schemes are available for farmers?' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });
    await waitFor(() => {
      expect(screen.getByText('[Demo] Krishi Sahayata Yojana')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^view details$/i }));
    });
    await waitFor(() => {
      expect(screen.getByText(/department of agriculture/i)).toBeTruthy();
    });

    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: /^check eligibility$/i })[0]);
    });
    await waitFor(() => {
      expect(screen.getByText(/POTENTIALLY_ELIGIBLE|NOT_ELIGIBLE|NEEDS_MORE_INFORMATION/)).toBeTruthy();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^required documents$/i }));
    });
    await waitFor(() => {
      expect(screen.getByText(/government photo identity proof/i)).toBeTruthy();
      expect(screen.getByText('Optional')).toBeTruthy();
    });

    // Close via Escape and reopen -> conversation history preserved
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /open benefo assistant/i }));
    expect(screen.getAllByText('[Demo] Krishi Sahayata Yojana').length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText('Main Website Content')).toBeTruthy();
  });

  it('handles native mic transcript edit, Wispr Flow, TTS playback & interruption, loading, 401 unauthorized, and no silent fallback', async () => {
    const { audioInstances } = setupBrowserAudioMocks();

    const asrMock = vi.fn(async () => ({
      status: ASR_STATUS.SUCCESS,
      transcript: 'Find government schemes',
      language: 'en',
      provider: 'bhashini',
    }));

    const ttsMock = vi.fn(async () => ({
      status: TTS_STATUS.SUCCESS,
      audioUrl: 'data:audio/mpeg;base64,AAA',
      isObjectUrl: false,
      language: 'en',
      provider: 'bhashini',
    }));

    render(
      <SchemeSahayakWidget
        defaultOpen
        voiceResponseConfig={{ voiceResponseEnabled: true, defaultLanguage: 'en', autoPlay: false }}
        services={{
          asr: { provider: 'bhashini', isConfigured: true, transcribe: asrMock },
          tts: { provider: 'bhashini', isConfigured: true, synthesize: ttsMock },
        }}
      />
    );

    // Native Mic -> edit transcript -> send -> TTS playback & Stop interruption
    fireEvent.click(screen.getByRole('button', { name: /open voice input options/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /start recording/i }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^stop$/i }));
    });

    const input = screen.getByLabelText(/type your message or use voice input/i);
    fireEvent.change(input, { target: { value: 'Show housing assistance schemes' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });

    await waitFor(() => {
      expect(screen.getByText(/awas sahayata/i)).toBeTruthy();
      expect(screen.getByText('Audio ready')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^play response audio$/i }));
    });
    expect(screen.getByText('Playing')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^stop audio playback$/i }));
    expect(screen.getByText('Playback stopped')).toBeTruthy();
    expect(audioInstances[0].pause).toHaveBeenCalled();

    // Wispr Flow tab works
    fireEvent.click(screen.getByRole('tab', { name: /wispr flow/i }));
    expect(screen.getByText(/voice dictation via wispr flow/i)).toBeTruthy();
  });

  it('handles 401 unauthorized and unavailable backend in backend mode without silent mock fallback', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 401,
        text: async () => JSON.stringify({ error: { message: 'Session expired' } }),
      }))
    );

    render(
      <SchemeSahayakWidget
        defaultOpen
        dataProvider={DATA_PROVIDERS.BACKEND}
        useMockData={false}
        apiBaseUrl="https://api.example.test"
        getAccessToken={async () => 'expired-token'}
      />
    );

    const input = screen.getByLabelText(/type your message or use voice input/i);
    fireEvent.change(input, { target: { value: 'What schemes are available for farmers?' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });

    await waitFor(() => {
      expect(screen.getByText(/session expired/i)).toBeTruthy();
    });
    expect(screen.queryByText(/\[Demo\]/i)).toBeNull();
  });
});
