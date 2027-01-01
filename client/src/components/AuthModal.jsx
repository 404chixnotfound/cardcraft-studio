import { useEffect, useRef, useState } from 'react';
import { ArrowRight, MailCheck, UserRound, X } from 'lucide-react';
import { GoogleButton, PasswordInput } from './AccountControls.jsx';
import { api } from '../lib/api.js';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function AuthModal({ initialTab, saving, onClose, onAuthenticated, onGuest }) {
  const dialog = useRef(null);
  const [tab, setTab] = useState(initialTab);
  const register = tab === 'register';
  const [verify, setVerify] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [code, setCode] = useState('');
  const [serverError, setServerError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  useEffect(() => {
    if (!verify || resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(timer);
  }, [verify, resendIn]);

  const selectTab = next => {
    setTab(next);
    setServerError('');
    setNotice('');
    setVerify(false);
  };

  const goToOtp = email => {
    setForm(f => ({ ...f, email, password: '' }));
    setCode('');
    setVerify(true);
    setResendIn(45);
  };

  async function authenticate(method, request) {
    if (busy) return;
    setBusy(method);
    setServerError('');
    setNotice('');
    try {
      const result = await request();
      if (!dialog.current?.open) return;
      if (method === 'resend') {
        setCode('');
        setResendIn(45);
        setNotice('A new code is on its way.');
      } else if (result.needsVerification) {
        goToOtp(result.email);
      } else {
        onAuthenticated(result.user, result.token);
        onClose();
      }
    } catch (err) {
      if (err.needsVerification) goToOtp(err.email || form.email.trim());
      else setServerError(err.message);
    } finally {
      setBusy('');
    }
  }

  function submit(event) {
    event.preventDefault();
    const email = form.email.trim();
    const password = form.password;
    if (verify) return authenticate('verify', () => api.verifyOtp({ email, code }));
    if (register && form.name.trim().length < 2) return setServerError('Enter your full name.');
    authenticate(tab, () => register
      ? api.register({ name: form.name.trim(), email, password })
      : api.login({ email, password }));
  }

  const field = (key, label, props) => {
    const Input = key === 'password' ? PasswordInput : 'input';
    return <div className="field">
      <label htmlFor={'auth-' + key}>{label}</label>
      <Input id={'auth-' + key} value={form[key]} required disabled={!!busy}
        onChange={e => setForm({ ...form, [key]: e.target.value })} {...props} />
    </div>;
  };

  return (
    <dialog ref={dialog} className="modal auth-modal" aria-labelledby="auth-title" onCancel={onClose}
      onClick={event => { if (event.target === dialog.current) onClose(); }}>
      <div className="modal-body">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close"><X size={20} /></button>
        <div className="brand"><img src="/cardcraft.svg" width="30" height="27" alt="" />CardCraft</div>
        <h2 id="auth-title">{verify ? 'Check your email' : saving ? 'Save your design' :
          register ? 'Create an account' : 'Welcome back'}</h2>
        <p className="sub">{verify
          ? <>Enter the 6-digit code sent to <strong>{form.email}</strong>. It expires in 10 minutes.</>
          : 'Access your saved cards on any device.'}</p>
        {!verify && <>
          <div className="auth-tabs" role="tablist" aria-label="Authentication">
            <button type="button" role="tab" disabled={!!busy} aria-selected={!register} onClick={() => selectTab('login')}>Log in</button>
            <button type="button" role="tab" disabled={!!busy} aria-selected={register} onClick={() => selectTab('register')}>Create account</button>
          </div>
          {GOOGLE_CLIENT_ID && <GoogleButton clientId={GOOGLE_CLIENT_ID} busy={busy}
            onCredential={credential => authenticate('google', () => api.google(credential))} />}
        </>}
        <form onSubmit={submit}>
          {verify ? (
            <div className="field code-field">
              <label htmlFor="auth-code">Verification code</label>
              <div className="code-boxes">
                <input id="auth-code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}"
                  disabled={!!busy} value={code} autoFocus
                  onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
                {Array.from({length: 6}, (_, i) => <span aria-hidden="true" key={i}
                  className={i === Math.min(5, code.length) ? 'next' : ''}>{code[i]}</span>)}
              </div>
            </div>
          ) : <>
            {register && field('name', 'Full name', { autoComplete: 'name', placeholder: 'Alex Mercer', maxLength: 80 })}
            {field('email', 'Email', { type: 'email', autoComplete: 'email', placeholder: 'you@example.com' })}
            {field('password', 'Password', { autoComplete: register ? 'new-password' : 'current-password',
              minLength: 6, placeholder: register ? 'At least 6 characters' : 'Enter your password' })}
          </>}
          {serverError && <div className="form-error" role="alert">{serverError}</div>}
          {notice && <div className="form-notice" role="status">{notice}</div>}
          <button type="submit" className="btn btn-primary" disabled={!!busy || (verify && code.length !== 6)}>
            {busy ? 'Please wait…' : verify ? 'Verify and continue' : register ? 'Create account' : 'Log in'}
            {verify ? <MailCheck size={17} /> : <ArrowRight size={17} />}
          </button>
        </form>
        {verify ? <div className="code-actions">
          <button type="button" disabled={!!busy || resendIn > 0}
            onClick={() => authenticate('resend', () => api.resendOtp({ email: form.email }))}>
            {resendIn > 0 ? 'Resend code in ' + resendIn + 's' : 'Resend code'}
          </button>
          <button type="button" disabled={!!busy} onClick={() => selectTab(tab)}>Use a different email</button>
        </div> : <>
          {register && <p className="guest-note">We’ll send a verification code to your email.</p>}
          <div className="guest-action">
            <button type="button" disabled={!!busy} onClick={() => { onGuest(); onClose(); }}>
              <UserRound size={16} /> Continue as guest
            </button>
            <p className="guest-note">Guest cards stay in this browser.</p>
          </div>
        </>}
      </div>
    </dialog>
  );
}
