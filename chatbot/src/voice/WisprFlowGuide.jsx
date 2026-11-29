import { useMemo } from 'react';
import { CloseIcon, MicrophoneIcon } from '../components/assistant/AssistantIcons';
import {
  WISPR_FLOW_CONFIG,
  detectClientPlatform,
} from './voiceInputConfig';
import './voiceInput.css';

/**
 * Guidance panel for external Wispr Flow desktop/mobile voice dictation.
 * Explains honestly that the browser is not directly recording audio and that
 * Wispr Flow inserts transcribed text into the focused message input box.
 */
export function WisprFlowGuide({
  isOpen,
  embedded = false,
  language = 'en',
  onClose,
  onFocusInput,
}) {
  const platform = useMemo(() => detectClientPlatform(), []);

  if (!isOpen) {
    return null;
  }

  const activeShortcut =
    platform === 'mac'
      ? WISPR_FLOW_CONFIG.shortcuts.mac
      : platform === 'mobile'
        ? WISPR_FLOW_CONFIG.shortcuts.mobile
        : WISPR_FLOW_CONFIG.shortcuts.windows;

  return (
    <section
      id={embedded ? undefined : 'ss-wispr-flow-guide'}
      className={`ss-voice-guide ${embedded ? 'ss-voice-guide--embedded' : ''}`}
      aria-label="Wispr Flow voice dictation guide"
    >
      <div className="ss-voice-guide__header">
        <div className="ss-voice-guide__title-wrap">
          <span className="ss-voice-guide__icon-badge" aria-hidden="true">
            <MicrophoneIcon className="ss-voice-guide__icon" />
          </span>
          <div>
            <h3 className="ss-voice-guide__title">Voice Dictation via Wispr Flow</h3>
            <p className="ss-voice-guide__status">
              External app dictation · Browser does not record audio directly
            </p>
          </div>
        </div>

        {!embedded && (
          <button
            type="button"
            className="ss-voice-guide__close"
            onClick={onClose}
            aria-label="Close Wispr Flow guide"
            title="Close guide"
          >
            <CloseIcon className="ss-voice-guide__close-icon" />
          </button>
        )}
      </div>

      {platform === 'linux' && (
        <p className="ss-voice-guide__alert" role="note">
          Wispr Flow desktop is currently available on Windows, macOS, iOS, and
          Android. You can continue typing normally in the message box below.
        </p>
      )}

      <ol className="ss-voice-guide__steps">
        <li>
          Focus the message input box below using{' '}
          <strong>Focus message box</strong>.
        </li>
        <li>
          Activate Wispr Flow ({activeShortcut.label}):{' '}
          <kbd className="ss-voice-guide__kbd">{activeShortcut.pushToTalk}</kbd>{' '}
          or{' '}
          <kbd className="ss-voice-guide__kbd">{activeShortcut.handsFree}</kbd>.
        </li>
        <li>
          Speak in <strong>Hindi, English, or Hinglish</strong> (set in Wispr
          Flow Settings → Languages).
        </li>
        <li>Review or edit the inserted text, then press Send.</li>
      </ol>

      <p className="ss-voice-guide__meta">
        Current chat language preference: <strong>{language.toUpperCase()}</strong>.{' '}
        {WISPR_FLOW_CONFIG.supportedLanguagesNote}
      </p>

      <details className="ss-voice-guide__details">
        <summary className="ss-voice-guide__summary">
          Troubleshooting &amp; keyboard fallback
        </summary>
        <ul className="ss-voice-guide__tips">
          {WISPR_FLOW_CONFIG.troubleshooting.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </details>

      <div className="ss-voice-guide__footer">
        <button
          type="button"
          className="ss-voice-guide__focus-btn"
          onClick={onFocusInput}
        >
          Focus message box
        </button>
        <button
          type="button"
          className="ss-voice-guide__dismiss-btn"
          onClick={onClose}
        >
          Type with keyboard
        </button>
      </div>
    </section>
  );
}
