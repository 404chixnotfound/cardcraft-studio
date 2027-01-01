import { useEffect, useRef, useState } from 'react';
import { X, UserRound, MailCheck } from 'lucide-react';
import { api } from '../lib/api.js';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

/**
 * Sign in three ways:
 *   1. Google directly (ID token verified on the server)
 *   2. Email + password, with a one-time code emailed to prove the
 *      address is really yours before the account can log in
 *   3. Guest (cards stay in this browser)
 */
export default function AuthModal({ saving, onClose, onAuthenticated, onGuest }) {
  const dialog = useRef(null);
  const googleBtn = useRef(null);
  const [tab, setTab] = useState('login');
  const [step, setStep] = useState('form'); // form | otp
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const t = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  // Google Identity Services button (only when a client ID is set).
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || step !== 'form') return undefined;
    let cancelled = false;
    const render = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtn.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async ({ credential }) => {
          setBusy(true);
          setServerError('');
          try {
            const { user, token } = await api.google(credential);
            onAuthenticated(user, token);
            onClose();
          } catch (err) {
            setServerError(err.message);
          } finally {
            setBusy(false);
          }
        },
      });
      googleBtn.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtn.current, {
        theme: 'outline',
        size: 'large',
        width: 320,
        text: tab === 'register' ? 'signup_with' : 'signin_with',
      });
    };
    if (window.google?.accounts?.id) {
      render();
    } else {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = render;
      document.head.appendChild(script);
    }
    return () => { cancelled = true; };
  }, [tab, step, onAuthenticated, onClose]);

  const selectTab = next => {
    setTab(next);
    setErrors({});
    setServerError('');
    setNotice('');
  };

  const validate = () => {
    const next = {};
    if (tab === 'register' && form.name.trim().length < 2) next.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (form.password.length < 6) next.password = 'Password must be at least 6 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goToOtp = (email) => {
    setForm(f => ({ ...f, email }));
    setCode('');
    setStep('otp');
    setResendIn(45);
    setNotice(`We emailed a 6-digit code to ${email}.`);
  };

  const submit = async (e) => {
    e.preventDefault();
    setServerError('');
    setNotice('');
    if (!validate()) return;
    setBusy(true);
    try {
      if (tab === 'register') {
        const result = await api.register({
          name: form.name.trim(), email: form.email.trim(), password: form.password,
        });
        if (result.needsVerification) goToOtp(result.email);
      } else {
        const { user, token } = await api.login({
          email: form.email.trim(), password: form.password,
        });
        onAuthenticated(user, token);
        onClose();
      }
    } catch (err) {
      if (err.needsVerification) goToOtp(err.email || form.email.trim());
      else setServerError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submitOtp = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!/^\d{6}$/.test(code.trim())) {
      setServerError('Enter the 6-digit code from your email.');
      return;
    }
    setBusy(true);
    try {
      const { user, token } = await api.verifyOtp({ email: form.email.trim(), code: code.trim() });
      onAuthenticated(user, token);
      onClose();
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setServerError('');
    try {
      await api.resendOtp({ email: form.email.trim() });
      setResendIn(45);
      setNotice(`New code sent to ${form.email.trim()}.`);
    } catch (err) {
      setServerError(err.message);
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
        <h2 id="auth-title">
          {step === 'otp' ? 'Check your email' : saving ? 'Save your design' : 'Your account'}
        </h2>
        <p className="sub">
          {step === 'otp'
            ? 'Enter the code we sent you to prove this email is yours.'
            : 'Log in to access your cards on any device.'}
        </p>

        {serverError && <div className="form-error" role="alert">{serverError}</div>}
        {notice && <div className="form-notice" role="status">{notice}</div>}

        {step === 'otp' ? (
          <form onSubmit={submitOtp} noValidate>
            <div className="field">
              <label htmlFor="auth-code">Verification code</label>
              <input
                id="auth-code"
                className="otp-input"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                autoFocus
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <MailCheck size={16} aria-hidden="true" />
              {busy ? 'Verifying…' : 'Verify and continue'}
            </button>
            <button
              type="button" className="btn btn-ghost" disabled={resendIn > 0}
              onClick={resend}
            >
              {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
            </button>
            <button
              type="button" className="btn btn-ghost"
              onClick={() => { setStep('form'); setServerError(''); setNotice(''); }}
            >
              Use a different email
            </button>
          </form>
        ) : (
          <>
            {GOOGLE_CLIENT_ID && (
              <>
                <div className="google-btn" ref={googleBtn} aria-label="Continue with Google" />
                <div className="auth-divider" aria-hidden="true"><span>or with email</span></div>
              </>
            )}

            <div className="auth-tabs" role="tablist" aria-label="Authentication">
              <button type="button" role="tab" aria-selected={tab === 'login'} onClick={() => selectTab('login')}>Log in</button>
              <button type="button" role="tab" aria-selected={tab === 'register'} onClick={() => selectTab('register')}>Create account</button>
            </div>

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
              {tab === 'register' && (
                <p className="guest-note">We'll email you a code to verify your address.</p>
              )}
            </form>

            <button
              type="button" className="btn btn-ghost"
              onClick={() => { onGuest(); onClose(); }}
            >
              <UserRound size={16} aria-hidden="true" /> Continue as guest
            </button>
            <p className="guest-note">Guest cards stay in this browser.</p>
          </>
        )}
      </div>
    </dialog>
  );
}
