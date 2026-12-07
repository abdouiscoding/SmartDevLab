import { useState } from 'react';
import { Link } from 'react-router-dom';
import LockerModal from '../components/LockerModal';
import Modal from '../components/Modal';
import ReservationRow from '../components/ReservationRow';
import SessionModal from '../components/SessionModal';
import { ErrorNote, Loading } from '../components/PageState';
import { api } from '../api';
import { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDay, formatQuota, formatTime } from '../lib/format';
import { useApi } from '../lib/useApi';
import { usePageTitle } from '../lib/usePageTitle';
import type { Reservation, ReservationStatus } from '../types';

type Tab = 'current' | 'past' | 'closed';

const TABS: { value: Tab; label: string; statuses: ReservationStatus[] }[] = [
  { value: 'current', label: 'Active and upcoming', statuses: ['CONFIRMED', 'ACTIVE', 'OVERDUE'] },
  { value: 'past', label: 'Past', statuses: ['COMPLETED', 'INTERRUPTED'] },
  { value: 'closed', label: 'Cancelled and expired', statuses: ['CANCELLED', 'EXPIRED'] },
];

const EMPTY: Record<Tab, { title: string; text: string }> = {
  current: { title: 'No active or upcoming reservations', text: 'Pick a resource and a time slot to get started.' },
  past: { title: 'No past reservations yet', text: 'Finished sessions and loans will show up here.' },
  closed: { title: 'Nothing cancelled or expired', text: 'Cancelled and unused reservations are listed here.' },
};

export default function Reservations() {
  usePageTitle('Reservations');
  const { refreshUser } = useAuth();
  const reservations = useApi(api.reservations.mine, [], { intervalMs: 20_000 });
  const sessions = useApi(api.sessions.mine, [], { intervalMs: 20_000 });

  const [tab, setTab] = useState<Tab>('current');
  const [toCancel, setToCancel] = useState<Reservation | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [locker, setLocker] = useState<Reservation | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);

  const all = reservations.data ?? [];
  const sessionByReservation = new Map((sessions.data ?? []).map((s) => [s.reservationId, s]));
  const openSession = sessionId === null ? undefined : (sessions.data ?? []).find((s) => s.id === sessionId);

  const byStart = (direction: 1 | -1) => (a: Reservation, b: Reservation) =>
    direction * (Date.parse(a.startTime) - Date.parse(b.startTime));
  const groups = Object.fromEntries(
    TABS.map((t) => [t.value, all.filter((r) => t.statuses.includes(r.status)).sort(byStart(t.value === 'current' ? 1 : -1))]),
  ) as Record<Tab, Reservation[]>;
  const visible = groups[tab];

  function refresh() {
    reservations.reload();
    sessions.reload();
  }

  async function confirmCancel() {
    if (!toCancel) return;
    setCancelError(null);
    try {
      await api.reservations.cancel(toCancel.id);
      setToCancel(null);
      refresh();
      await refreshUser();
    } catch (err) {
      setCancelError(errorMessage(err));
    }
  }

  function actions(r: Reservation) {
    const session = sessionByReservation.get(r.id);
    return (
      <>
        {!r.computing && (r.status === 'CONFIRMED' || r.status === 'ACTIVE' || r.status === 'OVERDUE') && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setLocker(r)}>
            {r.status === 'CONFIRMED' ? 'Open locker' : 'Return'}
          </button>
        )}
        {r.computing && session && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSessionId(session.id)}>
            Session
          </button>
        )}
        {r.status === 'CONFIRMED' && (
          <button
            type="button"
            className="btn btn-danger-ghost btn-sm"
            onClick={() => {
              setCancelError(null);
              setToCancel(r);
            }}
          >
            Cancel
          </button>
        )}
      </>
    );
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Reservations</h1>
          <p>Track your sessions and loans. Cancel an upcoming one to get its hours back.</p>
        </div>
        <Link to="/equipment" className="btn btn-primary">
          New reservation
        </Link>
      </header>

      {reservations.error && <ErrorNote message={reservations.error} onRetry={refresh} />}

      <div className="card">
        <div className="tabs" role="tablist" aria-label="Reservation status">
          {TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={tab === item.value}
              className={`tab${tab === item.value ? ' is-active' : ''}`}
              onClick={() => setTab(item.value)}
            >
              {item.label}
              <span className="tab-count">{groups[item.value].length}</span>
            </button>
          ))}
        </div>

        {reservations.loading && !reservations.data ? (
          <Loading />
        ) : visible.length > 0 ? (
          <ul className="list" role="tabpanel">
            {visible.map((r) => (
              <ReservationRow key={r.id} reservation={r}>
                {actions(r)}
              </ReservationRow>
            ))}
          </ul>
        ) : (
          <div className="empty" role="tabpanel">
            <h3>{EMPTY[tab].title}</h3>
            <p>{EMPTY[tab].text}</p>
            {tab === 'current' && (
              <Link to="/equipment" className="btn btn-secondary btn-sm">
                Browse equipment
              </Link>
            )}
          </div>
        )}
      </div>

      {toCancel && (
        <Modal title="Cancel this reservation?" onClose={() => setToCancel(null)}>
          <div className="modal-body">
            <p className="modal-text">
              {`${toCancel.equipmentName} on ${formatDay(toCancel.startTime)} at ${formatTime(toCancel.startTime)}. `}
              {`${formatQuota(toCancel.hours)} go back to your quota.`}
            </p>
            {cancelError && (
              <p className="form-error" role="alert">
                {cancelError}
              </p>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setToCancel(null)}>
              Keep reservation
            </button>
            <button type="button" className="btn btn-danger" onClick={() => void confirmCancel()}>
              Cancel reservation
            </button>
          </div>
        </Modal>
      )}

      {locker && <LockerModal reservation={locker} onClose={() => setLocker(null)} onChanged={refresh} />}
      {openSession && <SessionModal session={openSession} onClose={() => setSessionId(null)} onChanged={refresh} />}
    </>
  );
}
