import { useState } from 'react';
import StatusBadge from '../../components/StatusBadge';
import { ErrorNote, Loading } from '../../components/PageState';
import { api } from '../../api';
import { formatDay, formatHours, formatRange } from '../../lib/format';
import { useApi } from '../../lib/useApi';
import { usePageTitle } from '../../lib/usePageTitle';
import type { ReservationStatus } from '../../types';

const STATUSES: ReservationStatus[] = ['CONFIRMED', 'ACTIVE', 'OVERDUE', 'COMPLETED', 'INTERRUPTED', 'CANCELLED', 'EXPIRED'];

export default function AllReservations() {
  usePageTitle('All reservations');
  const [status, setStatus] = useState<ReservationStatus | ''>('');
  const { data, error, loading, reload } = useApi(() => api.admin.reservations(status || undefined), [status], { intervalMs: 20_000 });

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Reservations</h1>
          <p>Every booking made on the platform, newest first.</p>
        </div>
        <select className="select select--auto" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as ReservationStatus | '')}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0) + s.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </header>

      {error && <ErrorNote message={error} onRetry={reload} />}
      {loading && !data && <Loading />}

      {data && (
        <div className="card">
          {data.length === 0 ? (
            <div className="empty">
              <h3>No reservations</h3>
              <p>{status ? 'Nothing has this status.' : 'Students have not booked anything yet.'}</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Equipment</th>
                    <th>Slot</th>
                    <th>Hours</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((r) => (
                    <tr key={r.id}>
                      <td>{r.studentName}</td>
                      <td>
                        <div className="cell-main">{r.equipmentName}</div>
                        <div className="cell-sub">{r.purpose || r.imageName || (r.lockerId ? `Locker ${r.lockerId}` : '')}</div>
                      </td>
                      <td>
                        <div>{formatDay(r.startTime)}</div>
                        <div className="cell-sub">{formatRange(r.startTime, r.endTime)}</div>
                      </td>
                      <td>{formatHours(r.hours)}</td>
                      <td>
                        <StatusBadge status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </>
  );
}
