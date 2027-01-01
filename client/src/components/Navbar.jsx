import { Avatar } from './AccountControls.jsx';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, LogOut, Menu, X } from 'lucide-react';

export function Brand({ signedIn = false }) {
  return (
    <a className="brand" href={signedIn ? "#dashboard" : "#home"} aria-label="CardCraft home">
      <img src="/cardcraft.svg" width="38" height="34" alt="" />CardCraft
    </a>
  );
}

export default function Navbar({ view, user, onLoginClick, onLogout }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const home = view === 'home';
  const studio = view === 'studio';
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const escape = e => {
      if (e.key === 'Escape') {
        close();
        toggle.current.focus();
      }
    };
    window.addEventListener('keydown', escape);
    window.addEventListener('click', close);
    return () => {
      window.removeEventListener('keydown', escape);
      window.removeEventListener('click', close);
    };
  }, [open]);

  const account = user ? (
    <>
      <a href="#profile" className="user-chip" aria-label="Your profile">
        <Avatar user={user} />
        <span className="user-name">{user.name}</span>
      </a>
      <button type="button" className="sign-out" aria-label="Log out" title="Log out" onClick={onLogout}><LogOut size={17} /></button>
    </>
  ) : <button type="button" className="login-link" onClick={onLoginClick}>Log in</button>;
  return (
    <header className={'navbar' + (home ? '' : ' workspace-nav')}>
      <div className="container nav-inner">
        <Brand signedIn={!!user} />
        <nav className={'nav-links' + (open ? ' open' : '')} id="main-links" aria-label="Main navigation">
          {user && <a href="#dashboard" aria-current={view === 'dashboard' ? 'page' : undefined}>Dashboard</a>}
          <a href="#templates" aria-current={view === 'templates' ? 'page' : undefined}>Templates</a>
          {home && <a href="#how-it-works">How it works</a>}
          <a href="#my-cards" aria-current={view === 'my-cards' ? 'page' : undefined}>My cards</a>
          <div className="mobile-account">{account}</div>
        </nav>
        <div className="nav-actions">
          <div className="desktop-account">{account}</div>
          {!studio && <a href="#studio" className={view === 'dashboard' ? 'btn' : 'btn btn-primary'}>Open studio <ArrowUpRight size={16} /></a>}
          <button ref={toggle} className="menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'}
            aria-controls="main-links" aria-expanded={open}
            onClick={e => { e.stopPropagation(); setOpen(!open); }} type="button">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}

export function Footer({ signedIn = false }) {
  return <footer className="site-footer">
    <div className="container">
      <Brand signedIn={signedIn} />
      <small>CS Group 2 · Question 8 · Module 4.3</small>
      <a href="#templates">Templates</a>
      <a href="#studio">Open studio ↗</a>
    </div>
  </footer>;
}
