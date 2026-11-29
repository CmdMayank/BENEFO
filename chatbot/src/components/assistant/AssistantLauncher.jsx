import benefoLauncherLogo from '../../assets/benefo-launcher.jpg';
import { CloseIcon } from './AssistantIcons';

/**
 * Floating circular launcher button fixed at the bottom-right corner.
 * Toggles the Scheme Sahayak chat window between open and closed states.
 */
export function AssistantLauncher({ isOpen, onToggle }) {
  const label = isOpen
    ? 'Close BENEFO assistant'
    : 'Open BENEFO assistant';

  return (
    <button
      type="button"
      className={`ss-launcher ${isOpen ? 'ss-launcher--open' : 'ss-launcher--image'}`}
      onClick={onToggle}
      aria-label={label}
      aria-expanded={isOpen}
      aria-controls="scheme-sahayak-chat-window"
    >
      {isOpen ? (
        <CloseIcon className="ss-launcher__icon" />
      ) : (
        <img
          src={benefoLauncherLogo}
          alt=""
          className="ss-launcher__avatar"
          aria-hidden="true"
        />
      )}
    </button>
  );
}
