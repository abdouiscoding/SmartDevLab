import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import Modal from './Modal';
import { api } from '../api';
import { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useNow } from '../lib/useNow';
import { formatDateTime, timeLeft } from '../lib/format';
import type { Reservation } from '../types';

interface LockerModalProps {
  reservation: Reservation;
  onClose: () => void;
  onChanged: () => void;
}

/**
 * The smart locker flow for VR headsets and IoT kits:
 * scan the QR code (door unlocks) -> take the equipment and close the door (loan starts) -> put it back and validate the return.
 */
export default function LockerModal({ reservation, onClose, onChanged }: LockerModalProps) {
  const { refreshUser } = useAuth();
  const [r, setR] = useState(reservation);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const now = useNow();

  async function run(action: () => Promise<Reservation>) {
    setBusy(true);
    setError(null);
    try {
      setR(await action());
      onChanged();
      await refreshUser();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const waiting = r.status === 'CONFIRMED' && !r.lockerOpen;
  const open = r.status === 'CONFIRMED' && r.lockerOpen;
  const onLoan = r.status === 'ACTIVE' || r.status === 'OVERDUE';

  return (
    <Modal title={`${r.equipmentName}, locker ${r.lockerId}`} onClose={onClose}>
      <div className="modal-body">
        {waiting && r.qrCode && (
          <>
            <div className="qr-box">
              <QRCodeSVG value={r.qrCode} size={176} />
            </div>
            <p className="modal-text center">
              Hold this code in front of the reader at locker {r.lockerId}. The locker opens 15 minutes before your slot
              ({formatDateTime(r.startTime)}).
            </p>
            <p className="hint center">The reader at the lab does the scanning. In this app the button below sends the scan for you.</p>
          </>
        )}
        {open && <p className="modal-text">Locker {r.lockerId} is open. Take the equipment and close the door to start your loan.</p>}
        {onLoan && (
          <>
            <p className={r.status === 'OVERDUE' ? 'alert' : 'modal-text'}>
              {r.status === 'OVERDUE'
                ? `This equipment is overdue (${timeLeft(r.endTime, now)}). Your account is blocked until you return it.`
                : `On loan until ${formatDateTime(r.endTime)} (${timeLeft(r.endTime, now)}).`}
            </p>
            <p className="modal-text">Put the equipment back in locker {r.lockerId}, then validate the return.</p>
          </>
        )}
        {r.status === 'COMPLETED' && <p className="modal-text">Returned. Thank you!</p>}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
        {waiting && (
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void run(() => api.reservations.scan(r.id, r.qrCode ?? ''))}>
            Scan at locker
          </button>
        )}
        {open && (
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void run(() => api.reservations.pickup(r.id))}>
            I took it, close the locker
          </button>
        )}
        {onLoan && (
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void run(() => api.reservations.returnItem(r.id))}>
            Validate return
          </button>
        )}
      </div>
    </Modal>
  );
}
