import { useState } from 'react';
import { Link } from 'react-router-dom';
import ReservationRow from '../components/ReservationRow';
import ReserveModal from '../components/ReserveModal';
import { ErrorNote } from '../components/PageState';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { TIER_LABEL, TYPE_LABEL } from '../config';
import { formatQuota, greeting } from '../lib/format';
import { useApi } from '../lib/useApi';
import { usePageTitle } from '../lib/usePageTitle';
import type { Equipment } from '../types';

export default function Dashboard() {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  const reservations = useApi(api.reservations.mine, [], { intervalMs: 30_000 });
  const equipment = useApi(api.equipment.list, [], { intervalMs: 30_000 });
  const [selected, setSelected] = useState<Equipment | null>(null);

  const myReservations = reservations.data ?? [];
  const nodes = equipment.data ?? [];

  const running = myReservations.filter((r) => r.status === 'ACTIVE').length;
  const upcoming = myReservations.filter((r) => r.status === 'CONFIRMED').length;
  const nextUp = myReservations
    .filter((r) => r.status === 'CONFIRMED' || r.status === 'ACTIVE' || r.status === 'OVERDUE')
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
    .slice(0, 4);

  const fleet = [
    { key: 'AVAILABLE', label: 'Available', count: nodes.filter((n) => n.status === 'AVAILABLE').length },
    { key: 'IN_USE', label: 'In use', count: nodes.filter((n) => n.status === 'IN_USE').length },
    { key: 'MAINTENANCE', label: 'Maintenance', count: nodes.filter((n) => n.status === 'MAINTENANCE').length },
  ];
  const availableNow = nodes
    .filter((n) => n.status === 'AVAILABLE')
    .sort((a, b) => b.tier - a.tier)
    .slice(0, 4);

  const total = user?.hourQuota ?? 0;
  const available = user?.availableHours ?? 0;
  const percent = total > 0 ? Math.max(0, Math.min(100, Math.round((available / total) * 100))) : 0;
  const firstName = user?.name.split(' ')[0] ?? '';

  return (
    <>
      <header className="page-head">
        <div>
          <h1>
            {greeting()}, {firstName}
          </h1>
          <p>Here is where your reservations and quota hours stand today.</p>
        </div>
        <Link to="/equipment" className="btn btn-primary">
          Reserve equipment
        </Link>
      </header>

      {user?.blocked && (
        <p className="alert alert--block" role="alert">
          Your account is blocked from new reservations because equipment was not returned on time. Return it to a
          locker to unblock your account.
        </p>
      )}
      {(reservations.error || equipment.error) && (
        <ErrorNote
          message={reservations.error ?? equipment.error ?? ''}
          onRetry={() => {
            reservations.reload();
            equipment.reload();
          }}
        />
      )}

      <div className="dash-grid">
        <section className="credits-panel" aria-label="Quota hours">
          <div className="credits-top">
            <div>
              <p className="credits-label">Hours available</p>
              <p className="credits-value">{Math.round(available * 10) / 10}</p>
            </div>
            <p className="credits-note">
              of {formatQuota(total)} in your quota
            </p>
          </div>
          <div
            className="meter-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label="Quota hours available"
          >
            <div className="meter-fill" style={{ width: `${percent}%` }} />
          </div>

          <div className="stat-strip">
            <div className="stat">
              <strong>{running}</strong>
              <span>Active now</span>
            </div>
            <div className="stat">
              <strong>{upcoming}</strong>
              <span>Upcoming</span>
            </div>
            <div className="stat">
              <strong>{formatQuota(user?.frozenHours ?? 0)}</strong>
              <span>Frozen by bookings</span>
            </div>
          </div>
        </section>

        <section className="card" aria-label="Equipment right now">
          <div className="card-head">
            <h2 className="card-title">Equipment right now</h2>
          </div>
          <div className="card-body">
            <div className="fleet-bar" aria-hidden="true">
              {fleet.map(
                (item) =>
                  item.count > 0 && (
                    <span key={item.key} className={`fleet-seg fleet-seg--${item.key}`} style={{ flexGrow: item.count }} />
                  ),
              )}
            </div>
            <ul className="legend">
              {fleet.map((item) => (
                <li key={item.key}>
                  <span className={`legend-dot fleet-seg--${item.key}`} aria-hidden="true" />
                  <span>{item.label}</span>
                  <strong>{item.count}</strong>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="card" aria-label="Your next reservations">
          <div className="card-head">
            <h2 className="card-title">Your next reservations</h2>
            <Link to="/reservations" className="card-link">
              See all
            </Link>
          </div>
          {nextUp.length > 0 ? (
            <ul className="list">
              {nextUp.map((r) => (
                <ReservationRow key={r.id} reservation={r} compact />
              ))}
            </ul>
          ) : (
            <div className="empty">
              <h3>Nothing booked yet</h3>
              <p>Pick a resource and a time slot to get started.</p>
              <Link to="/equipment" className="btn btn-secondary btn-sm">
                Browse equipment
              </Link>
            </div>
          )}
        </section>

        <section className="card" aria-label="Available now">
          <div className="card-head">
            <h2 className="card-title">Available now</h2>
            <Link to="/equipment" className="card-link">
              Browse all
            </Link>
          </div>
          <ul className="list">
            {availableNow.map((node) => (
              <li key={node.id} className="mini-row">
                <div>
                  <p className="mini-name">{node.name}</p>
                  <p className="mini-sub">
                    {TYPE_LABEL[node.type]}, {TIER_LABEL[node.tier].toLowerCase()} power
                  </p>
                </div>
                <div className="mini-end">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelected(node)}>
                    Reserve
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {selected && (
        <ReserveModal
          node={selected}
          onClose={() => setSelected(null)}
          onDone={() => {
            reservations.reload();
            equipment.reload();
          }}
        />
      )}
    </>
  );
}
