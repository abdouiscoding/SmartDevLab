import { useState } from 'react';
import type { FormEvent } from 'react';
import Field from '../../components/Field';
import Modal from '../../components/Modal';
import { ErrorNote, Loading } from '../../components/PageState';
import { api } from '../../api';
import { errorMessage } from '../../api/client';
import { ROLE_LABEL } from '../../config';
import { formatQuota, toNumberOrNull } from '../../lib/format';
import { useApi } from '../../lib/useApi';
import { usePageTitle } from '../../lib/usePageTitle';
import type { AppUser } from '../../types';

function HoursModal({ student, onClose, onDone }: { student: AppUser; onClose: () => void; onDone: () => void }) {
  const [hours, setHours] = useState('10');
  const [reason, setReason] = useState('Final-year project');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = toNumberOrNull(hours);
    if (value === null || value === 0) return setError('Enter a number of hours different from zero.');
    if (!reason.trim()) return setError('Give a reason, the student sees it.');
    setBusy(true);
    setError(null);
    try {
      await api.admin.grantHours(student.id, value, reason);
      onDone();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      title={`Quota hours for ${student.name}`}
      description={`Currently ${formatQuota(student.hourQuota)}, of which ${formatQuota(student.frozenHours)} are frozen.`}
      onClose={onClose}
    >
      <form onSubmit={(e) => void submit(e)} noValidate>
        <div className="modal-body">
          <Field label="Hours to add" hint="Use a negative number to remove hours.">
            <input className="input" type="number" step="0.5" value={hours} onChange={(e) => setHours(e.target.value)} />
          </Field>
          <Field label="Reason">
            <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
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
            Apply
          </button>
        </div>
      </form>
    </Modal>
  );
}

function StaffModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'IT_AGENT' | 'TECH_ADMIN'>('IT_AGENT');
  const [department, setDepartment] = useState('Computer Science');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !email.trim()) return setError('Name and email are required.');
    if (password.length < 8) return setError('Use a password with at least 8 characters.');
    setBusy(true);
    setError(null);
    try {
      await api.admin.createStaff({ name, email, password, role, department });
      onDone();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title="Add a staff account" onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} noValidate>
        <div className="modal-body">
          <Field label="Full name">
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <div className="form-row">
            <Field label="Email">
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="Role">
              <select className="select" value={role} onChange={(e) => setRole(e.target.value as 'IT_AGENT' | 'TECH_ADMIN')}>
                <option value="IT_AGENT">IT agent</option>
                <option value="TECH_ADMIN">Administrator</option>
              </select>
            </Field>
          </div>
          <div className="form-row">
            <Field label="Password">
              <input className="input" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            <Field label="Department">
              <input className="input" value={department} onChange={(e) => setDepartment(e.target.value)} />
            </Field>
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
            Create account
          </button>
        </div>
      </form>
    </Modal>
  );
}

type Tab = 'students' | 'staff';

export default function Users() {
  usePageTitle('Users');
  const students = useApi(api.admin.students, [], { intervalMs: 30_000 });
  const staff = useApi(api.admin.staff);
  const [tab, setTab] = useState<Tab>('students');
  const [hoursFor, setHoursFor] = useState<AppUser | null>(null);
  const [addStaff, setAddStaff] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function unblock(id: number) {
    setActionError(null);
    try {
      await api.admin.unblock(id);
      students.reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  }

  const list = tab === 'students' ? students : staff;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Users</h1>
          <p>Give final-year project students extra hours, unblock accounts and manage staff.</p>
        </div>
        {tab === 'staff' && (
          <button type="button" className="btn btn-primary" onClick={() => setAddStaff(true)}>
            Add staff
          </button>
        )}
      </header>

      {list.error && <ErrorNote message={list.error} onRetry={list.reload} />}
      {actionError && <ErrorNote message={actionError} />}

      <div className="card">
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'students'} className={`tab${tab === 'students' ? ' is-active' : ''}`} onClick={() => setTab('students')}>
            Students
            <span className="tab-count">{students.data?.length ?? 0}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'staff'} className={`tab${tab === 'staff' ? ' is-active' : ''}`} onClick={() => setTab('staff')}>
            Staff
            <span className="tab-count">{staff.data?.length ?? 0}</span>
          </button>
        </div>

        {list.loading && !list.data ? (
          <Loading />
        ) : tab === 'students' ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Quota</th>
                  <th>Account</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {(students.data ?? []).map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="cell-main">{s.name}</div>
                      <div className="cell-sub">{s.email}</div>
                    </td>
                    <td>{s.studentId ?? '-'}</td>
                    <td>
                      <div>{formatQuota(s.availableHours)} available</div>
                      <div className="cell-sub">
                        {formatQuota(s.hourQuota)} total, {formatQuota(s.frozenHours)} frozen
                      </div>
                    </td>
                    <td>
                      {s.blocked ? (
                        <span className="badge badge--danger">
                          <span className="badge-dot" aria-hidden="true" />
                          Blocked
                        </span>
                      ) : (
                        <span className="badge badge--success">
                          <span className="badge-dot" aria-hidden="true" />
                          Active
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setHoursFor(s)}>
                          Add hours
                        </button>
                        {s.blocked && (
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void unblock(s.id)}>
                            Unblock
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Department</th>
                </tr>
              </thead>
              <tbody>
                {(staff.data ?? []).map((s) => (
                  <tr key={s.id}>
                    <td className="cell-main">{s.name}</td>
                    <td>{s.email}</td>
                    <td>{ROLE_LABEL[s.role]}</td>
                    <td>{s.department ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {hoursFor && <HoursModal student={hoursFor} onClose={() => setHoursFor(null)} onDone={students.reload} />}
      {addStaff && <StaffModal onClose={() => setAddStaff(false)} onDone={staff.reload} />}
    </>
  );
}
