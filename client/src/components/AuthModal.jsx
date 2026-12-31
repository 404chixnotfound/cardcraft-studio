import { useEffect, useRef, useState } from 'react';
import { X, UserRound } from 'lucide-react';
import { api } from '../lib/api.js';

/**
 * Login / Create Account / Continue as guest.
 * Guest Mode lets evaluators test the studio + Dev Mode instantly;
 * guest cards save to localStorage instead of MongoDB.
 */
export default function AuthModal({ saving, onClose, onAuthenticated, onGuest }) {
  const dialog = useRef(null);
  const [tab, setTab] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  const selectTab = next => {
    setTab(next);
    setErrors({});
    setServerError('');
  };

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
    <dialog ref={dialog} className="modal" aria-labelledby="auth-title" onCancel={onClose}
      onClick={event => { if (event.target === dialog.current) onClose(); }}>
      <div className="modal-body">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>
        <div className="eyebrow">CardCraft</div>
        <h2 id="auth-title">{saving ? 'Save your design' : 'Your account'}</h2>
        <p className="sub">Log in to access your cards on any device.</p>

        <div className="auth-tabs" role="tablist" aria-label="Authentication">
          <button type="button" role="tab" aria-selected={tab === 'login'} onClick={() => selectTab('login')}>Log in</button>
          <button type="button" role="tab" aria-selected={tab === 'register'} onClick={() => selectTab('register')}>Create account</button>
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
          <UserRound size={16} aria-hidden="true" /> Continue as guest
        </button>
        <p className="guest-note">Guest cards stay in this browser.</p>
      </div>
    </dialog>
  );
}
