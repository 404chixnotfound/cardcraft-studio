import { Copy, FolderOpen, Trash2 } from 'lucide-react';
import BusinessCard from '../components/BusinessCard.jsx';
import { TEMPLATES } from '../lib/cardData.js';

export default function MyCards({ cards, user, loading, error, onOpen, onDuplicate, onDelete, onLoginClick, onBrowseTemplates }) {
  const templateName = (id) => (TEMPLATES.find((t) => t.id === id) || {}).name || id;

  return (
    <main className="page">
      <div className="page-hero">
        <div className="eyebrow">Your workspace / Library</div>
        <h1>Your designs<span className="brand-period">.</span></h1>
        <p>
          {user?.guest
            ? 'Guest designs saved in this browser. Sign in to save designs to your account.'
            : user
              ? `Designs saved to ${user.email}.`
              : 'Log in — or continue as Guest — to save designs here.'}
        </p>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}
      {loading && <p style={{ color: 'var(--muted)' }}>Loading your cards…</p>}

      {!loading && cards.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon"><FolderOpen size={30} /></div><h2>A fresh canvas.</h2>
          <p>Pick a template, make it yours in the Editor, then hit Save Design.</p>
          <p style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={onBrowseTemplates}>Browse templates</button>
            {!user && (
              <button type="button" className="btn" onClick={onLoginClick}>Login / Continue as Guest</button>
            )}
          </p>
        </div>
      )}

      <div className="cards-grid">
        {cards.map((saved) => (
          <article className="saved-item" key={saved.id}>
            <div className={'saved-preview preview-' + saved.templateId}><div className="preview-card"><BusinessCard card={saved} /></div></div>
            <h3>{saved.title}</h3>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.8125rem', justifySelf: 'start' }}>
              {templateName(saved.templateId)}
              {saved.updatedAt ? ` · updated ${new Date(saved.updatedAt).toLocaleDateString()}` : ''}
            </p>
            <div className="saved-actions">
              <button type="button" className="btn btn-primary" onClick={() => onOpen(saved)}>
                <FolderOpen size={15} aria-hidden="true" /> Open in Editor
              </button>
              <button type="button" className="btn" onClick={() => onDuplicate(saved)}>
                <Copy size={15} aria-hidden="true" /> Duplicate
              </button>
              <button type="button" className="btn btn-danger" onClick={() => onDelete(saved)}>
                <Trash2 size={15} aria-hidden="true" /> Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
