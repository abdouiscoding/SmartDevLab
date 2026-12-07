export function formatDay(value: Date | string): string {
  return new Date(value).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatTime(value: Date | string): string {
  return new Date(value).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatDateTime(value: Date | string): string {
  return `${formatDay(value)}, ${formatTime(value)}`;
}

/** "14:00 – 18:00", or with the end day when the slot crosses midnight. */
export function formatRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (start.toDateString() === end.toDateString()) return `${formatTime(start)} – ${formatTime(end)}`;
  return `${formatTime(start)} – ${formatDay(end)}, ${formatTime(end)}`;
}

export function formatHours(hours: number): string {
  return hours === 1 ? '1 hour' : `${hours} hours`;
}

/** Quota hours with at most one decimal: "12.5 h". */
export function formatQuota(hours: number): string {
  return `${Math.round(hours * 10) / 10} h`;
}

/** "2 h 15 min left" or "20 min overdue". */
export function timeLeft(endIso: string, nowMs: number): string {
  const diff = Date.parse(endIso) - nowMs;
  const abs = Math.abs(diff);
  const h = Math.floor(abs / 3_600_000);
  const m = Math.floor((abs % 3_600_000) / 60_000);
  const text = h > 0 ? `${h} h ${m} min` : `${m} min`;
  return diff >= 0 ? `${text} left` : `${text} overdue`;
}

export function toDateInputValue(d: Date): string {
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export function toTimeInputValue(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Combines the values of <input type="date"> and <input type="time"> (local time). */
export function combineDateTime(date: string, time: string): Date {
  return new Date(`${date}T${time}`);
}

export function nextFullHour(): Date {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  d.setHours(d.getHours() + 1);
  return d;
}

export function isInPast(d: Date): boolean {
  return d.getTime() < Date.now();
}

export function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

/** Number or null from a text input. */
export function toNumberOrNull(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === '') return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}
