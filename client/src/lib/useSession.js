import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { expiryTime, storedToken } from './access.js';

const AUTH_KEY = 'cardcraft.auth.v1';

function readToken() {
  try { return storedToken(localStorage.getItem(AUTH_KEY)); }
  catch { return null; }
}

function pendingSession() {
  return { token: readToken(), user: null, error: '' };
}

export default function useSession() {
  const [session, setSession] = useState(pendingSession);
  const { token, user, error } = session;

  const signOut = useCallback(() => {
    try { localStorage.removeItem(AUTH_KEY); } catch { /* Storage unavailable. */ }
    setSession({ token: null, user: null, error: '' });
  }, []);

  const signIn = useCallback((account, credential) => {
    if (!account?.id || account.guest || !credential) throw new Error('Please sign in again.');
    try { localStorage.setItem(AUTH_KEY, JSON.stringify({ token: credential })); }
    catch { /* Private browsing can restrict persistence. */ }
    setSession({ user: account, token: credential, error: '' });
  }, []);

  const updateUser = useCallback(account => {
    setSession(current => current.user?.id === account.id && current.token === token
      ? { ...current, user: account } : current);
  }, [token]);

  useEffect(() => {
    if (!token || user || error) return;
    const controller = new AbortController();
    api.me(token, controller.signal).then(({ user: account }) => {
      if (controller.signal.aborted) return;
      if (!account?.id || account.guest) return signOut();
      setSession({ user: account, token, error: '' });
    }).catch(err => {
      if (controller.signal.aborted) return;
      if ([401, 403, 404].includes(err.status)) signOut();
      else setSession({ token, user: null, error: 'Could not verify your session. Check your connection and try again.' });
    });
    return () => controller.abort();
  }, [token, user, error, signOut]);

  useEffect(() => {
    const sync = event => {
      if (event.key === AUTH_KEY || event.key === null) setSession(pendingSession());
    };
    const restore = event => {
      if (event.persisted) setSession(pendingSession());
    };
    window.addEventListener('storage', sync);
    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('pageshow', restore);
    };
  }, []);

  useEffect(() => {
    if (!user || !token) return;
    const expires = expiryTime(token);
    const checkTime = () => {
      if (expires !== null && Date.now() >= expires) signOut();
    };
    const reject = event => {
      if (event.detail === token) signOut();
    };
    const timer = expires === null ? null : setTimeout(checkTime, Math.max(0, expires - Date.now()));
    document.addEventListener('visibilitychange', checkTime);
    window.addEventListener('cardcraft:unauthorized', reject);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', checkTime);
      window.removeEventListener('cardcraft:unauthorized', reject);
    };
  }, [user, token, signOut]);

  return { token, user, error, signIn, signOut, updateUser, retry: () => setSession(pendingSession()) };
}
