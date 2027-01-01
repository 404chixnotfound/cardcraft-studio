import { useEffect, useState } from 'react';
import {
  BadgeCheck, CalendarDays, CreditCard, LogOut, Mail, ShieldCheck, UserRound,
} from 'lucide-react';
import { api } from '../lib/api.js';

/**
 * Profile page (#profile): who you are, how you sign in, your
 * designs at a glance, and account settings (name, password).
 */
export default function Profile({ user, token, savedCards, onUserChange, onLogout, onLoginClick }) {
  const [profile, setProfile] = useState(user);
  const [name, setName] = useState(user?.name || '');

  // Session restore is async: adopt the user when it arrives.
  useEffect(() => {
    if (user && !profile) {
      setProfile(user);
      setName(user.name || '');
    }
  }, [user, profile]);
  const [passwords, setPasswords] = useState({ current: '', next: '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    api.me(token)
      .then(({ user: fresh }) => {
        setProfile(fresh);
        setName(fresh.name);
        onUserChange(fresh);
      })
      .catch(() => { /* keep the session copy */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (!user) {
    return (
      <main className="container library">
        <div className="section-heading"><div><h1>Profile</h1></div></div>
        <div className="empty-state">
          <UserRound size={36} strokeWidth={1.5} />
          <h2>You're not signed in</h2>
          <p>Log in with Google or email to see your profile and sync your cards across devices.</p>
          <button type="button" className="btn btn-primary" onClick={onLoginClick}>Log in</button>
        </div>
      </main>
    );
  }

  if (user.guest) {
    return (
      <main className="container library">
        <div className="section-heading"><div><h1>Profile</h1></div></div>
        <div className="empty-state">
          <UserRound size={36} strokeWidth={1.5} />
          <h2>Guest mode</h2>
          <p>Your {savedCards.length} design{savedCards.length === 1 ? '' : 's'} live in this browser only.
            Create an account to sync them and get a profile.</p>
          <button type="button" className="btn btn-primary" onClick={onLoginClick}>Create account</button>
        </div>
      </main>
    );
  }

  const shown = profile || user;
  const initials = (shown.name || '?')
    .split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase();
  const memberSince = shown.createdAt
    ? new Date(shown.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : null;
  const cardCount = shown.cardCount ?? savedCards.length;

  const saveName = async (e) => {
    e.preventDefault();
    setError(''); setNotice(''); setBusy(true);
    try {
      const { user: updated } = await api.updateProfile(token, { name: name.trim() });
      setProfile(p => ({ ...p, ...updated }));
      onUserChange(updated);
      setNotice('Profile updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setError(''); setNotice(''); setBusy(true);
    try {
      const { user: updated } = await api.changePassword(token, {
        currentPassword: passwords.current,
        newPassword: passwords.next,
      });
      setProfile(p => ({ ...p, ...updated }));
      setPasswords({ current: '', next: '' });
      setNotice(shown.hasPassword ? 'Password changed.' : 'Password set — you can now log in with email too.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="container library profile-page">
      <div className="section-heading">
        <div>
          <h1>Profile</h1>
          <p>Your account, sign-in and designs.</p>
        </div>
        <button type="button" className="btn" onClick={onLogout}>
          <LogOut size={16} /> Log out
        </button>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}
      {notice && <div className="form-notice" role="status">{notice}</div>}

      <section className="profile-card" aria-label="Account summary">
        <div className="profile-identity">
          {shown.avatar
            ? <img className="profile-avatar" src={shown.avatar} alt="" referrerPolicy="no-referrer" />
            : <span className="profile-avatar profile-initials" aria-hidden="true">{initials}</span>}
          <div>
            <h2>{shown.name}</h2>
            <p className="profile-email">
              <Mail size={15} aria-hidden="true" /> {shown.email}
              {shown.emailVerified && (
                <span className="verified-badge"><BadgeCheck size={14} aria-hidden="true" /> Verified</span>
              )}
            </p>
          </div>
        </div>
        <dl className="profile-stats">
          <div>
            <dt><CreditCard size={15} aria-hidden="true" /> Designs</dt>
            <dd>{cardCount}</dd>
          </div>
          <div>
            <dt><ShieldCheck size={15} aria-hidden="true" /> Sign-in</dt>
            <dd>{shown.provider === 'google' ? 'Google' : 'Email + password'}</dd>
          </div>
          {memberSince && (
            <div>
              <dt><CalendarDays size={15} aria-hidden="true" /> Member since</dt>
              <dd>{memberSince}</dd>
            </div>
          )}
        </dl>
        <div className="profile-links">
          <a className="btn btn-primary" href="#my-cards">My cards</a>
          <a className="btn" href="#studio">Open studio</a>
        </div>
      </section>

      <div className="profile-grid">
        <section className="profile-panel" aria-label="Edit profile">
          <h2>Your details</h2>
          <form onSubmit={saveName}>
            <div className="field">
              <label htmlFor="profile-name">Full name</label>
              <input id="profile-name" value={name} autoComplete="name"
                onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="profile-email">Email</label>
              <input id="profile-email" value={shown.email} disabled />
              <span className="field-hint">Email is your sign-in identity and can't be changed here.</span>
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy || name.trim() === shown.name}>
              Save changes
            </button>
          </form>
        </section>

        <section className="profile-panel" aria-label="Password">
          <h2>{shown.hasPassword ? 'Change password' : 'Set a password'}</h2>
          <p className="profile-panel-sub">
            {shown.hasPassword
              ? 'Use a password you don’t use anywhere else.'
              : 'You sign in with Google. Set a password if you also want email log-in.'}
          </p>
          <form onSubmit={savePassword}>
            {shown.hasPassword && (
              <div className="field">
                <label htmlFor="profile-current-password">Current password</label>
                <input id="profile-current-password" type="password" autoComplete="current-password"
                  value={passwords.current}
                  onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} />
              </div>
            )}
            <div className="field">
              <label htmlFor="profile-new-password">New password</label>
              <input id="profile-new-password" type="password" autoComplete="new-password"
                placeholder="At least 6 characters"
                value={passwords.next}
                onChange={(e) => setPasswords({ ...passwords, next: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy || passwords.next.length < 6}>
              {shown.hasPassword ? 'Change password' : 'Set password'}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
