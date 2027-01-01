import { useState } from 'react';
import { Copy, FilePlus2, FolderOpen, Pencil, Rotate3d, Trash2 } from 'lucide-react';
import BusinessCard from '../components/BusinessCard.jsx';
import { getTemplate } from '../lib/cardData.js';

function SavedDesign({ card, onOpen, onDuplicate, onDelete }) {
  const [back, setBack] = useState(false);
  const title = card.title || 'Untitled card';
  return (
    <article className="saved-item">
      <div className={'preview preview-' + card.templateId}>
        <button className="preview-button" type="button" onClick={() => onOpen(card)} aria-label={'Open ' + title}>
          <BusinessCard preview card={card} flipped={back} />
        </button>
        <button type="button" className="flip-button" aria-label={'Flip ' + title}
          onClick={() => setBack(!back)}><Rotate3d size={18} /></button>
      </div>
      <h2 className="saved-title">{title}</h2>
      <p className="saved-meta">
        {getTemplate(card.templateId).name}
        {card.updatedAt && ' · ' + new Date(card.updatedAt).toLocaleDateString(undefined, {dateStyle: 'medium'})}
      </p>
      <div className="saved-actions">
        <button type="button" className="btn btn-primary" onClick={() => onOpen(card)}>
          <Pencil size={15} /> Edit
        </button>
        <button type="button" className="btn" onClick={() => onDuplicate(card)}>
          <Copy size={15} /> Duplicate
        </button>
        <button type="button" className="btn btn-danger" aria-label={'Delete ' + title}
          title="Delete" onClick={() => onDelete(card)}><Trash2 size={16} /></button>
      </div>
    </article>
  );
}

export default function MyCards({ cards, user, loading, error, onRetry, onOpen, onDuplicate, onDelete, onBrowseTemplates }) {
  return (
    <main className="container library">
      <div className="section-heading">
        <div>
          <h1>My cards</h1>
          <p>Saved to {user.email}</p>
        </div>
        <button className="btn btn-primary" type="button" onClick={onBrowseTemplates}><FilePlus2 size={17} /> New design</button>
      </div>
      {error && <div className="form-error" role="alert">{error} <button className="btn" onClick={onRetry}>Try again</button></div>}
      {loading && <p role="status">Loading your cards…</p>}
      {!loading && !error && !cards.length && (
        <div className="empty-state">
          <FolderOpen size={36} strokeWidth={1.5} />
          <h2>No cards yet</h2>
          <p>Choose a template, add your details, then select Save design in the editor.</p>
          <button type="button" className="btn" onClick={onBrowseTemplates}>Browse templates</button>
        </div>
      )}
      <div className="cards-grid">
        {cards.map(card => <SavedDesign key={card.id} card={card} onOpen={onOpen} onDuplicate={onDuplicate} onDelete={onDelete} />)}
      </div>
    </main>
  );
}
