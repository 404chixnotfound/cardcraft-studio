import { useEffect, useLayoutEffect, useState } from 'react';
import Navbar, { Footer } from './components/Navbar.jsx';
import AuthModal from './components/AuthModal.jsx';
import Templates from './pages/Templates.jsx';
import Workspace from './pages/Workspace.jsx';
import useSession from './lib/useSession.js';
import { getRoute } from './lib/access.js';

function readHash() {
  return window.location.hash;
}

export default function App() {
  const { user, token, error, signIn, signOut, updateUser, retry } = useSession();
  const [hash, setHash] = useState(readHash);
  const [initialTemplate, setInitialTemplate] = useState(null);
  const route = getRoute(hash, Boolean(user));

  function replaceHash(next) {
    window.history.replaceState(window.history.state, '', next);
    setHash(next);
  }

  useLayoutEffect(() => {
    const navigate = () => setHash(readHash());
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  useLayoutEffect(() => {
    if (user && route.hash !== hash) replaceHash(route.hash);
    if (!user) setInitialTemplate(null);
  }, [user, hash, route.hash]);

  function logout() {
    replaceHash('#home');
    signOut();
  }

  if (token && !user) {
    return <main className="session-check">
      <div className="brand"><img src="/cardcraft.svg" alt="" />CardCraft</div>
      {error ? <>
        <p role="alert">{error}</p>
        <div>
          <button className="btn btn-primary" onClick={retry}>Try again</button>
          <button className="btn" onClick={logout}>Log out</button>
        </div>
      </> : <p role="status">Checking your session…</p>}
    </main>;
  }

  if (!user) {
    return <Landing key={route.requiresLogin ? hash : 'home'} requiresLogin={route.requiresLogin}
      onDismiss={() => { if (route.requiresLogin) replaceHash('#home'); }}
      onSignIn={(account, credential, template) => {
        signIn(account, credential);
        setInitialTemplate(template);
        replaceHash(route.requiresLogin ? hash : '#studio');
      }} />;
  }

  return <Workspace key={token} user={user} token={token} view={route.view}
    initialTemplate={initialTemplate} onLogout={logout} onUserChange={updateUser} />;
}

function Landing({ requiresLogin, onDismiss, onSignIn }) {
  const [prompt, setPrompt] = useState(requiresLogin ? {} : null);

  useLayoutEffect(() => {
    const anchor = document.getElementById(readHash().slice(1));
    if (anchor) anchor.scrollIntoView({ behavior: 'instant' });
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    const shortcut = e => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setPrompt(current => current || {});
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  return <>
    <Navbar view="home" onLoginClick={() => setPrompt({})} />
    <Templates onUseTemplate={template => setPrompt({ template })} />
    <Footer />
    {prompt && <AuthModal
      onClose={() => { setPrompt(null); onDismiss(); }}
      onAuthenticated={(account, credential) => onSignIn(account, credential, prompt.template)}
    />}
  </>;
}
