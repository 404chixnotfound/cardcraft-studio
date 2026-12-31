import { ArrowDownRight, ArrowUpRight, ArrowRight, Layers3, PenLine, Printer } from 'lucide-react';
import BusinessCard from '../components/BusinessCard.jsx';
import { TEMPLATES, freshCard } from '../lib/cardData.js';

const HERO_FRONT = freshCard({
  templateId: 'editorial',
  fields: { name: 'Evelyn Park', role: 'Independent Art Director', company: 'Studio North', logoIcon: 'sparkles' },
  style: { accentColor: '#c47a47', fontFamily: 'serif', borderRadiusRem: .2, borderWidthPx: 1 },
});
const HERO_BACK = freshCard({
  templateId: 'dark',
  fields: { name: 'Alex Morgan', role: 'Creative Director', company: 'Form & Field', logoIcon: 'hexagon' },
  style: { accentColor: '#d0aa68', borderRadiusRem: .2, borderWidthPx: 1 },
});
const MOODS = ['Precisely simple', 'Bold & future-facing', 'Warm & refined', 'Expressive & playful', 'Quiet confidence'];

export default function Templates({ card, onUseTemplate }) {
  return (
    <main className="page gallery-page">
      <section className="landing-hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="status-mark" /> CardCraft / Design Studio</div>
          <h1>Make an<br /><em>impression.</em></h1>
          <p>Thoughtfully designed business cards, made personal. Choose a layout, refine every detail, and take your identity anywhere.</p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary btn-large" onClick={() => onUseTemplate('editorial')}>Start designing <ArrowUpRight size={18} /></button>
            <a className="text-link" href="#collection">Explore templates <ArrowDownRight size={16} /></a>
          </div>
          <div className="hero-caption"><span>01 / IDENTITY DESIGN</span><span>NO ACCOUNT NEEDED TO START</span></div>
        </div>
        <div className="hero-art" aria-label="Two sample business card designs">
          <div className="art-label">THE FIRST IMPRESSION <span>CC / 001</span></div>
          <div className="hero-card hero-card-back"><BusinessCard card={HERO_BACK} /></div>
          <div className="hero-card hero-card-front"><BusinessCard card={HERO_FRONT} /></div>
          <div className="art-footer"><span>DESIGNED TO BE KEPT.</span><span>3.5 × 2 IN</span></div>
        </div>
      </section>

      <section id="collection" className="collection" aria-labelledby="collection-title">
        <div className="collection-heading">
          <div><div className="eyebrow">The collection / 01—05</div><h2 id="collection-title">Find your signature.</h2></div>
          <p>Five distinct design languages. Every one fully customizable.</p>
        </div>
        <div className="gallery-grid">
          {TEMPLATES.map((template, index) => (
            <article className="gallery-item" key={template.id}>
              <button className={'template-preview preview-' + template.id} type="button" aria-label={'Customize ' + template.name} onClick={() => onUseTemplate(template.id)}>
                <span className="preview-index">0{index + 1} / 05</span>
                <div className="preview-card"><BusinessCard card={{ ...card, templateId: template.id }} /></div>
                <span className="preview-expand"><ArrowUpRight size={18} /></span>
              </button>
              <div className="gallery-info">
                <div><div className="gallery-mood">{MOODS[index]}</div><h3>{template.name}</h3><p>{template.blurb}</p></div>
                <button type="button" className="gallery-link" onClick={() => onUseTemplate(template.id)} aria-label={'Use ' + template.name}><ArrowRight size={20} /></button>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="workflow" aria-label="How CardCraft works">
        <div><div className="eyebrow">A simple process</div><h2>From idea to print.</h2></div>
        <div className="workflow-step"><Layers3 size={23} /><span>01</span><h3>Choose a layout.</h3><p>Start with one of five curated templates.</p></div>
        <div className="workflow-step"><PenLine size={23} /><span>02</span><h3>Make it yours.</h3><p>Fine-tune type, color, details and spacing live.</p></div>
        <div className="workflow-step"><Printer size={23} /><span>03</span><h3>Take it with you.</h3><p>Save your design or print it at true card size.</p></div>
      </section>
    </main>
  );
}
