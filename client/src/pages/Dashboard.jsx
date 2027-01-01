import { useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronRight, FolderOpen, Plus, Rotate3d } from 'lucide-react';
import BusinessCard from '../components/BusinessCard.jsx';
import { getTemplate, TEMPLATE_SPECIMENS } from '../lib/cardData.js';

function editedDate(card) {
  const date = new Date(card.updatedAt);
  if (!card.updatedAt || Number.isNaN(date.getTime())) return 'Saved';
  return 'Edited ' + date.toLocaleDateString(undefined, {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

function CardPair({ card }) {
  const [back, setBack] = useState(false);
  return <button type="button" className={'dashboard-pair' + (back ? ' show-reverse' : '')}
    aria-label={'Show ' + (back ? 'front' : 'back') + ' of ' + (card.title || 'card')}
    onClick={() => setBack(!back)}>
    <div aria-hidden="true" className="pair-art">
      <BusinessCard card={card} face="back" preview />
      <BusinessCard card={card} face="front" preview />
    </div>
    <span className="pair-flip"><Rotate3d size={17} /></span>
  </button>;
}

function Spotlight({ card, draft, saving, onOpen, onUseTemplate }) {
  const design = card || TEMPLATE_SPECIMENS[0].card;
  const template = getTemplate(design.templateId);
  return <section className="dashboard-feature" aria-labelledby="featured-title">
    <div className="feature-copy">
      <div className="eyebrow">{draft ? (saving ? 'Saving…' : 'Unsaved changes') : card ? 'Latest design' : 'Get started'}</div>
      <h2 id="featured-title">{card ? card.title || 'Untitled card' : 'Create your first card'}</h2>
      <p>{draft ? 'Your edits are still open in this tab.'
        : card ? editedDate(card)
        : 'Start with Forma and add your own name, details and photo.'}</p>
      {draft ? <a href="#studio" className="btn">Resume editing <ArrowUpRight size={17} /></a>
        : <button className="btn" type="button" disabled={saving}
          onClick={() => card ? onOpen(card) : onUseTemplate(template.id)}>
          {card ? 'Continue editing' : 'Use ' + template.name} <ArrowUpRight size={17} />
        </button>}
    </div>
    <CardPair key={design.id || design.templateId} card={design} />
  </section>;
}

function RecentCards({ cards, onOpen, saving }) {
  return <section className="dashboard-section" aria-labelledby="recent-heading">
    <div className="dashboard-row">
      <h2 id="recent-heading">Recent designs</h2>
      <a href="#my-cards" aria-label="View all cards">View all <ArrowRight size={16} /></a>
    </div>
    <div className="dashboard-recents">
      {cards.map(card => <button key={card.id} type="button" disabled={saving}
        className="recent-card" onClick={() => onOpen(card)}>
        <BusinessCard card={card} preview face="front" />
        <span>
          <strong>{card.title || 'Untitled card'}</strong>
          <small>{editedDate(card)}</small>
        </span>
        <ChevronRight size={17} />
      </button>)}
    </div>
  </section>;
}

export default function Dashboard({ user, cards, draft, saving, loading, error, onRetry, onOpen, onUseTemplate }) {
  const firstName = user.name?.trim().split(/\s+/)[0];
  // The API sorts by updatedAt. The current draft takes precedence over
  // its saved version, which stays accessible from My cards.
  const featured = draft || cards[0];
  const recent = cards.filter(item => item.id !== featured?.id).slice(0, 3);
  const suggestions = TEMPLATE_SPECIMENS
    .filter(item => item.id !== (featured?.templateId || TEMPLATE_SPECIMENS[0].id))
    .slice(0, 4);

  return <main className="dashboard container" aria-label="Dashboard">
    <header className="dashboard-row dashboard-intro">
      <div>
        <h1>Welcome{firstName && <>, <em>{firstName}</em></>}</h1>
        <a href="#my-cards" className="library-link"><FolderOpen size={16} />
          {loading || error ? 'My cards' : cards.length + (cards.length === 1 ? ' saved card' : ' saved cards')}
        </a>
      </div>
      <a className="btn btn-primary" href="#templates"><Plus size={18} /> New design</a>
    </header>
    {error && <div className="dashboard-error" role="alert">
      <span>Couldn’t load your cards. {error}</span>
      <button className="btn" type="button" onClick={onRetry}>Try again</button>
    </div>}
    {loading && !featured && <div className="dashboard-loading" role="status">Loading your cards…</div>}
    {(featured || (!error && !loading)) && <Spotlight card={featured} draft={draft}
      saving={saving} onOpen={onOpen} onUseTemplate={onUseTemplate} />}
    {recent.length > 0 && <RecentCards cards={recent} saving={saving} onOpen={onOpen} />}
    <section className="dashboard-section" aria-labelledby="suggestions-heading">
      <div className="dashboard-row">
        <h2 id="suggestions-heading">Explore templates</h2>
        <a href="#templates" aria-label="View all templates">View all <ArrowRight size={16} /></a>
      </div>
      <div className="dashboard-templates">
        {suggestions.map(item => <button type="button" key={item.id} disabled={saving}
          aria-label={'Customize ' + item.name} onClick={() => onUseTemplate(item.id)}>
          <div className={'preview preview-' + item.id}>
            <BusinessCard card={item.card} preview face="front" />
          </div>
          <span>{item.name} <ArrowUpRight size={16} /></span>
        </button>)}
      </div>
    </section>
  </main>;
}
