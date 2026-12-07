import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Clock, LogOut, Menu, Settings } from 'lucide-react';
import NotificationBell from './NotificationBell';
import ThemeToggle from './ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABEL } from '../config';
import { formatQuota, initials } from '../lib/format';

function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!user) return null;

  return (
    <div className="user-menu" ref={rootRef}>
      <button
        type="button"
        className="user-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="avatar">{initials(user.name)}</span>
        <span className="user-name">{user.name}</span>
        <ChevronDown size={16} />
      </button>

      {open && (
        <div className="menu" role="menu">
          <div className="menu-head">
            <strong>{user.name}</strong>
            <span>{user.email}</span>
            <span>{ROLE_LABEL[user.role]}</span>
          </div>
          <Link to="/settings" role="menuitem" className="menu-item" onClick={() => setOpen(false)}>
            <Settings size={16} /> Settings
          </Link>
          <button type="button" role="menuitem" className="menu-item" onClick={logout}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export default function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user } = useAuth();

  return (
    <header className="topbar">
      <button type="button" className="btn btn-ghost btn-icon topbar-menu" onClick={onMenu} aria-label="Open menu">
        <Menu size={20} />
      </button>

      <div className="topbar-spacer" />

      {user?.role === 'STUDENT' && (
        <div className="credit-chip" title="Quota hours you can still book">
          <Clock size={16} />
          <strong>{formatQuota(user.availableHours)}</strong> available
        </div>
      )}
      <NotificationBell />
      <ThemeToggle />
      <UserMenu />
    </header>
  );
}
