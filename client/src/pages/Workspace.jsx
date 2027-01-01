import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Navbar, { Footer } from '../components/Navbar.jsx';
import Dashboard from './Dashboard.jsx';
import Studio from './Studio.jsx';
import { TemplateGallery } from './Templates.jsx';
import MyCards from './MyCards.jsx';
import Profile from './Profile.jsx';
import { freshCard, newDesign } from '../lib/cardData.js';
import { api } from '../lib/api.js';

function normalise(raw) {
  return { ...freshCard(raw), id: raw._id || raw.id };
}

function payload({ title, templateId, fields, style }) {
  return { title, templateId, fields, style };
}

// A workspace belongs to one verified session. Logging out unmounts the
// editor, its print sheet, outstanding UI callbacks and account data together.
export default function Workspace({ user, token, view, initialTemplate, onLogout, onUserChange }) {
  const [card, setCard] = useState(() => newDesign(initialTemplate));
  const [dirty, setDirty] = useState(false);
  const [documentKey, setDocumentKey] = useState(0);
  const [devMode, setDevMode] = useState(false);
  const [rootPx, setRootPx] = useState(16);
  const [savedCards, setSavedCards] = useState([]);
  const [loadingCards, setLoadingCards] = useState(true);
  const [cardsError, setCardsError] = useState('');
  const [request, setRequest] = useState(0);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const revision = useRef(0);

  const openDesign = next => {
    if (saving) return;
    if (dirty && !window.confirm('Discard unsaved changes and open this design?')) return;
    revision.current++;
    setCard(next);
    setDirty(false);
    setDocumentKey(key => key + 1);
    window.location.hash = 'studio';
  };

  const edit = next => {
    revision.current++;
    setDirty(true);
    setCard(next);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  useLayoutEffect(() => {
    document.documentElement.style.fontSize = view === 'studio' && devMode ? rootPx + 'px' : '';
    return () => { document.documentElement.style.fontSize = ''; };
  }, [view, devMode, rootPx]);

  useLayoutEffect(() => {
    const titles = { dashboard: 'Dashboard', 'my-cards': 'My cards', profile: 'Profile', templates: 'Templates', studio: 'Studio' };
    const title = document.title;
    document.title = titles[view] + ' · CardCraft';
    window.scrollTo({ top: 0, behavior: 'instant' });
    return () => { document.title = title; };
  }, [view, documentKey]);

  const toggleDevMode = useCallback(() => {
    if (view !== 'studio') window.location.hash = 'studio';
    setDevMode(view !== 'studio' || !devMode);
  }, [view, devMode]);

  useEffect(() => {
    const onKey = e => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleDevMode();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleDevMode]);

  useEffect(() => {
    let cancelled = false;
    setLoadingCards(true);
    setCardsError('');
    api.listCards(token).then(({ cards }) => {
      if (cancelled) return;
      // A new design may finish saving before the initial library request.
      setSavedCards(current => {
        const known = new Set(current.map(c => c.id));
        return [...current, ...cards.map(normalise).filter(c => !known.has(c.id))];
      });
    }).catch(err => {
      if (!cancelled) setCardsError(err.message);
    }).finally(() => {
      if (!cancelled) setLoadingCards(false);
    });
    return () => { cancelled = true; };
  }, [token, request]);

  function retryLibrary() {
    setRequest(value => value + 1);
  }

  async function saveCard() {
    const savedRevision = revision.current;
    setSaving(true);
    try {
      const { card: stored } = card.id
        ? await api.updateCard(token, card.id, payload(card))
        : await api.createCard(token, payload(card));
      const saved = normalise(stored);
      setSavedCards(prev => [saved, ...prev.filter(c => c.id !== saved.id)]);
      if (revision.current === savedRevision) {
        setCard(saved);
        setDirty(false);
      } else {
        setCard(current => ({ ...current, id: saved.id }));
      }
      setToast({ kind: 'success', message: 'Saved to My cards.' });
    } catch (err) {
      setToast({ kind: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function duplicate(saved) {
    try {
      const { card: stored } = await api.createCard(token, {
        ...payload(saved), title: saved.title + ' (copy)',
      });
      setSavedCards(prev => [normalise(stored), ...prev]);
      setToast({ kind: 'success', message: 'Duplicated “' + saved.title + '”.' });
    } catch (err) {
      setToast({ kind: 'error', message: err.message });
    }
  }

  async function remove(saved) {
    if (!window.confirm('Delete “' + saved.title + '”? This cannot be undone.')) return;
    try {
      await api.deleteCard(token, saved.id);
      setSavedCards(prev => prev.filter(c => c.id !== saved.id));
      setCard(current => current.id === saved.id ? { ...current, id: null } : current);
    } catch (err) {
      setToast({ kind: 'error', message: err.message });
    }
  }

  return <>
    <Navbar view={view} user={user} onLogout={onLogout} />
    {view === 'dashboard' && <Dashboard user={user} cards={savedCards}
      draft={dirty ? card : null} saving={saving}
      loading={loadingCards} error={cardsError} onRetry={retryLibrary}
      onOpen={saved => openDesign(structuredClone(saved))}
      onUseTemplate={id => openDesign(newDesign(id))} />}
    {view === 'templates' && <main className="container library">
      <TemplateGallery workspace onUseTemplate={id => openDesign(newDesign(id))} />
    </main>}
    {view === 'studio' && <Studio key={documentKey} card={card} onChange={edit}
      onNew={() => openDesign(newDesign())} onToggleDevMode={toggleDevMode}
      devMode={devMode} rootPx={rootPx} onRootPx={setRootPx} onSave={saveCard} saving={saving} />}
    {view === 'my-cards' && <MyCards cards={savedCards} user={user} loading={loadingCards}
      error={cardsError} onRetry={retryLibrary} onOpen={saved => openDesign(structuredClone(saved))}
      onDuplicate={duplicate} onDelete={remove}
      onBrowseTemplates={() => { window.location.hash = 'templates'; }} />}
    {view === 'profile' && <Profile user={user} token={token} savedCards={savedCards}
      onUserChange={onUserChange} onLogout={onLogout} />}
    {view !== 'studio' && <Footer signedIn />}
    {toast && <div className={'toast toast-global toast-' + toast.kind} role="status">{toast.message}</div>}
  </>;
}
