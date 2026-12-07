import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { api } from '../api';
import { useApi } from '../lib/useApi';
import { formatDateTime } from '../lib/format';

/** Notifications come from the backend (reservation and session events) and are polled every 20 seconds. */
export default function NotificationBell() {
  const { data, reload } = useApi(api.notifications.list, [], { intervalMs: 20_000 });
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const items = data ?? [];
  const unread = items.filter((n) => !n.read).length;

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

  async function markAll() {
    await api.notifications.readAll().catch(() => undefined);
    reload();
  }

  async function markOne(id: number, alreadyRead: boolean) {
    if (alreadyRead) return;
    await api.notifications.read(id).catch(() => undefined);
    reload();
  }

  return (
    <div className="user-menu" ref={rootRef}>
      <button
        type="button"
        className="btn btn-ghost btn-icon bell"
        onClick={() => setOpen((o) => !o)}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
      >
        <Bell size={18} />
        {unread > 0 && <span className="bell-count">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="menu menu--wide" role="dialog" aria-label="Notifications">
          <div className="menu-head menu-head--row">
            <strong>Notifications</strong>
            <button type="button" className="link-btn" disabled={unread === 0} onClick={() => void markAll()}>
              Mark all read
            </button>
          </div>
          {items.length === 0 ? (
            <p className="menu-empty">Nothing yet.</p>
          ) : (
            <ul className="notif-list">
              {items.map((n) => (
                <li key={n.id} className={`notif${n.read ? '' : ' is-unread'}`}>
                  <button type="button" onClick={() => void markOne(n.id, n.read)}>
                    <span className={`notif-dot notif-dot--${n.level.toLowerCase()}`} aria-hidden="true" />
                    <span>
                      <strong>{n.title}</strong>
                      <span className="notif-msg">{n.message}</span>
                      <span className="notif-time">{formatDateTime(n.createdAt)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
