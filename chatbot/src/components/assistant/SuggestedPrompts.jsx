const DEFAULT_SUGGESTED_PROMPTS = [
  'Find government schemes',
  'Check my eligibility',
  'Scholarship schemes',
  'Required documents',
];

/**
 * Quick-start suggestion chips displayed before the conversation begins.
 * Clicking a chip submits the prompt directly into the conversation engine.
 */
export function SuggestedPrompts({
  prompts = DEFAULT_SUGGESTED_PROMPTS,
  disabled = false,
  onSelectPrompt,
}) {
  return (
    <section className="ss-prompts" aria-label="Suggested prompts">
      <p className="ss-prompts__label">Suggested topics</p>
      <div className="ss-prompts__list">
        {prompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="ss-prompt-chip"
            disabled={disabled}
            onClick={() => onSelectPrompt?.(prompt)}
          >
            {prompt}
          </button>
        ))}
      </div>
    </section>
  );
}
