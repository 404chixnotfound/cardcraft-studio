import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, UserRound } from 'lucide-react';

export function Avatar({ user }) {
  const [failed, setFailed] = useState('');
  const initials = user.name?.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  return <span className="account-avatar" aria-hidden="true">
    {user.avatar && user.avatar !== failed
      ? <img src={user.avatar} alt="" referrerPolicy="no-referrer" onError={() => setFailed(user.avatar)} />
      : user.guest ? <UserRound size="55%" /> : initials || '?'}
  </span>;
}

export function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  return <div className="password-input">
    <input {...props} type={visible ? 'text' : 'password'} />
    <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
      onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button>
  </div>;
}

let scriptReady;
function googleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (!scriptReady) {
    scriptReady = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = () => window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject();
      script.onerror = () => { script.remove(); reject(); };
      document.head.appendChild(script);
    }).catch(() => { scriptReady = undefined; throw new Error('Google unavailable'); });
  }
  return scriptReady;
}

export function GoogleButton({ clientId, onCredential, busy }) {
  const root = useRef(null);
  const latest = useRef(onCredential);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState('loading');
  useEffect(() => { latest.current = onCredential; }, [onCredential]);

  useEffect(() => {
    const node = root.current;
    let observer, cancelled = false, width = 0;
    const timer = setTimeout(() => {
      if (!window.google?.accounts?.id) scriptReady = undefined;
      setState('error');
    }, 12000);
    googleIdentity().then(id => {
      if (cancelled) return;
      id.initialize({
        client_id: clientId,
        callback: ({ credential }) => { if (!cancelled) latest.current(credential); },
      });
      const draw = () => {
        const next = Math.min(400, Math.floor(node.clientWidth));
        if (cancelled || next === width || !next) return;
        width = next;
        node.replaceChildren();
        id.renderButton(node, { theme: 'outline', size: 'large', width, text: 'continue_with' });
        clearTimeout(timer);
        setState('ready');
      };
      draw();
      observer = new ResizeObserver(draw);
      observer.observe(node);
    }).catch(() => { if (!cancelled) setState('error'); });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      observer?.disconnect();
      node.replaceChildren();
    };
  }, [clientId, attempt]);

  return <>
    <div className="google-option" inert={busy ? '' : undefined}>
      <div ref={root} className="google-button" />
      {state === 'loading' && <span role="status">Loading Google sign-in…</span>}
      {state === 'error' && <button type="button" onClick={() => {
        setState('loading'); setAttempt(attempt + 1);
      }}>Google unavailable · Try again</button>}
    </div>
    <div className="auth-divider">or use email</div>
  </>;
}
