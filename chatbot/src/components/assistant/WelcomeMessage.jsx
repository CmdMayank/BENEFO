import { ChatMessage } from './ChatMessage';

/**
 * Bilingual welcome introduction displayed when the chat window opens.
 */
export function WelcomeMessage() {
  return (
    <ChatMessage sender="assistant">
      <div className="ss-welcome">
        <p className="ss-welcome__line ss-welcome__greeting">
          Namaste! Welcome to BENEFO. 🙏
        </p>
        <p className="ss-welcome__line">
          Main aapki government schemes dhoondhne aur unki eligibility samajhne mein madad kar sakta hoon.
        </p>
        <p className="ss-welcome__line">
          Aap mujhse Hindi ya English mein baat kar sakte hain.
        </p>
      </div>
    </ChatMessage>
  );
}
