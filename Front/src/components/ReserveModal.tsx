import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import Modal from './Modal';
import Field from './Field';
import { api } from '../api';
import { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../lib/useApi';
import { DURATIONS, TYPE_LABEL } from '../config';
import type { Equipment, Reservation, SoftwareImage } from '../types';
import {
  combineDateTime,
  formatDay,
  formatHours,
  formatQuota,
  formatRange,
  formatTime,
  isInPast,
  nextFullHour,
  toDateInputValue,
  toTimeInputValue,
} from '../lib/format';

interface ReserveModalProps {
  node: Equipment;
  onClose: () => void;
  /** Called after a reservation was created, so the page can refresh */
  onDone?: () => void;
}

export default function ReserveModal({ node, onClose, onDone }: ReserveModalProps) {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const images = useApi<SoftwareImage[]>(
    () => (node.computing ? api.equipment.images(node.type) : Promise.resolve([])),
    [node.id],
  );
  const bookings = useApi(() => api.equipment.bookings(node.id), [node.id]);

  const [initial] = useState(nextFullHour);
  const [date, setDate] = useState(() => toDateInputValue(initial));
  const [time, setTime] = useState(() => toTimeInputValue(initial));
  const durations = node.computing ? DURATIONS.computing : DURATIONS.loan;
  const [hours, setHours] = useState(durations[1] ?? durations[0]);
  const [imageChoice, setImageChoice] = useState<number | null>(null);
  const [purpose, setPurpose] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [booked, setBooked] = useState<Reservation | null>(null);

  const imageId = imageChoice ?? images.data?.[0]?.id ?? null;
  const start = combineDateTime(date, time);
  const startIsValid = !Number.isNaN(start.getTime());
  const available = user?.availableHours ?? 0;
  const after = available - hours;

  let problem: string | null = null;
  if (user?.blocked) problem = 'Your account is blocked from new reservations until overdue equipment is returned.';
  else if (!startIsValid) problem = 'Choose a date and a start time.';
  else if (isInPast(start)) problem = 'The start time must be in the future.';
  else if (node.computing && imageId === null) problem = 'Choose a system image.';
  else if (after < 0) problem = 'You don’t have enough quota hours for this duration.';

  const message = serverError ?? problem;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (problem || submitting) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const reservation = await api.reservations.create({
        equipmentId: node.id,
        imageId: node.computing ? imageId : null,
        startTime: start.toISOString(),
        hours,
        purpose,
      });
      setBooked(reservation);
      await refreshUser();
      onDone?.();
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (booked) {
    return (
      <Modal title="Reservation confirmed" onClose={onClose}>
        <div className="success">
          <span className="success-icon" aria-hidden="true">
            <Check size={24} />
          </span>
          <h3>{node.name} is yours</h3>
          <p>
            {formatDay(booked.startTime)}, {formatRange(booked.startTime, booked.endTime)}
          </p>
          <p className="muted">
            {formatQuota(booked.hours)} frozen, {formatQuota(user?.availableHours ?? 0)} still available.
          </p>
          <p className="muted">
            {node.computing
              ? 'Your environment is deployed automatically when the slot starts. Access details will be in your notifications.'
              : `Use the QR code in Reservations to open locker ${node.lockerId} when your slot starts.`}
          </p>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onClose();
              navigate('/reservations');
            }}
          >
            View reservations
          </button>
        </div>
      </Modal>
    );
  }

  const clearError = () => setServerError(null);

  return (
    <Modal
      title={`Reserve ${node.name}`}
      description={
        node.computing
          ? `${TYPE_LABEL[node.type]}: ${node.cores} cores, ${node.ramGb} GB memory, ${node.gpu ?? 'no GPU'}`
          : `${TYPE_LABEL[node.type]}, picked up at locker ${node.lockerId}`
      }
      onClose={onClose}
    >
      <form onSubmit={(e) => void handleSubmit(e)} noValidate>
        <div className="modal-body">
          {node.computing && (
            <Field label="System image">
              <select
                className="select"
                value={imageId ?? ''}
                onChange={(e) => {
                  setImageChoice(Number(e.target.value));
                  clearError();
                }}
              >
                {(images.data ?? []).map((image) => (
                  <option key={image.id} value={image.id}>
                    {image.name}
                  </option>
                ))}
              </select>
            </Field>
          )}

          <div className="form-row">
            <Field label="Date">
              <input
                type="date"
                className="input"
                value={date}
                min={toDateInputValue(initial)}
                onChange={(e) => {
                  setDate(e.target.value);
                  clearError();
                }}
              />
            </Field>
            <Field label="Start time">
              <input
                type="time"
                step={1800}
                className="input"
                value={time}
                onChange={(e) => {
                  setTime(e.target.value);
                  clearError();
                }}
              />
            </Field>
          </div>

          <Field label="Duration">
            <select
              className="select"
              value={hours}
              onChange={(e) => {
                setHours(Number(e.target.value));
                clearError();
              }}
            >
              {durations.map((h) => (
                <option key={h} value={h}>
                  {formatHours(h)}
                </option>
              ))}
            </select>
          </Field>

          <Field label="What are you working on? (optional)">
            <textarea
              className="textarea"
              rows={2}
              maxLength={160}
              placeholder="Course or project name"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
            />
          </Field>

          {(bookings.data ?? []).length > 0 && (
            <div className="booked-slots">
              <p className="label">Already booked</p>
              <ul>
                {(bookings.data ?? []).slice(0, 4).map((b) => (
                  <li key={b.start}>
                    {formatDay(b.start)}, {formatTime(b.start)} – {formatTime(b.end)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="summary">
            <div className="summary-row">
              <span>Duration</span>
              <span>{formatHours(hours)}</span>
            </div>
            <div className="summary-row summary-row--total">
              <span>Hours frozen on your quota</span>
              <span>{formatQuota(hours)}</span>
            </div>
            <div className="summary-row">
              <span>Available after</span>
              <span className={after < 0 ? 'text-danger' : undefined}>{formatQuota(after)}</span>
            </div>
          </div>

          {message && (
            <p className="form-error" role="alert">
              {message}
            </p>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={problem !== null || submitting}>
            {submitting ? 'Reserving…' : 'Confirm reservation'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
