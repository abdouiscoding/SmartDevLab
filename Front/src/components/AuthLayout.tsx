import type { ReactNode } from 'react';
import { CalendarClock, Coins, Server } from 'lucide-react';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

const POINTS = [
  { icon: Server, title: 'Pick the power you need', text: 'From light workstations to multi-GPU nodes.' },
  { icon: Coins, title: 'Book with quota hours', text: 'Hours are frozen when you book and given back if you cancel.' },
  { icon: CalendarClock, title: 'Book ahead', text: 'Plans changed? Cancel and get your hours back.' },
];

/** Shared by the sign in and sign up pages. */
export default function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="auth">
      <div className="auth-main">
        <div className="auth-top">
          <Logo />
          <ThemeToggle />
        </div>

        <div className="auth-card">
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
          <p className="auth-footer">{footer}</p>
        </div>
      </div>

      <aside className="auth-aside">
        <h2>Research compute, booked by the hour.</h2>
        <ul className="points">
          {POINTS.map(({ icon: Icon, title: pointTitle, text }) => (
            <li key={pointTitle}>
              <span className="point-icon" aria-hidden="true">
                <Icon size={20} />
              </span>
              <div>
                <strong>{pointTitle}</strong>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
