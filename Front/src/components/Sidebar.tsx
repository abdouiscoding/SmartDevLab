import { NavLink } from 'react-router-dom';
import {
  Activity,
  Boxes,
  CalendarClock,
  LayoutDashboard,
  LogOut,
  Server,
  Settings,
  Users,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../types';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

/** Each role only sees its own pages. The routes are protected again in App.tsx and on the server. */
const NAV: Record<Role, NavItem[]> = {
  STUDENT: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/equipment', label: 'Equipment', icon: Server },
    { to: '/reservations', label: 'Reservations', icon: CalendarClock },
  ],
  IT_AGENT: [{ to: '/monitoring', label: 'Monitoring', icon: Activity }],
  TECH_ADMIN: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/infrastructure', label: 'Infrastructure', icon: Server },
    { to: '/monitoring', label: 'Monitoring', icon: Activity },
    { to: '/admin/reservations', label: 'Reservations', icon: CalendarClock },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/catalog', label: 'Catalog', icon: Boxes },
  ],
};

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const linkClass = ({ isActive }: { isActive: boolean }) => `nav-link${isActive ? ' is-active' : ''}`;

export default function Sidebar({ open, onClose }: SidebarProps) {
  const { user, logout } = useAuth();
  const items = user ? NAV[user.role] : [];

  return (
    <aside className={`sidebar${open ? ' is-open' : ''}`}>
      <div className="sidebar-head">
        <Logo />
        <button type="button" className="btn btn-ghost btn-icon sidebar-close" onClick={onClose} aria-label="Close menu">
          <X size={18} />
        </button>
      </div>

      <nav className="nav" aria-label="Main">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={linkClass} onClick={onClose}>
            <Icon size={19} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-foot">
        <NavLink to="/settings" className={linkClass} onClick={onClose}>
          <Settings size={19} />
          Settings
        </NavLink>
        <button type="button" className="nav-link" onClick={logout}>
          <LogOut size={19} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
