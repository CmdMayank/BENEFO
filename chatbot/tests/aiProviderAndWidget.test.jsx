import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { SchemeSahayakWidget } from '../src/index.js';
import { ASR_STATUS } from '../src/services/asrAdapter.js';

function stubMockMicrophone() {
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

  Object.defineProperty(globalThis.navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: vi.fn(async () => ({ getTracks: () => [{ stop: stopTrackMock }] })),
    },
  });
  vi.stubGlobal('MediaRecorder', MockMediaRecorder);
  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL: vi.fn(() => 'blob:mock-url'),
    revokeObjectURL: vi.fn(),
  });
}

describe('Phase 5 Widget Integration (sendMessage, Follow-Ups, History, Wispr & Native Mic)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('19, 20 & 23: runs multi-turn follow-up conversation via sendMessage and preserves history across close/reopen', async () => {
    const onProfileUpdate = vi.fn();

    render(
      <SchemeSahayakWidget
        defaultOpen
        onProfileUpdate={onProfileUpdate}
      />
    );

    const input = screen.getByLabelText(/type your message or use voice input/i);

    // Turn 1: Scheme discovery -> asks occupation
    fireEvent.change(input, { target: { value: 'Find government schemes' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });
    await waitFor(() => {
      expect(screen.getByText(/what is your occupation/i)).toBeTruthy();
    });

    // Turn 2: Answer occupation -> updates profile and asks state
    fireEvent.change(input, { target: { value: 'Farmer' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });
    await waitFor(() => {
      expect(screen.getByText(/which state/i)).toBeTruthy();
    });
    expect(onProfileUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        occupation: { type: 'farmer', category: 'agriculture' },
      })
    );

    // Close and reopen widget -> conversation history stays intact
    fireEvent.click(
      screen.getAllByRole('button', { name: /close benefo assistant/i })[0]
    );
    fireEvent.click(
      screen.getByRole('button', { name: /open benefo assistant/i })
    );
    expect(screen.getByText('Farmer')).toBeTruthy();
    expect(screen.getByText(/which state/i)).toBeTruthy();
  });

  it('21 & 22: preserves Wispr Flow and native microphone compatibility with the Phase 5 conversation engine', async () => {
    stubMockMicrophone();

    const transcribeMock = vi.fn(async () => ({
      status: ASR_STATUS.SUCCESS,
      transcript: 'Which documents are required?',
      language: 'en',
      provider: 'bhashini',
    }));

    render(
      <SchemeSahayakWidget
        defaultOpen
        services={{
          asr: { provider: 'bhashini', isConfigured: true, transcribe: transcribeMock },
        }}
      />
    );

    // Native mic -> transcript fills input -> send triggers Phase 5 DOCUMENT_REQUIREMENTS intent
    fireEvent.click(screen.getByRole('button', { name: /open voice input options/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /start recording/i }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^stop$/i }));
    });

    const input = screen.getByLabelText(/type your message or use voice input/i);
    expect(input.value).toBe('Which documents are required?');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });

    await waitFor(() => {
      expect(screen.getByText(/proof of identity/i)).toBeTruthy();
    });

    // Wispr Flow tab still renders cleanly
    fireEvent.click(screen.getByRole('tab', { name: /wispr flow/i }));
    expect(screen.getByText(/voice dictation via wispr flow/i)).toBeTruthy();
  });
});
