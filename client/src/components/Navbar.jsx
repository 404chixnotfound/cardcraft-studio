import { Layers, Code2, LogIn, LogOut, ArrowUpRight } from 'lucide-react';
const TABS = [
  { id: 'templates', label: 'Templates' },
  { id: 'studio', label: 'Editor' },
  { id: 'my-cards', label: 'My Cards' },
];
export default function Navbar({ view, onNavigate, devMode, onToggleDevMode, user, onLoginClick, onLogout }) {
  return (
    <header className="navbar">
      <button type="button" className="brand" onClick={() => onNavigate('templates')} aria-label="CardCraft Studio home">
        <span className="brand-mark"><Layers size={23} strokeWidth={1.9} aria-hidden="true" /></span>
        <span>CardCraft<span className="brand-period">.</span><small>STUDIO</small></span>
      </button>
      <nav className="nav-tabs" aria-label="Main">
        {TABS.map((tab) => (
          <button key={tab.id} type="button" className="nav-tab" aria-current={view === tab.id ? 'page' : undefined} onClick={() => onNavigate(tab.id)}>{tab.label}</button>
        ))}
      </nav>
      <div className="nav-actions">
        <button type="button" className="dev-toggle" aria-pressed={devMode} title="Toggle the CSS Box Model X-Ray (Ctrl/Cmd + Shift + B)" onClick={onToggleDevMode}><Code2 size={17} aria-hidden="true" /><span>Dev Mode</span></button>
        {user ? <><span className="user-chip"><span className="dot" /> {user.name}{user.guest ? ' (Guest)' : ''}</span><button type="button" className="btn btn-ghost logout-btn" aria-label="Log out" onClick={onLogout}><LogOut size={17} /><span>Log out</span></button></>
          : <button type="button" className="btn btn-primary account-btn" onClick={onLoginClick}><span>Account</span><ArrowUpRight size={16} /></button>}
      </div>
    </header>
  );
}
