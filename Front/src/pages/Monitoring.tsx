import { useState } from 'react';
import type { FormEvent } from 'react';
import Field from '../components/Field';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import Toggle from '../components/Toggle';
import { ErrorNote, Loading } from '../components/PageState';
import { api } from '../api';
import { errorMessage } from '../api/client';
import { formatDateTime, formatTime, toNumberOrNull } from '../lib/format';
import { useApi } from '../lib/useApi';
import { usePageTitle } from '../lib/usePageTitle';
import type { LabSession } from '../types';

/** The monitoring agent normally posts metrics by itself. This form sends the same request by hand. */
function MetricsModal({ session, onClose, onDone }: { session: LabSession; onClose: () => void; onDone: () => void }) {
  const [cpu, setCpu] = useState('40');
  const [ram, setRam] = useState('8');
  const [gpuMem, setGpuMem] = useState('');
  const [temp, setTemp] = useState('60');
  const [crashed, setCrashed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LabSession | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cpuLoad = toNumberOrNull(cpu);
    const ramUsedGb = toNumberOrNull(ram);
    const temperatureC = toNumberOrNull(temp);
    if (cpuLoad === null || ramUsedGb === null || temperatureC === null) {
      setError('CPU load, RAM and temperature are required.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const updated = await api.sessions.metrics(session.id, {
        cpuLoad,
        ramUsedGb,
        gpuMemUsedGb: toNumberOrNull(gpuMem),
        temperatureC,
        crashed,
      });
      setResult(updated);
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    const stopped = result.status === 'INTERRUPTED';
    return (
      <Modal title={stopped ? 'Session interrupted' : 'Metrics recorded'} onClose={onClose}>
        <div className="modal-body">
          {stopped ? <pre className="log">{result.errorLog}</pre> : <p className="modal-text">{result.metrics}</p>}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title={`Report metrics, ${session.equipmentName}`}
      description="The session is interrupted if the app crashed, memory exceeds the allocation, or the node stays above 85 °C for more than 5 minutes."
      onClose={onClose}
    >
      <form onSubmit={(e) => void submit(e)} noValidate>
        <div className="modal-body">
          <div className="form-row">
            <Field label="CPU load (%)">
              <input className="input" type="number" min={0} max={100} value={cpu} onChange={(e) => setCpu(e.target.value)} />
            </Field>
            <Field label="Temperature (°C)">
              <input className="input" type="number" value={temp} onChange={(e) => setTemp(e.target.value)} />
            </Field>
          </div>
          <div className="form-row">
            <Field label="RAM used (GB)">
              <input className="input" type="number" min={0} step="0.1" value={ram} onChange={(e) => setRam(e.target.value)} />
            </Field>
            <Field label="GPU memory used (GB)" hint="Leave empty on nodes without a GPU.">
              <input className="input" type="number" min={0} step="0.1" value={gpuMem} onChange={(e) => setGpuMem(e.target.value)} />
            </Field>
          </div>
          <div className="check">
            <Toggle label="Application crashed" checked={crashed} onChange={setCrashed} />
            <span>Application crashed</span>
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            Send report
          </button>
        </div>
      </form>
    </Modal>
  );
}

function InterruptModal({ session, onClose, onDone }: { session: LabSession; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await api.sessions.interrupt(session.id, reason);
      onDone();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      title={`Interrupt the session on ${session.equipmentName}?`}
      description={`${session.studentName} will receive the error log and the node is released.`}
      onClose={onClose}
    >
      <div className="modal-body">
        <Field label="Reason">
          <textarea className="textarea" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Shown in the error log" />
        </Field>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Keep running
        </button>
        <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void confirm()}>
          Interrupt session
        </button>
      </div>
    </Modal>
  );
}

function LogModal({ session, onClose }: { session: LabSession; onClose: () => void }) {
  const { data, error, loading } = useApi(() => api.sessions.log(session.id), [session.id]);
  return (
    <Modal title={`Log, ${session.equipmentName}`} description={session.studentName} onClose={onClose}>
      <div className="modal-body">
        {loading && <Loading />}
        {error && <ErrorNote message={error} />}
        {data && <pre className="log">{data.log}</pre>}
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

type Dialog = { kind: 'metrics' | 'interrupt' | 'log'; session: LabSession } | null;

export default function Monitoring() {
  usePageTitle('Monitoring');
  const { data, error, loading, reload } = useApi(api.sessions.all, [], { intervalMs: 10_000 });
  const [runningOnly, setRunningOnly] = useState(true);
  const [dialog, setDialog] = useState<Dialog>(null);

  const sessions = data ?? [];
  const running = sessions.filter((s) => s.status === 'RUNNING').length;
  const interrupted = sessions.filter((s) => s.status === 'INTERRUPTED').length;
  const visible = runningOnly ? sessions.filter((s) => s.status === 'RUNNING') : sessions;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Monitoring</h1>
          <p>Computing sessions across the lab. Report readings, check logs, or stop a session that misbehaves.</p>
        </div>
        <div className="toggle-field">
          <span>Running only</span>
          <Toggle label="Running only" checked={runningOnly} onChange={setRunningOnly} />
        </div>
      </header>

      <div className="stats-grid">
        <div className="stat-tile">
          <strong>{running}</strong>
          <span>Running now</span>
        </div>
        <div className="stat-tile">
          <strong>{sessions.length}</strong>
          <span>Sessions in total</span>
        </div>
        <div className={`stat-tile${interrupted > 0 ? ' stat-tile--alert' : ''}`}>
          <strong>{interrupted}</strong>
          <span>Interrupted</span>
        </div>
      </div>

      {error && <ErrorNote message={error} onRetry={reload} />}
      {loading && !data && <Loading />}

      {data && (
        <div className="card">
          {visible.length === 0 ? (
            <div className="empty">
              <h3>{runningOnly ? 'No running sessions' : 'No sessions yet'}</h3>
              <p>Sessions appear here when a computing reservation starts.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Node</th>
                    <th>Student</th>
                    <th>Status</th>
                    <th>Slot</th>
                    <th>Last metrics</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {visible.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <div className="cell-main">{s.equipmentName}</div>
                        <div className="cell-sub">{s.imageName ?? 'No image'}</div>
                      </td>
                      <td>{s.studentName}</td>
                      <td>
                        <StatusBadge status={s.status} />
                      </td>
                      <td>
                        <div>{formatDateTime(s.startedAt)}</div>
                        <div className="cell-sub">ends {formatTime(s.endsAt)}</div>
                      </td>
                      <td className="cell-wrap">
                        <div>{s.metrics ?? 'No reading yet'}</div>
                        {s.lastMetricsAt && <div className="cell-sub">at {formatTime(s.lastMetricsAt)}</div>}
                      </td>
                      <td>
                        <div className="row-actions">
                          {s.status === 'RUNNING' && (
                            <>
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDialog({ kind: 'metrics', session: s })}>
                                Report
                              </button>
                              <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => setDialog({ kind: 'interrupt', session: s })}>
                                Interrupt
                              </button>
                            </>
                          )}
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDialog({ kind: 'log', session: s })}>
                            Log
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {dialog?.kind === 'metrics' && <MetricsModal session={dialog.session} onClose={() => setDialog(null)} onDone={reload} />}
      {dialog?.kind === 'interrupt' && <InterruptModal session={dialog.session} onClose={() => setDialog(null)} onDone={reload} />}
      {dialog?.kind === 'log' && <LogModal session={dialog.session} onClose={() => setDialog(null)} />}
    </>
  );
}
