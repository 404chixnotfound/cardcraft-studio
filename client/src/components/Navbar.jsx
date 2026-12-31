import { Layers, Code2, LogIn, LogOut } from 'lucide-react';

const TABS = [
  { id: 'templates', label: 'Templates' },
  { id: 'studio', label: 'Editor' },
  { id: 'my-cards', label: 'My Cards' },
];

export default function Navbar({ view, onNavigate, devMode, onToggleDevMode, user, onLoginClick, onLogout }) {
  return (
    <header className="navbar">
      <div className="brand">
        <span className="brand-mark"><Layers size={20} aria-hidden="true" /></span>
        <span>
          CardCraft Studio
          <small>Group 2 · Question 8</small>
        </span>
      </div>

      <nav className="nav-tabs" aria-label="Main">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className="nav-tab"
            aria-current={view === tab.id ? 'page' : undefined}
            onClick={() => onNavigate(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="navbar-spacer" />

      {/* The Easter egg trigger — subtle on purpose. Shortcut: Ctrl/Cmd + Shift + B */}
      <button
        type="button"
        className="dev-toggle"
        aria-pressed={devMode}
        title="Toggle the CSS Box Model X-Ray (Ctrl/Cmd + Shift + B)"
        onClick={onToggleDevMode}
      >
        <Code2 size={15} aria-hidden="true" /> {'</>'} Dev Mode
      </button>

      {user ? (
        <>
          <span className="user-chip"><span className="dot" /> {user.name}{user.guest ? ' (Guest)' : ''}</span>
          <button type="button" className="btn btn-ghost" onClick={onLogout}>
            <LogOut size={16} aria-hidden="true" /> Log out
          </button>
        </>
      ) : (
        <button type="button" className="btn btn-primary" onClick={onLoginClick}>
          <LogIn size={16} aria-hidden="true" /> Login / Account
        </button>
      )}
    </header>
  );
}
