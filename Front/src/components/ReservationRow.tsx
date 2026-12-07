import type { ReactNode } from 'react';
import type { Reservation } from '../types';
import { formatDay, formatHours, formatRange } from '../lib/format';
import StatusBadge from './StatusBadge';

interface ReservationRowProps {
  reservation: Reservation;
  /** Shorter row for the dashboard: no hours column and no actions */
  compact?: boolean;
  /** Buttons for the action column */
  children?: ReactNode;
}

export default function ReservationRow({ reservation: r, compact, children }: ReservationRowProps) {
  return (
    <li className={`res-row${compact ? ' res-row--compact' : ''}`}>
      <div className="res-date">
        <span className="res-day">{formatDay(r.startTime)}</span>
        <span className="res-time">{formatRange(r.startTime, r.endTime)}</span>
      </div>
      <div className="res-main">
        <p className="res-node">{r.equipmentName}</p>
        <p className="res-purpose">{r.purpose || r.imageName || 'No description'}</p>
      </div>
      <div className="res-meta">
        <span>{formatHours(r.hours)}</span>
        <span className="res-cost">{r.computing ? (r.imageName ?? 'Container') : `Locker ${r.lockerId}`}</span>
      </div>
      <div className="res-status">
        <StatusBadge status={r.status} />
      </div>
      <div className="res-action">{children}</div>
    </li>
  );
}
