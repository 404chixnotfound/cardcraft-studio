import BusinessCard from '../components/BusinessCard.jsx';
import { TEMPLATES } from '../lib/cardData.js';

/** Template library — previews use your current card details. */
export default function Templates({ card, onUseTemplate }) {
  return (
    <main className="page">
      <div className="page-hero">
        <h1>Design a card worth keeping.</h1>
        <p>
          Five curated templates, one live editor, and a hidden CSS Box Model
          X-Ray for the curious — press <strong>Ctrl/Cmd + Shift + B</strong> in the
          Editor, or use the {'</>'} Dev Mode switch up top.
        </p>
      </div>

      <div className="gallery-grid">
        {TEMPLATES.map((template) => (
          <article className="gallery-item" key={template.id}>
            <BusinessCard card={{ ...card, templateId: template.id }} />
            <h3>{template.name}</h3>
            <p>{template.blurb}</p>
            <button
              type="button" className="btn btn-primary"
              style={{ justifySelf: 'start' }}
              onClick={() => onUseTemplate(template.id)}
            >
              Use this template
            </button>
          </article>
        ))}
      </div>
    </main>
  );
}
