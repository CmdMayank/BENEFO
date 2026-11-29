import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { SchemeSahayakWidget } from '../src/index.js';
import { ASR_STATUS } from '../src/services/asrAdapter.js';
import { TTS_STATUS } from '../src/services/bhashiniTtsAdapter.js';

function createMockAudioClass() {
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
  return { MockAudio, instances };
}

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

describe('Phase 6: Two-Way Speech, Playback Controls, Interruption & Settings Integration', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('31-33: displays assistant text immediately before TTS completes and survives TTS failures', async () => {
    const { MockAudio } = createMockAudioClass();
    vi.stubGlobal('Audio', MockAudio);

    let rejectTts;
    const ttsMock = vi.fn(
      () =>
        new Promise((_resolve, reject) => {
          rejectTts = () => reject(new Error('TTS down'));
        })
    );

    render(
      <SchemeSahayakWidget
        defaultOpen
        voiceResponseConfig={{ voiceResponseEnabled: true, defaultLanguage: 'hi', autoPlay: false }}
        services={{
          tts: { provider: 'bhashini', isConfigured: true, synthesize: ttsMock },
        }}
      />
    );

    const input = screen.getByLabelText(/type your message or use voice input/i);
    fireEvent.change(input, { target: { value: 'Hello' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });

    // Assistant text appears while TTS is still generating
    await waitFor(() => {
      expect(screen.getByText(/i am benefo/i)).toBeTruthy();
    });
    expect(screen.getByText(/generating audio/i)).toBeTruthy();

    // Even if TTS fails, text response remains intact and Retry Audio is offered
    await act(async () => {
      rejectTts();
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /retry audio synthesis/i })).toBeTruthy();
    });
    expect(screen.getByText(/i am benefo/i)).toBeTruthy();
  });

  it('18-25: plays, pauses, resumes, stops, replays, and interrupts playback on widget close & unmount', async () => {
    const { MockAudio, instances } = createMockAudioClass();
    vi.stubGlobal('Audio', MockAudio);
    const revokeSpy = vi.fn();
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:tts-1'),
      revokeObjectURL: revokeSpy,
    });

    const ttsMock = vi.fn(async () => ({
      status: TTS_STATUS.SUCCESS,
      audioUrl: 'blob:tts-1',
      isObjectUrl: true,
      language: 'en',
      provider: 'bhashini',
    }));

    const { unmount } = render(
      <SchemeSahayakWidget
        defaultOpen
        voiceResponseConfig={{ voiceResponseEnabled: true, defaultLanguage: 'en', autoPlay: false }}
        services={{
          tts: { provider: 'bhashini', isConfigured: true, synthesize: ttsMock },
        }}
      />
    );

    const input = screen.getByLabelText(/type your message or use voice input/i);
    fireEvent.change(input, { target: { value: 'Namaste' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });

    await waitFor(() => {
      expect(screen.getByText(/audio ready/i)).toBeTruthy();
    });

    // Play
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^play response audio$/i }));
    });
    expect(screen.getByText('Playing')).toBeTruthy();
    expect(instances[0].play).toHaveBeenCalledTimes(1);

    // Pause & Resume
    fireEvent.click(screen.getByRole('button', { name: /^pause audio playback$/i }));
    expect(screen.getByText('Paused')).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^resume audio playback$/i }));
    });
    expect(screen.getByText('Playing')).toBeTruthy();

    // Stop
    fireEvent.click(screen.getByRole('button', { name: /^stop audio playback$/i }));
    expect(screen.getByText('Playback stopped')).toBeTruthy();

    // Replay
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^replay response audio$/i }));
    });
    expect(screen.getByText('Playing')).toBeTruthy();

    // Closing widget interrupts active audio playback immediately
    fireEvent.click(
      screen.getAllByRole('button', { name: /close benefo assistant/i })[0]
    );
    expect(instances[instances.length - 1].pause).toHaveBeenCalled();

    // Unmount revokes ObjectURLs cleanly
    unmount();
    expect(revokeSpy).toHaveBeenCalledWith('blob:tts-1');
  });

  it('27-36: keeps voice settings, ASR review-before-send, Wispr Flow, and Phase 5 context working together', async () => {
    stubMockMicrophone();
    const { MockAudio } = createMockAudioClass();
    vi.stubGlobal('Audio', MockAudio);

    const ttsMock = vi.fn(async () => ({
      status: TTS_STATUS.SUCCESS,
      audioUrl: 'data:audio/mpeg;base64,AAA',
      isObjectUrl: false,
      language: 'hi',
      provider: 'bhashini',
    }));

    const asrMock = vi.fn(async () => ({
      status: ASR_STATUS.SUCCESS,
      transcript: 'Find government schemes',
      language: 'en',
      provider: 'bhashini',
    }));

    render(
      <SchemeSahayakWidget
        defaultOpen
        services={{
          asr: { provider: 'bhashini', isConfigured: true, transcribe: asrMock },
          tts: { provider: 'bhashini', isConfigured: true, synthesize: ttsMock },
        }}
      />
    );

    // By default spoken responses are disabled (TTS not called)
    fireEvent.click(screen.getByRole('button', { name: /open voice input options/i }));
    fireEvent.click(screen.getByRole('tab', { name: /settings/i }));
    const spokenCheckbox = screen.getByLabelText(/enable spoken responses/i);
    expect(spokenCheckbox.checked).toBe(false);

    // Enable spoken responses in Voice Settings
    fireEvent.click(spokenCheckbox);
    expect(spokenCheckbox.checked).toBe(true);

    // Switch to Native Mic -> record -> transcribe -> edit -> send via sendMessage
    fireEvent.click(screen.getByRole('tab', { name: /native mic/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /start recording/i }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^stop$/i }));
    });

    const input = screen.getByLabelText(/type your message or use voice input/i);
    expect(input.value).toBe('Find government schemes');
    expect(ttsMock).not.toHaveBeenCalled(); // Not auto-sent

    fireEvent.change(input, { target: { value: 'Find government schemes for farmers' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });

    await waitFor(() => {
      expect(ttsMock).toHaveBeenCalledTimes(1);
    });

    // Wispr Flow tab still intact
    fireEvent.click(screen.getByRole('tab', { name: /wispr flow/i }));
    expect(screen.getByText(/voice dictation via wispr flow/i)).toBeTruthy();
  });
});
