import { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import AuthModal from './components/AuthModal.jsx';
import Studio from './pages/Studio.jsx';
import Templates from './pages/Templates.jsx';
import MyCards from './pages/MyCards.jsx';
import { freshCard, applyTemplate } from './lib/cardData.js';
import { api, loadGuestCards, saveGuestCards } from './lib/api.js';

const AUTH_KEY = 'cardcraft.auth.v1';

// API cards use Mongo `_id`; guest cards use a local `id`. Normalise both.
function normalise(raw, source) {
  const base = freshCard(raw);
  return {
    ...base,
    id: raw.id || raw._id || null,
    source,
    updatedAt: raw.updatedAt || null,
  };
}

export default function App() {
  const [view, setView] = useState('templates');
  const [card, setCard] = useState(() => freshCard());
  const [devMode, setDevMode] = useState(false);
  const [rootPx, setRootPx] = useState(16);
  const [authOpen, setAuthOpen] = useState(false);
  const [user, setUser] = useState(null);   // { name, email, guest? }
  const [token, setToken] = useState(null); // JWT, account users only
  const [savedCards, setSavedCards] = useState([]);
  const [loadingCards, setLoadingCards] = useState(false);
  const [cardsError, setCardsError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [pendingSave, setPendingSave] = useState(false);

  const showToast = useCallback((kind, message) => {
    setToast({ kind, message });
    setTimeout(() => setToast(null), 4500);
  }, []);

  // Restore a previous account session (JWT in localStorage).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(AUTH_KEY));
      if (saved?.user && saved?.token) {
        setUser(saved.user);
        setToken(saved.token);
      }
    } catch { /* no saved session */ }
  }, []);

  // Root font-size drives every rem in the app (Dev Mode demo).
  useEffect(() => {
    document.documentElement.style.fontSize = `${rootPx}px`;
  }, [rootPx]);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [view]);

  const toggleDevMode = useCallback(() => {
    setDevMode((on) => {
      if (!on) setView('studio'); // the X-Ray lives on the editor canvas
      return !on;
    });
  }, []);

  // Easter egg shortcut: Ctrl/Cmd + Shift + B
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleDevMode();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleDevMode]);

  // Load the right library whenever the signed-in identity changes.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setCardsError('');
      if (!user) { setSavedCards([]); return; }
      if (user.guest) {
        setSavedCards(loadGuestCards().map((c) => normalise(c, 'guest')));
        return;
      }
      if (!token) return;
      setLoadingCards(true);
      try {
        const { cards } = await api.listCards(token);
        if (!cancelled) setSavedCards(cards.map((c) => normalise(c, 'api')));
      } catch (err) {
        if (!cancelled) setCardsError(err.message);
      } finally {
        if (!cancelled) setLoadingCards(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user, token]);

  const persistGuest = (cards) => {
    setSavedCards(cards);
    saveGuestCards(cards);
  };

  const saveCard = useCallback(async (authOverride) => {
    const activeUser = authOverride?.user ?? user;
    const activeToken = authOverride?.token ?? token;

    if (!activeUser) {
      setPendingSave(true);
      setAuthOpen(true);
      showToast('error', 'Log in to save to MongoDB, or continue as Guest to save in this browser.');
      return;
    }

    setSaving(true);
    try {
      if (activeUser.guest) {
        const existing = loadGuestCards().map((c) => normalise(c, 'guest'));
        const id = card.source === 'guest' && card.id ? card.id : crypto.randomUUID();
        const saved = normalise({ ...card, id, updatedAt: new Date().toISOString() }, 'guest');
        persistGuest([saved, ...existing.filter((c) => c.id !== id)]);
        setCard(saved);
        showToast('success', 'Saved to My Cards (Guest Mode — this browser only).');
      } else {
        const payload = {
          title: card.title, templateId: card.templateId,
          fields: card.fields, style: card.style,
        };
        const { card: stored } = card.source === 'api' && card.id
          ? await api.updateCard(activeToken, card.id, payload)
          : await api.createCard(activeToken, payload);
        const saved = normalise(stored, 'api');
        setSavedCards((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);
        setCard(saved);
        showToast('success', 'Saved to your account in MongoDB.');
      }
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setSaving(false);
      setPendingSave(false);
    }
  }, [card, user, token, showToast]);

  const handleAuthenticated = (nextUser, nextToken) => {
    setUser(nextUser);
    setToken(nextToken);
    localStorage.setItem(AUTH_KEY, JSON.stringify({ user: nextUser, token: nextToken }));
    showToast('success', `Welcome, ${nextUser.name}.`);
    if (pendingSave) saveCard({ user: nextUser, token: nextToken });
  };

  const handleGuest = () => {
    const guest = { name: 'Guest', email: '', guest: true };
    setUser(guest);
    setToken(null);
    showToast('success', 'Guest Mode on — designs save in this browser.');
    if (pendingSave) saveCard({ user: guest, token: null });
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    setSavedCards([]);
    localStorage.removeItem(AUTH_KEY);
    setCard((c) => ({ ...c, id: null, source: undefined }));
  };

  const handleDuplicate = async (saved) => {
    const copy = { ...structuredClone(saved), id: null, source: undefined, title: `${saved.title} (copy)` };
    try {
      if (user?.guest) {
        const stored = normalise({ ...copy, id: crypto.randomUUID(), updatedAt: new Date().toISOString() }, 'guest');
        persistGuest([stored, ...savedCards]);
      } else if (token) {
        const { card: stored } = await api.createCard(token, {
          title: copy.title, templateId: copy.templateId, fields: copy.fields, style: copy.style,
        });
        setSavedCards((prev) => [normalise(stored, 'api'), ...prev]);
      }
      showToast('success', `Duplicated “${saved.title}”.`);
    } catch (err) {
      setCardsError(err.message);
    }
  };

  const handleDelete = async (saved) => {
    if (!window.confirm(`Delete “${saved.title}”? This cannot be undone.`)) return;
    try {
      if (saved.source === 'guest') {
        persistGuest(savedCards.filter((c) => c.id !== saved.id));
      } else if (token) {
        await api.deleteCard(token, saved.id);
        setSavedCards((prev) => prev.filter((c) => c.id !== saved.id));
      }
      if (card.id === saved.id) setCard((c) => ({ ...c, id: null, source: undefined }));
    } catch (err) {
      setCardsError(err.message);
    }
  };

  return (
    <>
      <Navbar
        view={view}
        onNavigate={setView}
        devMode={devMode}
        onToggleDevMode={toggleDevMode}
        user={user}
        onLoginClick={() => setAuthOpen(true)}
        onLogout={handleLogout}
      />

      {view === 'templates' && (
        <Templates
          card={card}
          onUseTemplate={(templateId) => {
            setCard((c) => applyTemplate(c, templateId));
            setView('studio');
          }}
        />
      )}

      {view === 'studio' && (
        <Studio
          card={card}
          onChange={setCard}
          onNew={() => setCard(freshCard())}
          devMode={devMode}
          rootPx={rootPx}
          onRootPx={setRootPx}
          onSave={() => saveCard()}
          saving={saving}
        />
      )}

      {view === 'my-cards' && (
        <MyCards
          cards={savedCards}
          user={user}
          loading={loadingCards}
          error={cardsError}
          onOpen={(saved) => { setCard(structuredClone(saved)); setView('studio'); }}
          onDuplicate={handleDuplicate}
          onDelete={handleDelete}
          onLoginClick={() => setAuthOpen(true)}
          onBrowseTemplates={() => setView('templates')}
        />
      )}

      {view !== 'studio' && <footer className="site-footer">
        <span>CardCraft<span className="brand-period">.</span> <small>STUDIO</small></span>
        <p>Designed for the details.</p>
        <small>CS Group 2 · Question 8 / Module 4.3</small>
      </footer>}

      {toast && (
        <div className={`toast toast-global toast-${toast.kind}`} role="status">{toast.message}</div>
      )}

      <AuthModal
        open={authOpen}
        onClose={() => { setAuthOpen(false); setPendingSave(false); }}
        onAuthenticated={handleAuthenticated}
        onGuest={handleGuest}
      />
    </>
  );
}
