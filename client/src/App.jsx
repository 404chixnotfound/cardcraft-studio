import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar, { Brand } from './components/Navbar.jsx';
import AuthModal from './components/AuthModal.jsx';
import Studio from './pages/Studio.jsx';
import Templates from './pages/Templates.jsx';
import MyCards from './pages/MyCards.jsx';
import Profile from './pages/Profile.jsx';
import { freshCard, newDesign } from './lib/cardData.js';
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

function currentView() {
  const route = window.location.hash.slice(1);
  return ['studio', 'my-cards', 'profile'].includes(route) ? route : 'home';
}

export default function App() {
  const [view, setView] = useState(currentView);
  const [card, setCard] = useState(() => newDesign());
  const [dirty, setDirty] = useState(false);
  const [documentKey, setDocumentKey] = useState(0);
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

  const timer = useRef(null);
  const revision = useRef(0);
  const session = useRef(0);

  const openDesign = (next) => {
    if (saving) return;
    if (dirty && !window.confirm('Discard unsaved changes and open this design?')) return;
    revision.current++;
    setCard(next);
    setDirty(false);
    setDocumentKey(key => key + 1);
    window.location.hash = 'studio';
  };
  const edit = (next) => {
    revision.current++;
    setDirty(true);
    setCard(next);
  };
  const showToast = useCallback((kind, message) => {
    setToast({ kind, message });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  // Restore a previous account session (JWT in localStorage).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(AUTH_KEY));
      if (saved?.user && (saved.token || saved.user.guest)) {
        setUser(saved.user);
        setToken(saved.token);
      }
    } catch { /* no saved session */ }
  }, []);

  useEffect(() => {
    document.documentElement.style.fontSize = view === 'studio' && devMode ? rootPx + 'px' : '';
  }, [view, devMode, rootPx]);

  // Let native anchors handle movement within the landing page. When
  // switching pages, wait until the new section is mounted before scrolling.
  useEffect(() => {
    const navigate = () => setView(currentView());
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  useEffect(() => {
    const section = document.getElementById(window.location.hash.slice(1));
    if (section) section.scrollIntoView({ behavior: 'instant' });
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [view, documentKey]);

  const toggleDevMode = useCallback(() => {
    if (view !== 'studio') window.location.hash = 'studio';
    setDevMode(view !== 'studio' || !devMode);
  }, [view, devMode]);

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
      setLoadingCards(false);
      if (!user) { setSavedCards([]); return; }
      if (user.guest) {
        setSavedCards(loadGuestCards().map((c) => normalise(c, 'guest')));
        return;
      }
      if (!token) return;
      setSavedCards([]);
      setLoadingCards(true);
      try {
        const { cards } = await api.listCards(token);
        if (!cancelled) {
          // A save made while signing in can finish before this first list.
          const loaded = cards.map(c => normalise(c, 'api'));
          setSavedCards(current => {
            const existing = new Set(current.map(c => c.id));
            return [...current, ...loaded.filter(c => !existing.has(c.id))];
          });
        }
      } catch (err) {
        if (!cancelled) setCardsError(err.message);
      } finally {
        if (!cancelled) setLoadingCards(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user?.guest, token]);

  const persistGuest = (cards) => {
    saveGuestCards(cards);
    setSavedCards(cards);
  };

  const saveCard = useCallback(async (authOverride) => {
    const activeUser = authOverride?.user ?? user;
    const activeToken = authOverride?.token ?? token;

    if (!activeUser) {
      setPendingSave(true);
      setAuthOpen(true);
      return;
    }

    const savedRevision = revision.current;
    const activeSession = session.current;
    setSaving(true);
    try {
      if (activeUser.guest) {
        const existing = loadGuestCards().map((c) => normalise(c, 'guest'));
        const id = card.source === 'guest' && card.id ? card.id : crypto.randomUUID();
        const saved = normalise({ ...card, id, updatedAt: new Date().toISOString() }, 'guest');
        persistGuest([saved, ...existing.filter((c) => c.id !== id)]);
        setCard(saved);
        setDirty(false);
        showToast('success', 'Saved to My cards on this device.');
      } else {
        const payload = {
          title: card.title, templateId: card.templateId,
          fields: card.fields, style: card.style,
        };
        const { card: stored } = card.source === 'api' && card.id
          ? await api.updateCard(activeToken, card.id, payload)
          : await api.createCard(activeToken, payload);
        if (session.current !== activeSession) return;
        const saved = normalise(stored, 'api');
        setSavedCards((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);
        // Keep any newer edits typed while the API request was in flight.
        if (revision.current === savedRevision) {
          setCard(saved);
          setDirty(false);
        } else {
          setCard(current => ({ ...current, id: saved.id, source: saved.source }));
        }
        showToast('success', 'Saved to My cards.');
      }
    } catch (err) {
      showToast('error', err.name === 'QuotaExceededError'
        ? 'This browser is out of space. Try a smaller image or save to an account.'
        : err.message);
    } finally {
      setSaving(false);
      setPendingSave(false);
    }
  }, [card, user, token, showToast]);

  const updateUser = useCallback(nextUser => {
    setUser(nextUser);
    localStorage.setItem(AUTH_KEY, JSON.stringify({ user: nextUser, token }));
  }, [token]);

  const handleAuthenticated = (nextUser, nextToken) => {
    setUser(nextUser);
    setToken(nextToken);
    localStorage.setItem(AUTH_KEY, JSON.stringify({ user: nextUser, token: nextToken }));
    showToast('success', `Welcome, ${nextUser.name}.`);
    if (pendingSave) saveCard({ user: nextUser, token: nextToken });
  };

  const handleGuest = () => {
    const guest = { name: 'Guest', email: '', guest: true };
    localStorage.setItem(AUTH_KEY, JSON.stringify({ user: guest, token: null }));
    setUser(guest);
    setToken(null);
    showToast('success', 'Guest designs are saved in this browser.');
    if (pendingSave) saveCard({ user: guest, token: null });
  };

  const handleLogout = () => {
    session.current++;
    setUser(null);
    setToken(null);
    setSavedCards([]);
    localStorage.removeItem(AUTH_KEY);
    setCard((c) => ({ ...c, id: null, source: undefined }));
  };

  const handleDuplicate = async (saved) => {
    const activeSession = session.current;
    const copy = { ...structuredClone(saved), id: null, source: undefined, title: `${saved.title} (copy)` };
    try {
      if (user?.guest) {
        const stored = normalise({ ...copy, id: crypto.randomUUID(), updatedAt: new Date().toISOString() }, 'guest');
        persistGuest([stored, ...savedCards]);
      } else if (token) {
        const { card: stored } = await api.createCard(token, {
          title: copy.title, templateId: copy.templateId, fields: copy.fields, style: copy.style,
        });
        if (session.current !== activeSession) return;
        setSavedCards((prev) => [normalise(stored, 'api'), ...prev]);
      }
      showToast('success', `Duplicated “${saved.title}”.`);
    } catch (err) {
      setCardsError(err.message);
    }
  };

  const handleDelete = async (saved) => {
    const activeSession = session.current;
    if (!window.confirm(`Delete “${saved.title}”? This cannot be undone.`)) return;
    try {
      if (saved.source === 'guest') {
        persistGuest(savedCards.filter((c) => c.id !== saved.id));
      } else if (token) {
        await api.deleteCard(token, saved.id);
        if (session.current !== activeSession) return;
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
        user={user}
        onLoginClick={() => setAuthOpen(true)}
        onLogout={handleLogout}
      />

      {view === 'home' && <Templates onUseTemplate={id => openDesign(newDesign(id))} />}

      {view === 'studio' && (
        <Studio
          card={card}
          key={documentKey}
          onChange={edit}
          onNew={() => openDesign(newDesign())}
          onToggleDevMode={toggleDevMode}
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
          onOpen={saved => openDesign(structuredClone(saved))}
          onDuplicate={handleDuplicate}
          onDelete={handleDelete}
          onLoginClick={() => setAuthOpen(true)}
          onBrowseTemplates={() => { window.location.hash = 'templates'; }}
        />
      )}

      {view === 'profile' && (
        <Profile
          user={user}
          token={token}
          savedCards={savedCards}
          key={token || 'local'}
          onUserChange={updateUser}
          onLogout={handleLogout}
          onLoginClick={() => setAuthOpen(user?.guest ? 'register' : 'login')}
        />
      )}

      {view !== 'studio' && (
        <footer className="site-footer">
          <div className="container">
            <Brand />
            <small>CS Group 2 · Question 8 · Module 4.3</small>
            <a href="#templates">Templates</a>
            <a href="#studio">Open studio ↗</a>
          </div>
        </footer>
      )}

      {toast && (
        <div className={`toast toast-global toast-${toast.kind}`} role="status">{toast.message}</div>
      )}

      {authOpen && <AuthModal
        initialTab={authOpen === 'register' ? 'register' : 'login'}
        saving={pendingSave}
        onClose={() => { setAuthOpen(false); setPendingSave(false); }}
        onAuthenticated={handleAuthenticated}
        onGuest={handleGuest}
      />}
    </>
  );
}
