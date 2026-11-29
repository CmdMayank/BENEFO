import { useState } from 'react';
import { CloseIcon, MicrophoneIcon } from '../components/assistant/AssistantIcons';
import { WisprFlowGuide } from './WisprFlowGuide';
import { NativeRecorderPanel } from './NativeRecorderPanel';
import { VoiceSettings } from './VoiceSettings';
import './voiceInput.css';

/**
 * Unified Voice Panel supporting:
 * 1) Native browser MediaRecorder + BHASHINI ASR adapter (Phase 4 & 6)
 * 2) External Wispr Flow desktop/mobile dictation guidance (Phase 3)
 * 3) Voice mode & language settings (Phase 6)
 */
export function VoiceInputPanel({
  isOpen,
  language = 'en',
  recorder,
  voiceSettings,
  isTtsConfigured = false,
  onClose,
  onFocusInput,
}) {
  const [activeTab, setActiveTab] = useState('native');

  if (!isOpen) {
    return null;
  }

  return (
    <section
      id="ss-wispr-flow-guide"
      className="ss-voice-panel"
      aria-label="Voice input and speech settings"
    >
      <div className="ss-voice-panel__header">
        <div className="ss-voice-panel__tabs" role="tablist" aria-label="Voice mode">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'native'}
            className={`ss-voice-panel__tab ${
              activeTab === 'native' ? 'ss-voice-panel__tab--active' : ''
            }`}
            onClick={() => setActiveTab('native')}
          >
            <MicrophoneIcon className="ss-voice-panel__tab-icon" />
            Native Mic
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'wispr'}
            className={`ss-voice-panel__tab ${
              activeTab === 'wispr' ? 'ss-voice-panel__tab--active' : ''
            }`}
            onClick={() => setActiveTab('wispr')}
          >
            Wispr Flow
          </button>
          {voiceSettings && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'settings'}
              className={`ss-voice-panel__tab ${
                activeTab === 'settings' ? 'ss-voice-panel__tab--active' : ''
              }`}
              onClick={() => setActiveTab('settings')}
            >
              Settings
            </button>
          )}
        </div>

        <button
          type="button"
          className="ss-voice-guide__close"
          onClick={onClose}
          aria-label="Close voice input panel"
          title="Close voice options"
        >
          <CloseIcon className="ss-voice-guide__close-icon" />
        </button>
      </div>

      {activeTab === 'native' && (
        <NativeRecorderPanel recorder={recorder} language={language} />
      )}

      {activeTab === 'wispr' && (
        <WisprFlowGuide
          isOpen
          embedded
          language={language}
          onClose={onClose}
          onFocusInput={onFocusInput}
        />
      )}

      {activeTab === 'settings' && voiceSettings && (
        <VoiceSettings
          voiceSettings={voiceSettings}
          isAsrConfigured={recorder?.isAsrConfigured}
          isTtsConfigured={isTtsConfigured}
        />
      )}
    </section>
  );
}
