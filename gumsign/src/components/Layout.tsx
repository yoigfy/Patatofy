import {
  ArrowUpRight,
  BadgeCheck,
  CircleCheck,
  CircleUserRound,
  FileSignature,
  GlobeLock,
  KeyRound,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCertificates } from '../context/CertificatesContext';
import { useToast } from '../context/ToastContext';
import { SITE_URL } from '../lib/api';
import Logo from './Logo';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { status, error } = useCertificates();
  const { session, signOut } = useAuth();
  const { notify } = useToast();

  const primaryNav: NavItem[] = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/certificates', label: 'Vault', icon: ShieldCheck },
    { to: '/signin', label: session ? 'Account' : 'Sign in', icon: session ? CircleUserRound : LogIn },
  ];

  const toolNav: NavItem[] = [
    { to: '/signer', label: 'IPA signer', icon: FileSignature },
    { to: '/checker', label: 'Cert checker', icon: BadgeCheck },
    { to: '/cracker', label: 'P12 cracker', icon: KeyRound },
  ];

  const deviceNav: NavItem[] = [
    { to: '/profiles', label: 'RevokeDNS', icon: GlobeLock },
  ];

  const apiState = status === 'error' ? 'offline' : status === 'loading' ? 'loading' : error ? 'warn' : 'online';
  const apiLabel =
    apiState === 'offline'
      ? 'API unavailable'
      : apiState === 'loading'
        ? 'Connecting to API'
        : apiState === 'warn'
          ? 'Sync interrupted'
          : 'API connected';

  function handleSignOut() {
    signOut();
    notify('Signed out', 'default');
    onNavigate?.();
  }

  function renderNav(items: NavItem[]) {
    return (
      <nav className="nav-list" aria-label="Main navigation">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="sidebar-inner">
      <Link to="/" className="brand-link" onClick={onNavigate} aria-label="Gumsign home">
        <Logo />
      </Link>

      <div className="sidebar-section">
        <p className="sidebar-label">Workspace</p>
        {renderNav(primaryNav)}
      </div>

      <div className="sidebar-section">
        <p className="sidebar-label">Tools</p>
        {renderNav(toolNav)}
      </div>

      <div className="sidebar-section">
        <p className="sidebar-label">Device</p>
        {renderNav(deviceNav)}
      </div>

      <div className="sidebar-spacer" />

      {session && (
        <div className="sidebar-user">
          <span className="sidebar-user-icon" aria-hidden="true">
            <CircleCheck size={16} />
          </span>
          <span className="sidebar-user-copy">
            <strong title={session.title}>{session.title}</strong>
          </span>
          <button type="button" onClick={handleSignOut} aria-label="Sign out" title="Sign out">
            <LogOut size={15} />
          </button>
        </div>
      )}

      <div className="api-card">
        <span className={`api-dot api-${apiState}`} aria-hidden="true" />
        <strong>{apiLabel}</strong>
      </div>
    </div>
  );
}

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [menuOpen]);

  const year = new Date().getFullYear();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <SidebarContent />
      </aside>

      <header className="mobile-bar">
        <Link to="/" aria-label="Gumsign home" className="brand-link">
          <Logo />
        </Link>
        <button
          type="button"
          className="mobile-menu-button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
        >
          <Menu size={21} />
        </button>
      </header>

      {menuOpen && (
        <div className="mobile-menu-layer">
          <button
            type="button"
            className="mobile-backdrop"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="mobile-drawer" aria-label="Navigation">
            <button
              type="button"
              className="mobile-close"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={19} />
            </button>
            <SidebarContent onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="main-column">
        <main className="main-inner">
          <Outlet />
        </main>
        <footer className="site-footer">
          <span>© {year} Gumsign</span>
          <span className="footer-sep" aria-hidden="true">
            ·
          </span>
          <span>
            <a href={SITE_URL} target="_blank" rel="noreferrer">
              sideloading.net <ArrowUpRight size={12} />
            </a>{' '}
            API · Not affiliated with Apple.
          </span>
        </footer>
      </div>
    </div>
  );
}
