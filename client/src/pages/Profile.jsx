import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BadgeCheck, CalendarDays, CreditCard, LogOut, ShieldCheck, UserRound } from 'lucide-react';
import { api } from '../lib/api.js';
import { Avatar, PasswordInput } from '../components/AccountControls.jsx';

export default function Profile({ user, token, savedCards, onUserChange, onLogout, onLoginClick }) {
  const [name, setName] = useState(null);
  const [security, setSecurity] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', next: '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const revision = useRef(0);

  useEffect(() => {
    if (!token) return;
    const version = ++revision.current;
    api.me(token).then(({ user: fresh }) => {
      if (version === revision.current) onUserChange(fresh);
    }).catch(() => { /* Offline — keep the session copy. */ });
    return () => { revision.current++; };
  }, [token, onUserChange]);

  if (!user || user.guest) {
    return <main className="container profile-page">
      <div className="profile-cover guest-cover">
        <div>
          <h1>{user ? 'Guest profile' : 'Your profile'}</h1>
          <p>{user ? 'Guest designs stay in this browser. Sign in to save new cards to your account.'
            : 'Sign in to manage your account and open saved cards across devices.'}</p>
          <div className="profile-actions">
            <button className="btn" onClick={onLoginClick}>{user ? 'Create account' : 'Log in'} <ArrowUpRight size={16}/></button>
            {user && <a href="#my-cards">My cards ({savedCards.length})</a>}
          </div>
        </div>
      </div>
    </main>;
  }

  const memberSince = user.createdAt && new Date(user.createdAt)
    .toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const value = name ?? user.name;
  const google = user.provider === 'google';
  const passwordAction = user.hasPassword ? 'Change password' : 'Set password';

  function switchPanel(next) {
    setSecurity(next);
    setPasswords({ current: '', next: '' });
    setNotice('');
    setError('');
  }

  async function save(event) {
    event.preventDefault();
    const version = ++revision.current;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const { user: updated } = security
        ? await api.changePassword(token, { currentPassword: passwords.current, newPassword: passwords.next })
        : await api.updateProfile(token, { name: value.trim() });
      if (version !== revision.current) return;
      onUserChange(updated);
      if (security) {
        setPasswords({ current: '', next: '' });
        setNotice(user.hasPassword ? 'Password changed.' : 'You can now sign in with Google or your password.');
      } else {
        setName(null);
        setNotice('Name updated.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const passwordField = (key, label, id) => <div className="field" key={key}>
    <label htmlFor={'profile-' + id}>{label}</label>
    <PasswordInput id={'profile-' + id} autoComplete={id} required disabled={busy}
      placeholder={key === 'next' ? 'At least 6 characters' : 'Enter your current password'}
      value={passwords[key]} onChange={e => setPasswords({ ...passwords, [key]: e.target.value })} />
  </div>;

  return <main className="container profile-page">
    <section className="profile-cover" aria-label="Your profile">
      <Avatar user={user} />
      <div>
        <h1>{user.name}</h1>
        <p>{user.email}</p>
        {memberSince && <small><CalendarDays size={14} /> Member since {memberSince}</small>}
      </div>
    </section>
    <div className="profile-settings">
      <nav aria-label="Account settings">
        <button aria-pressed={!security} disabled={busy} onClick={() => switchPanel(false)}>
          <UserRound size={18} />Personal details
        </button>
        <button aria-pressed={security} disabled={busy} onClick={() => switchPanel(true)}>
          <ShieldCheck size={18} />Sign-in &amp; security
        </button>
        <a href="#my-cards"><CreditCard size={18} />My cards <span>{savedCards.length}</span></a>
        <button onClick={onLogout}><LogOut size={18} />Log out</button>
      </nav>
      <section className="profile-panel" key={String(security)}>
        <h2>{security ? 'Sign-in & security' : 'Personal details'}</h2>
        <p>{security
          ? google ? user.hasPassword ? 'You can sign in with Google or your email and password.'
            : 'You sign in with Google. Add a password to use your email too.'
            : 'You sign in with your email and password.'
          : 'Your account name is separate from the name on your cards.'}</p>
        <form onSubmit={save}>
          {security ? <>
            <input type="hidden" autoComplete="username" value={user.email} />
            {user.hasPassword && passwordField('current', 'Current password', 'current-password')}
            {passwordField('next', 'New password', 'new-password')}
          </> : <>
            <div className="field">
              <label htmlFor="profile-name">Full name</label>
              <input id="profile-name" required maxLength={80} disabled={busy} value={value} autoComplete="name"
                onChange={event => { setNotice(''); setName(event.target.value); }} />
            </div>
            <div className="field">
              <label htmlFor="profile-email">Email address
                {user.emailVerified && <span className="verified-badge"><BadgeCheck size={15} />Verified</span>}
              </label>
              <input id="profile-email" value={user.email} readOnly />
            </div>
          </>}
          {error && <div className="form-error" role="alert">{error}</div>}
          {notice && <div className="form-notice" role="status">{notice}</div>}
          <button type="submit" className="btn btn-primary" disabled={busy || (security
            ? passwords.next.length < 6 || (user.hasPassword && !passwords.current)
            : value.trim().length < 2 || value.trim() === user.name)}>
            {busy ? 'Saving…' : security ? passwordAction : 'Save changes'}
          </button>
        </form>
      </section>
    </div>
  </main>;
}
