import { AssistantEmblemIcon, MinimizeIcon, CloseIcon } from './AssistantIcons';

/**
 * Chat window header with Scheme Sahayak branding, demo mode status,
 * and accessible minimize/close controls.
 */
export function ChatHeader({
  onClose,
  activeLanguage = 'auto',
  showLanguageSelector = false,
  onLanguageChange,
}) {
  return (
    <header className="ss-header">
      <div className="ss-header__brand">
        <div className="ss-header__avatar" aria-hidden="true">
          <AssistantEmblemIcon className="ss-header__avatar-icon" />
        </div>
        <div className="ss-header__info">
          <div className="ss-header__title-row">
            <h2 className="ss-header__title">BENEFO</h2>
            <span
              className="ss-status-badge"
              aria-label="Status: Demo mode with simulated responses"
            >
              <span className="ss-status-badge__dot" aria-hidden="true" />
              Demo Mode
            </span>
          </div>
          <p className="ss-header__subtitle">Your Government Scheme Assistant</p>
        </div>
      </div>

      <div className="ss-header__actions">
        {showLanguageSelector && (
          <select
            className="ss-header__lang-select"
            value={activeLanguage}
            onChange={(e) => onLanguageChange?.(e.target.value)}
            aria-label="Response language"
            title="Response language"
          >
            <option value="auto">Auto</option>
            <option value="en">EN</option>
            <option value="hi">हिन्दी</option>
            <option value="hinglish">Hinglish</option>
          </select>
        )}
        <button
          type="button"
          className="ss-header__icon-btn"
          onClick={onClose}
          aria-label="Minimize BENEFO assistant"
          title="Minimize"
        >
          <MinimizeIcon className="ss-header__action-icon" />
        </button>
        <button
          type="button"
          className="ss-header__icon-btn"
          onClick={onClose}
          aria-label="Close BENEFO assistant"
          title="Close"
        >
          <CloseIcon className="ss-header__action-icon" />
        </button>
      </div>
    </header>
  );
}
