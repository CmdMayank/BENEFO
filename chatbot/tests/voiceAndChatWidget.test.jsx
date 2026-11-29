import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { SchemeSahayakWidget } from '../src/index.js';
import { ASR_STATUS } from '../src/services/asrAdapter.js';

function createMockMediaEnvironment({
  supported = true,
  permissionError = null,
  blobSize = 1024,
} = {}) {
  const stopTrackMock = vi.fn();
  const mockStream = {
    getTracks: () => [{ stop: stopTrackMock }],
  };

  let lastRecorderInstance = null;

  class MockMediaRecorder {
    static isTypeSupported(type) {
      return type === 'audio/webm;codecs=opus' || type === 'audio/webm';
    }

    constructor(stream, options = {}) {
      this.stream = stream;
      this.mimeType = options.mimeType || 'audio/webm';
      this.state = 'inactive';
      this.ondataavailable = null;
      this.onstop = null;
      this.onerror = null;
      lastRecorderInstance = this;
    }

    start() {
      this.state = 'recording';
    }

    stop() {
      if (this.state === 'inactive') {
        return;
      }
      this.state = 'inactive';
      const chunk =
        blobSize > 0
          ? new Blob([new Uint8Array(blobSize)], { type: this.mimeType })
          : new Blob([], { type: this.mimeType });
      this.ondataavailable?.({ data: chunk });
      this.onstop?.();
    }
  }

  if (!supported) {
    Object.defineProperty(globalThis.navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    });
    vi.stubGlobal('MediaRecorder', undefined);
  } else {
    const getUserMediaMock = vi.fn(async () => {
      if (permissionError) {
        throw permissionError;
      }
      return mockStream;
    });

    Object.defineProperty(globalThis.navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    });
    vi.stubGlobal('MediaRecorder', MockMediaRecorder);
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:mock-audio-url'),
      revokeObjectURL: vi.fn(),
    });

    return {
      getUserMediaMock,
      stopTrackMock,
      getLastRecorder: () => lastRecorderInstance,
    };
  }

  return { stopTrackMock };
}

describe('SchemeSahayakWidget Phase 4 Native Mic, Wispr Flow & Text Chat', () => {
  beforeEach(() => {
    vi.useRealTimers();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('1-3 & 7-12: requests permission, records, cleans up tracks, transcribes into editable input without auto-sending, and submits via sendMessage', async () => {
    const media = createMockMediaEnvironment();
    const onMessageSent = vi.fn();

    let resolveGetUserMedia;
    media.getUserMediaMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveGetUserMedia = () => resolve({ getTracks: () => [{ stop: media.stopTrackMock }] });
        })
    );

    const transcribeMock = vi.fn(async (audioPayload) => {
      expect(audioPayload.blob).toBeTruthy();
      return {
        status: ASR_STATUS.SUCCESS,
        transcript: 'Mujhe scholarship chahiye',
        language: 'hi',
        provider: 'bhashini',
        requestId: 'req-1',
      };
    });

    render(
      <SchemeSahayakWidget
        defaultOpen
        onMessageSent={onMessageSent}
        services={{
          asr: {
            provider: 'bhashini',
            isConfigured: true,
            transcribe: transcribeMock,
          },
          conversation: {
            sendMessage: async (req) => ({
              status: 'mock_demo',
              replyMessage: {
                id: 'assistant-1',
                role: 'assistant',
                content: `Received (${req.input_type}): ${req.message}`,
              },
            }),
          },
        }}
      />
    );

    // Open voice panel
    fireEvent.click(screen.getByRole('button', { name: /open voice input options/i }));

    // 1. Enters permission-request state
    fireEvent.click(screen.getByRole('button', { name: /start recording/i }));
    expect(screen.getByText(/requesting microphone permission/i)).toBeTruthy();

    // 2. Grant permission -> enters recording state
    await act(async () => {
      resolveGetUserMedia();
    });
    expect(screen.getByText(/recording ·/i)).toBeTruthy();

    // 3. Stop recording -> cleans up tracks and invokes ASR adapter
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^stop$/i }));
    });

    expect(media.stopTrackMock).toHaveBeenCalledTimes(1);
    expect(transcribeMock).toHaveBeenCalledTimes(1);

    // 9 & 11. Transcript populates existing input and is NOT automatically sent
    const input = screen.getByLabelText(/type your message or use voice input/i);
    expect(input.value).toBe('Mujhe scholarship chahiye');
    expect(onMessageSent).not.toHaveBeenCalled();

    // 10. Transcript remains editable before sending
    fireEvent.change(input, { target: { value: 'Mujhe scholarship chahiye MP mein' } });
    expect(input.value).toBe('Mujhe scholarship chahiye MP mein');

    // 12. Pressing Send invokes existing sendMessage pipeline with native_microphone source
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });

    expect(onMessageSent).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'Mujhe scholarship chahiye MP mein',
        inputType: 'native_microphone',
      })
    );
    await waitFor(() => {
      expect(
        screen.getByText('Received (native_microphone): Mujhe scholarship chahiye MP mein')
      ).toBeTruthy();
    });
  });

  it('4 & 7: cancels an active recording and cleans up tracks without calling ASR', async () => {
    const media = createMockMediaEnvironment();
    const transcribeMock = vi.fn();

    render(
      <SchemeSahayakWidget
        defaultOpen
        services={{
          asr: { provider: 'bhashini', isConfigured: true, transcribe: transcribeMock },
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /open voice input options/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /start recording/i }));
    });

    expect(screen.getByText(/recording ·/i)).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^cancel$/i }));
    });

    expect(media.stopTrackMock).toHaveBeenCalledTimes(1);
    expect(transcribeMock).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /start recording/i })).toBeTruthy();
  });

  it('5: handles microphone permission denial gracefully', async () => {
    const deniedErr = new Error('Permission denied');
    deniedErr.name = 'NotAllowedError';
    createMockMediaEnvironment({ permissionError: deniedErr });

    render(<SchemeSahayakWidget defaultOpen />);
    fireEvent.click(screen.getByRole('button', { name: /open voice input options/i }));

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /start recording/i }));
    });

    expect(screen.getByRole('alert').textContent).toMatch(/permission was denied/i);
    expect(screen.getByRole('button', { name: /start recording/i })).toBeTruthy();
  });

  it('6: handles unsupported browsers without breaking text chat', async () => {
    createMockMediaEnvironment({ supported: false });

    render(<SchemeSahayakWidget defaultOpen />);
    fireEvent.click(screen.getByRole('button', { name: /open voice input options/i }));

    expect(screen.getByText(/secure context|does not support/i)).toBeTruthy();

    const input = screen.getByLabelText(/type your message or use voice input/i);
    fireEvent.change(input, { target: { value: 'Namaste' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });

    expect(screen.getByText('Namaste')).toBeTruthy();
  });

  it('13: transcription failures preserve existing text in the chat input and allow retry', async () => {
    createMockMediaEnvironment();
    let callCount = 0;
    const transcribeMock = vi.fn(async () => {
      callCount += 1;
      if (callCount === 1) {
        return {
          status: ASR_STATUS.ERROR,
          transcript: null,
          provider: 'bhashini',
          error: {
            code: 'TRANSCRIPTION_FAILED',
            message: 'Speech could not be transcribed.',
            retryable: true,
          },
        };
      }
      return {
        status: ASR_STATUS.SUCCESS,
        transcript: 'kisaan yojana',
        provider: 'bhashini',
      };
    });

    render(
      <SchemeSahayakWidget
        defaultOpen
        services={{
          asr: { provider: 'bhashini', isConfigured: true, transcribe: transcribeMock },
        }}
      />
    );

    const input = screen.getByLabelText(/type your message or use voice input/i);
    fireEvent.change(input, { target: { value: 'Existing note:' } });

    fireEvent.click(screen.getByRole('button', { name: /open voice input options/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /start recording/i }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^stop$/i }));
    });

    expect(screen.getByRole('alert').textContent).toMatch(/could not be transcribed/i);
    expect(input.value).toBe('Existing note:');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /retry transcription/i }));
    });

    expect(input.value).toBe('Existing note: kisaan yojana');
  });

  it('14 & 15: preserves Phase 3 Wispr Flow workflow and Phase 2 normal typed chat', async () => {
    createMockMediaEnvironment();
    const onMessageSent = vi.fn();

    render(<SchemeSahayakWidget defaultOpen onMessageSent={onMessageSent} />);

    // Open Voice panel and switch to Wispr Flow tab
    fireEvent.click(screen.getByRole('button', { name: /open voice input options/i }));
    fireEvent.click(screen.getByRole('tab', { name: /wispr flow/i }));
    expect(screen.getByText(/voice dictation via wispr flow/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /focus message box/i }));
    const input = screen.getByLabelText(/type your message or use voice input/i);

    // Simulate Wispr inserting text into the focused input and user editing before sending
    fireEvent.change(input, { target: { value: 'Scholarship schemes' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    });

    expect(onMessageSent).toHaveBeenCalledWith(
      expect.objectContaining({ content: 'Scholarship schemes', inputType: 'text' })
    );
  });

  it('16: closing the widget stops active recording and reopening keeps recording working', async () => {
    const media = createMockMediaEnvironment();

    render(<SchemeSahayakWidget defaultOpen />);
    fireEvent.click(screen.getByRole('button', { name: /open voice input options/i }));

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /start recording/i }));
    });
    expect(screen.getByText(/recording ·/i)).toBeTruthy();

    // Close the widget while recording is active
    await act(async () => {
      fireEvent.click(
        screen.getAllByRole('button', { name: /close benefo assistant/i })[0]
      );
    });

    expect(media.stopTrackMock).toHaveBeenCalledTimes(1);

    // Reopen widget and verify recording starts cleanly again
    fireEvent.click(
      screen.getByRole('button', { name: /open benefo assistant/i })
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /start recording/i }));
    });
    expect(screen.getByText(/recording ·/i)).toBeTruthy();
  });

  it('17: unconfigured backend state does not display or insert any fake transcript', async () => {
    createMockMediaEnvironment();

    render(<SchemeSahayakWidget defaultOpen />);
    fireEvent.click(screen.getByRole('button', { name: /open voice input options/i }));

    expect(screen.getByText(/backend asr: unconfigured/i)).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /start recording/i }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^stop$/i }));
    });

    const input = screen.getByLabelText(/type your message or use voice input/i);
    expect(input.value).toBe('');
    expect(
      screen.getAllByText(/real speech-to-text transcription is unconfigured/i)
    ).toHaveLength(1);
  });

  it('automatically stops recording when maxRecordingDurationMs is reached', async () => {
    vi.useFakeTimers();
    const media = createMockMediaEnvironment();

    render(
      <SchemeSahayakWidget
        defaultOpen
        maxRecordingDurationMs={600}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /open voice input options/i }));

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /start recording/i }));
    });
    expect(screen.getByText(/recording ·/i)).toBeTruthy();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(700);
    });

    expect(media.stopTrackMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/recorded audio ·/i)).toBeTruthy();
  });
});
