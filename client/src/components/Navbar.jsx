import { Layers, Code2, LogOut, ArrowUpRight } from 'lucide-react';
const TABS = [
  { id: 'studio', label: 'Editor' },
  { id: 'my-cards', label: 'My Cards' },
  { id: 'templates', label: 'Landing' },
];

/**
 * On the landing page the app stays hidden: just the brand and one
 * "Enter the studio" door. Editor / My Cards / Dev Mode / Account
 * only appear once you're inside.
 */
export default function Navbar({ view, onNavigate, devMode, onToggleDevMode, user, onLoginClick, onLogout }) {
  const landing = view === 'templates';
  return (
    <header className={`navbar${landing ? ' navbar-landing' : ''}`}>
      <button type="button" className="brand" onClick={() => onNavigate('templates')} aria-label="CardCraft Studio home">
        <span className="brand-mark"><Layers size={23} strokeWidth={1.9} aria-hidden="true" /></span>
        <span>CardCraft<span className="brand-period">.</span><small>STUDIO</small></span>
      </button>
      {landing ? (
        <div className="nav-actions">
          {user && <span className="user-chip"><span className="dot" /> {user.name}{user.guest ? ' (Guest)' : ''}</span>}
          <button type="button" className="btn btn-primary enter-studio" onClick={() => onNavigate('studio')}>
            <span>Enter the studio</span><ArrowUpRight size={16} />
          </button>
        </div>
      ) : (
        <>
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
        </>
      )}
    </header>
  );
}
