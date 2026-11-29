import { SchemeSahayakWidget } from './index.js';

/**
 * Standalone host preview application for Phase 1 development.
 * Keeps the host page independent from the self-contained assistant widget.
 */
function App() {
  return (
    <div className="demo-shell">
      <main className="demo-container">
        <span className="demo-badge">Phase 7 · Scheme Search, Eligibility &amp; Documents</span>
        <h1 className="demo-title">BENEFO</h1>
        <p className="demo-subtitle">
          A civic-tech government scheme discovery assistant designed for Indian
          citizens. Click the assistant launcher in the bottom-right corner to
          preview the standalone chatbot widget.
        </p>

        <section className="demo-grid" aria-label="Phase 1 foundation highlights">
          <article className="demo-card">
            <h2 className="demo-card__title">Citizen-First Design</h2>
            <p className="demo-card__text">
              Bilingual greeting, clean typography, and accessible controls built
              for desktop and mobile screens.
            </p>
          </article>

          <article className="demo-card">
            <h2 className="demo-card__title">Modular Widget</h2>
            <p className="demo-card__text">
              Mounted via <code>&lt;SchemeSahayakWidget /&gt;</code> with scoped
              styles so it embeds cleanly into the main platform later.
            </p>
          </article>

          <article className="demo-card">
            <h2 className="demo-card__title">Ready for Phase 2+</h2>
            <p className="demo-card__text">
              Composer and widget props are structured for Wispr Flow, BHASHINI
              ASR/TTS, and Gemini integration in upcoming phases.
            </p>
          </article>
        </section>
      </main>

      <SchemeSahayakWidget />
    </div>
  );
}

export default App;
