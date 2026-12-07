import { useState } from 'react';
import Modal from './Modal';
import StatusBadge from './StatusBadge';
import { api } from '../api';
import { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useNow } from '../lib/useNow';
import { formatDateTime, timeLeft } from '../lib/format';
import type { LabSession } from '../types';

interface SessionModalProps {
  session: LabSession;
  onClose: () => void;
  onChanged: () => void;
}

/** What a student sees for a computing session: access credentials, last metrics, error log, finish button. */
export default function SessionModal({ session: s, onClose, onChanged }: SessionModalProps) {
  const { refreshUser } = useAuth();
  const now = useNow();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function finish() {
    setBusy(true);
    setError(null);
    try {
      await api.sessions.finish(s.id);
      onChanged();
      await refreshUser();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={`Session on ${s.equipmentName}`} description={s.imageName ?? undefined} onClose={onClose}>
      <div className="modal-body">
        <div className="session-head">
          <StatusBadge status={s.status} />
          {s.status === 'RUNNING' && <span className="muted">{timeLeft(s.endsAt, now)}</span>}
          {s.endedAt && <span className="muted">Ended {formatDateTime(s.endedAt)}</span>}
        </div>

        {s.status === 'RUNNING' && s.accessHost && (
          <dl className="access-box">
            <dt>Command</dt>
            <dd>
              ssh {s.accessUser}@{s.accessHost}
            </dd>
            <dt>Password</dt>
            <dd>{s.accessSecret}</dd>
          </dl>
        )}

        {s.metrics && (
          <div>
            <p className="label">Last metrics</p>
            <p className="modal-text">{s.metrics}</p>
          </div>
        )}

        {s.errorLog && (
          <div>
            <p className="label">Error log</p>
            <pre className="log">{s.errorLog}</pre>
          </div>
        )}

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
        {s.status === 'RUNNING' && (
          <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void finish()}>
            Finish session
          </button>
        )}
      </div>
    </Modal>
  );
}
