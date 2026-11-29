import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { SchemeSahayakWidget } from '../src/index.js';
import { ASR_STATUS } from '../src/services/asrAdapter.js';
import { TTS_STATUS } from '../src/services/bhashiniTtsAdapter.js';

function setupMockVoiceHardware() {
  const stopTrackMock = vi.fn();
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
    createObjectURL: vi.fn(() => 'blob:mock-url'),
    revokeObjectURL: vi.fn(),
  });
}

describe('Phase 7 Widget Integration: Scheme Routing, Eligibility, Documents, Voice & Fallback', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('28-34: routes scheme discovery, details/benefits, eligibility & documents inside existing chat UI', async () => {
    render(<SchemeSahayakWidget defaultOpen />);

    const input = screen.getByLabelText(/type your message or use voice input/i);

    // 28. Scheme discovery with explicit target ("farmers")
    fireEvent.change(input, { target: { value: 'What schemes are available for farmers?' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });

    await waitFor(() => {
      expect(screen.getByText('[Demo] Krishi Sahayata Yojana')).toBeTruthy();
    });
    expect(screen.getByText(/demo mock data \(unverified\)/i)).toBeTruthy();

    // 30. Benefits / View details card action
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^view details$/i }));
    });
    await waitFor(() => {
      expect(screen.getByText(/department of agriculture/i)).toBeTruthy();
    });

    // 29. Eligibility check routes to eligibility service & shows assessment card
    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: /^check eligibility$/i })[0]);
    });
    await waitFor(() => {
      expect(screen.getByText(/NEEDS_MORE_INFORMATION|POTENTIALLY_ELIGIBLE/)).toBeTruthy();
    });

    // 31. Document checklist routes to document info service
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^required documents$/i }));
    });
    await waitFor(() => {
      expect(screen.getByText(/government photo identity proof \(demo\)/i)).toBeTruthy();
      expect(screen.getAllByText('Mandatory')).toHaveLength(2);
      expect(screen.getByText('Optional')).toBeTruthy();
    });
  });

  it('35-38: works with Wispr Flow, native mic ASR, TTS playback, and backend unavailable fallback', async () => {
    setupMockVoiceHardware();

    const asrMock = vi.fn(async () => ({
      status: ASR_STATUS.SUCCESS,
      transcript: 'What scholarships are available for students?',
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

    // Native mic -> scholarship search -> TTS synthesized for assistant reply
    fireEvent.click(screen.getByRole('button', { name: /open voice input options/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /start recording/i }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^stop$/i }));
    });

    const input = screen.getByLabelText(/type your message or use voice input/i);
    expect(input.value).toBe('What scholarships are available for students?');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });

    await waitFor(() => {
      expect(screen.getByText('[Demo] Vidyarthi Scholarship Support')).toBeTruthy();
      expect(ttsMock).toHaveBeenCalled();
    });

    // Wispr Flow tab intact
    fireEvent.click(screen.getByRole('tab', { name: /wispr flow/i }));
    expect(screen.getByText(/voice dictation via wispr flow/i)).toBeTruthy();
  });

  it('38: handles unavailable backend scheme search cleanly without fabricating schemes', async () => {
    render(
      <SchemeSahayakWidget
        defaultOpen
        dataProvider="backend"
        useMockData={false}
      />
    );

    const input = screen.getByLabelText(/type your message or use voice input/i);
    fireEvent.change(input, { target: { value: 'What schemes are available for farmers?' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });

    await waitFor(() => {
      expect(screen.getByText(/backend api base url is not configured/i)).toBeTruthy();
    });
    expect(screen.queryByText(/\[Demo\]/i)).toBeNull();
  });
});
