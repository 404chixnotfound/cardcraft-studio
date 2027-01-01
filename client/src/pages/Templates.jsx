import { useState } from 'react';
import { ArrowUpRight, Check, LayoutGrid, PanelsTopLeft, Printer, Rotate3d, SlidersHorizontal } from 'lucide-react';
import BusinessCard from '../components/BusinessCard.jsx';
import { TEMPLATE_SPECIMENS } from '../lib/cardData.js';
import { CardCarousel } from '@/components/ui/3d-card-carousel';

const steps = [
  [PanelsTopLeft, 'Choose a template', 'Preview both sides of a design, then open it in the studio.'],
  [SlidersHorizontal, 'Make it yours', 'Add your details and logo. Adjust the type, colour and spacing as you go.'],
  [Printer, 'Save and print', 'Save your design to My cards, or print both sides at 3.5 × 2 inches with crop marks.'],
];

function Template({ item, onSelect }) {
  const [back, setBack] = useState(false);
  return (
    <article className="gallery-item">
      <div className={'preview preview-' + item.id}>
        <button className="preview-button" type="button" onClick={onSelect} aria-label={'Customize ' + item.name}>
          <BusinessCard preview card={item.card} flipped={back} />
          {item.id === 'meridian' && <BusinessCard preview card={item.card} flipped={!back} />}
        </button>
        <button className="flip-button" type="button" aria-label={`Flip ${item.name} to ${back ? 'front' : 'back'}`}
          title="Flip card" onClick={() => setBack(!back)}><Rotate3d size={18} /></button>
      </div>
      <button className="gallery-label" onClick={onSelect} type="button">
        <span><strong>{item.name}</strong><small>{item.industry}</small></span>
        <ArrowUpRight size={19} />
      </button>
    </article>
  );
}

export default function Templates({ onUseTemplate }) {
  const [active, setActive] = useState(0);
  const [filter, setFilter] = useState('All');
  const selected = TEMPLATE_SPECIMENS[active];
  const filtered = TEMPLATE_SPECIMENS.filter(item => filter === 'All' || item.category === filter);
  return (
    <main className="landing">
      <div className="hero">
        <div className="container hero-inner">
          <section className="hero-copy">
            <div className="eyebrow">Business card studio</div>
            <h1>Make a lasting<br />first <em>impression.</em></h1>
            <p>Design a professional business card in minutes. Choose a template, add your details, and print or save as a PDF.</p>
            <div className="hero-actions">
              <button className="btn btn-primary" type="button" onClick={() => onUseTemplate(selected.id)}>
                Start designing <ArrowUpRight size={19} />
              </button>
              <a className="btn btn-ghost" href="#templates"><LayoutGrid size={17} /> Browse templates</a>
            </div>
            <div className="hero-notes">
              <span><Check /> Free to use</span><span><Check /> No sign-up required</span>
            </div>
          </section>
          <CardCarousel cards={TEMPLATE_SPECIMENS} active={active} onChange={setActive} />
        </div>
      </div>
      <section id="templates" className="container collection" aria-labelledby="collection-title">
        <div className="section-heading">
          <h2 id="collection-title">Explore templates</h2>
          <div className="filters" role="group" aria-label="Filter templates">
            {['All','Minimal','Bold','Classic'].map(category =>
              <button key={category} type="button" aria-pressed={category === filter}
                onClick={() => setFilter(category)}>{category}</button>
            )}
          </div>
        </div>
        <div className="cards-grid">
          {filtered.map(item =>
            <Template item={item} key={item.id} onSelect={() => onUseTemplate(item.id)} />
          )}
        </div>
      </section>
      <section id="how-it-works" className="instructions">
        <div className="container">
          <div className="section-heading">
            <h2>How it works</h2>
            <button className="btn btn-primary" type="button" onClick={() => onUseTemplate(selected.id)}>
              Start designing <ArrowUpRight size={17} />
            </button>
          </div>
          <div className="steps">
            {steps.map(([Icon,title,description], index) =>
              <div key={title} className="step">
                <div><Icon size={25} strokeWidth={1.65} /><span>0{index + 1}</span></div>
                <h3>{title}</h3><p>{description}</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
