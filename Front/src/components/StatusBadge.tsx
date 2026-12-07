import type { EquipmentStatus, ReservationStatus, SessionStatus } from '../types';

type Tone = 'success' | 'warning' | 'neutral' | 'info' | 'danger';
type Status = EquipmentStatus | ReservationStatus | SessionStatus;

const BADGES: Record<Status, { label: string; tone: Tone }> = {
  // equipment
  AVAILABLE: { label: 'Available', tone: 'success' },
  IN_USE: { label: 'In use', tone: 'warning' },
  MAINTENANCE: { label: 'Maintenance', tone: 'neutral' },
  // reservations
  CONFIRMED: { label: 'Upcoming', tone: 'info' },
  ACTIVE: { label: 'Active', tone: 'success' },
  COMPLETED: { label: 'Completed', tone: 'neutral' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  INTERRUPTED: { label: 'Interrupted', tone: 'danger' },
  OVERDUE: { label: 'Overdue', tone: 'danger' },
  EXPIRED: { label: 'Expired', tone: 'neutral' },
  // sessions
  RUNNING: { label: 'Running', tone: 'success' },
};

export default function StatusBadge({ status }: { status: Status }) {
  const { label, tone } = BADGES[status];
  return (
    <span className={`badge badge--${tone}`}>
      <span className="badge-dot" aria-hidden="true" />
      {label}
    </span>
  );
}
