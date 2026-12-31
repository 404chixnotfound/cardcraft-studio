import { useEffect, useState } from 'react';
import { X, UserRound } from 'lucide-react';
import { api } from '../lib/api.js';

/**
 * Login / Create Account / Continue as Guest.
 * Guest Mode lets evaluators test the studio + Dev Mode instantly;
 * guest cards save to localStorage instead of MongoDB.
 */
export default function AuthModal({ open, onClose, onAuthenticated, onGuest }) {
  const [tab, setTab] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const validate = () => {
    const next = {};
    if (tab === 'register' && form.name.trim().length < 2) next.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (form.password.length < 6) next.password = 'Password must be at least 6 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    setBusy(true);
    try {
      const payload = tab === 'register'
        ? { name: form.name.trim(), email: form.email.trim(), password: form.password }
        : { email: form.email.trim(), password: form.password };
      const { user, token } = tab === 'register' ? await api.register(payload) : await api.login(payload);
      onAuthenticated(user, token);
      onClose();
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const field = (key, label, props) => (
    <div className="field">
      <label htmlFor={`auth-${key}`}>{label}</label>
      <input
        id={`auth-${key}`}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        aria-invalid={Boolean(errors[key])}
        {...props}
      />
      {errors[key] && <span className="field-error">{errors[key]}</span>}
    </div>
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal" role="dialog" aria-modal="true" aria-labelledby="auth-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>
        <div className="eyebrow">CardCraft / Your studio</div>
        <h2 id="auth-title">Make it yours<span className="brand-period">.</span></h2>
        <p className="sub">Keep your designs together, or create something new without an account.</p>

        <div className="auth-tabs" role="tablist" aria-label="Authentication">
          <button type="button" role="tab" aria-selected={tab === 'login'} onClick={() => setTab('login')}>Login</button>
          <button type="button" role="tab" aria-selected={tab === 'register'} onClick={() => setTab('register')}>Create Account</button>
        </div>

        {serverError && <div className="form-error" role="alert">{serverError}</div>}

        <form onSubmit={submit} noValidate>
          {tab === 'register' && field('name', 'Full name', { autoComplete: 'name', placeholder: 'Alex Mercer' })}
          {field('email', 'Email', { type: 'email', autoComplete: 'email', placeholder: 'you@example.com' })}
          {field('password', 'Password', {
            type: 'password',
            autoComplete: tab === 'register' ? 'new-password' : 'current-password',
            placeholder: '••••••••',
          })}
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Please wait…' : tab === 'register' ? 'Create account' : 'Log in'}
          </button>
        </form>

        <button
          type="button" className="btn btn-ghost"
          onClick={() => { onGuest(); onClose(); }}
        >
          <UserRound size={16} aria-hidden="true" /> Continue as Guest
        </button>
        <p className="guest-note">Guest cards are saved in this browser only — no account needed to demo.</p>
      </div>
    </div>
  );
}
