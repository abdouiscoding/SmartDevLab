import { useState } from 'react';
import Field from '../../components/Field';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { ErrorNote, Loading } from '../../components/PageState';
import { api } from '../../api';
import { errorMessage } from '../../api/client';
import { TYPE_LABEL } from '../../config';
import { useApi } from '../../lib/useApi';
import { usePageTitle } from '../../lib/usePageTitle';
import type { Equipment } from '../../types';

export default function Infrastructure() {
  usePageTitle('Infrastructure');
  const { data, error, loading, reload } = useApi(api.admin.health, [], { intervalMs: 15_000 });
  const [target, setTarget] = useState<Equipment | null>(null);
  const [reason, setReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function isolate() {
    if (!target) return;
    setBusy(true);
    setActionError(null);
    try {
      await api.admin.isolate(target.id, reason);
      setTarget(null);
      setReason('');
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function restore(id: number) {
    try {
      await api.admin.restore(id);
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Infrastructure</h1>
          <p>State of every machine. Isolate a faulty one: its session stops and future bookings are cancelled with a refund.</p>
        </div>
      </header>

      {error && <ErrorNote message={error} onRetry={reload} />}
      {actionError && !target && <ErrorNote message={actionError} />}
      {loading && !data && <Loading />}

      {data && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Equipment</th>
                  <th>Status</th>
                  <th>Load</th>
                  <th>Temperature</th>
                  <th>In use by</th>
                  <th>Upcoming</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.map((h) => {
                  const e = h.equipment;
                  return (
                    <tr key={e.id}>
                      <td>
                        <div className="cell-main">{e.name}</div>
                        <div className="cell-sub">{TYPE_LABEL[e.type]}</div>
                      </td>
                      <td>
                        <StatusBadge status={e.status} />
                        {h.overdue && <div className="cell-sub text-danger">Not returned</div>}
                      </td>
                      <td className="cell-load">
                        {e.computing && e.currentLoad !== null ? (
                          <>
                            <div className="meter-track meter-track--sm">
                              <div className={`meter-fill${e.currentLoad >= 90 ? ' meter-fill--high' : e.currentLoad >= 70 ? ' meter-fill--mid' : ''}`} style={{ width: `${e.currentLoad}%` }} />
                            </div>
                            <span className="cell-sub">{e.currentLoad}%</span>
                          </>
                        ) : (
                          <span className="cell-sub">-</span>
                        )}
                      </td>
                      <td>{e.temperatureC !== null ? `${e.temperatureC} °C` : '-'}</td>
                      <td>{h.heldBy ?? '-'}</td>
                      <td>{h.upcomingReservations}</td>
                      <td>
                        <div className="row-actions">
                          {e.status === 'MAINTENANCE' ? (
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void restore(e.id)}>
                              Restore
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-danger-ghost btn-sm"
                              onClick={() => {
                                setActionError(null);
                                setTarget(e);
                              }}
                            >
                              Isolate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {target && (
        <Modal
          title={`Isolate ${target.name}?`}
          description="A running session is interrupted, upcoming reservations are cancelled and refunded, and nobody can book it until you restore it."
          onClose={() => setTarget(null)}
        >
          <div className="modal-body">
            <Field label="Reason">
              <textarea className="textarea" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Shown to the affected students" />
            </Field>
            {actionError && (
              <p className="form-error" role="alert">
                {actionError}
              </p>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setTarget(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void isolate()}>
              Isolate for maintenance
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
