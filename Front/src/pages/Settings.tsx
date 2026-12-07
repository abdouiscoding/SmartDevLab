import { useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { LayoutGrid, List, Monitor, Moon, Sun } from 'lucide-react';
import Segmented from '../components/Segmented';
import { api } from '../api';
import { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { ROLE_LABEL } from '../config';
import { usePageTitle } from '../lib/usePageTitle';

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="card">
      <div className="section-head">
        <h2 className="card-title">{title}</h2>
        <p>{description}</p>
      </div>
      {children}
    </section>
  );
}

function Row({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="setting-row">
      <div>
        <p className="setting-title">{title}</p>
        {description && <p className="setting-desc">{description}</p>}
      </div>
      <div className="setting-control">{children}</div>
    </div>
  );
}

type Note = { type: 'error' | 'success'; text: string } | null;

export default function Settings() {
  usePageTitle('Settings');
  const { user, updateProfile, logout } = useAuth();
  const { prefs, setPref, resetPrefs } = usePreferences();

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [profileNote, setProfileNote] = useState<Note>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordNote, setPasswordNote] = useState<Note>(null);

  const edit = (setter: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) => {
    setter(event.target.value);
    setProfileNote(null);
  };

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await updateProfile({ name: name.trim(), email: email.trim(), department: department.trim() });
      setProfileNote({ type: 'success', text: 'Saved' });
    } catch (err) {
      setProfileNote({ type: 'error', text: errorMessage(err) });
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentPassword) return setPasswordNote({ type: 'error', text: 'Enter your current password.' });
    if (newPassword.length < 8) return setPasswordNote({ type: 'error', text: 'Use at least 8 characters.' });
    if (newPassword !== confirmPassword) return setPasswordNote({ type: 'error', text: 'The two passwords don’t match.' });

    try {
      await api.auth.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordNote({ type: 'success', text: 'Password updated.' });
    } catch (err) {
      setPasswordNote({ type: 'error', text: errorMessage(err) });
    }
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Settings</h1>
          <p>Manage your profile and how the site looks.</p>
        </div>
      </header>

      <div className="settings">
        <Section title="Profile" description={user ? `Signed in as ${ROLE_LABEL[user.role].toLowerCase()}.` : ''}>
          <form onSubmit={(e) => void handleProfileSubmit(e)}>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="set-name">
                  Full name
                </label>
                <input id="set-name" className="input" value={name} onChange={edit(setName)} />
              </div>
              <div className="field">
                <label className="label" htmlFor="set-email">
                  Email
                </label>
                <input id="set-email" type="email" className="input" value={email} onChange={edit(setEmail)} />
              </div>
              {user?.role === 'STUDENT' && (
                <div className="field">
                  <label className="label" htmlFor="set-student-id">
                    Student ID
                  </label>
                  <input id="set-student-id" className="input" value={user.studentId ?? ''} readOnly />
                  <p className="hint">Assigned by the university, so it can’t be edited.</p>
                </div>
              )}
              <div className="field">
                <label className="label" htmlFor="set-department">
                  Department
                </label>
                <input id="set-department" className="input" value={department} onChange={edit(setDepartment)} />
              </div>
            </div>
            <div className="section-actions">
              <button type="submit" className="btn btn-primary">
                Save changes
              </button>
              {profileNote && (
                <span className={profileNote.type === 'error' ? 'form-error' : 'saved-note'} role="status">
                  {profileNote.text}
                </span>
              )}
            </div>
          </form>
        </Section>

        <Section title="Appearance" description="Changes apply right away and are remembered on this device.">
          <Row title="Theme" description="Choose light, dark, or follow your device.">
            <Segmented
              label="Theme"
              value={prefs.theme}
              onChange={(value) => setPref('theme', value)}
              options={[
                { value: 'light', label: 'Light', icon: <Sun size={16} /> },
                { value: 'dark', label: 'Dark', icon: <Moon size={16} /> },
                { value: 'system', label: 'System', icon: <Monitor size={16} /> },
              ]}
            />
          </Row>
          <Row title="Density" description="Compact fits more on screen.">
            <Segmented
              label="Density"
              value={prefs.density}
              onChange={(value) => setPref('density', value)}
              options={[
                { value: 'comfortable', label: 'Comfortable' },
                { value: 'compact', label: 'Compact' },
              ]}
            />
          </Row>
          {user?.role === 'STUDENT' && (
            <Row title="Equipment layout" description="How the equipment page lists items.">
              <Segmented
                label="Equipment layout"
                value={prefs.equipmentView}
                onChange={(value) => setPref('equipmentView', value)}
                options={[
                  { value: 'grid', label: 'Grid', icon: <LayoutGrid size={16} /> },
                  { value: 'list', label: 'List', icon: <List size={16} /> },
                ]}
              />
            </Row>
          )}
        </Section>

        <Section title="Password" description="Use a password you don’t use anywhere else.">
          <form onSubmit={(e) => void handlePasswordSubmit(e)} noValidate>
            <div className="form-grid form-grid--three">
              <div className="field">
                <label className="label" htmlFor="pw-current">
                  Current password
                </label>
                <input id="pw-current" type="password" className="input" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
              </div>
              <div className="field">
                <label className="label" htmlFor="pw-new">
                  New password
                </label>
                <input id="pw-new" type="password" className="input" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </div>
              <div className="field">
                <label className="label" htmlFor="pw-confirm">
                  Confirm new password
                </label>
                <input id="pw-confirm" type="password" className="input" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
              </div>
            </div>
            <div className="section-actions">
              <button type="submit" className="btn btn-secondary">
                Update password
              </button>
              {passwordNote && (
                <span className={passwordNote.type === 'error' ? 'form-error' : 'saved-note'} role="status">
                  {passwordNote.text}
                </span>
              )}
            </div>
          </form>
        </Section>

        <Section title="Account" description="Session and device options.">
          <Row title="Reset preferences" description="Restore theme, density and layout to their defaults.">
            <button type="button" className="btn btn-secondary btn-sm" onClick={resetPrefs}>
              Reset
            </button>
          </Row>
          <Row title="Sign out" description="You will need to sign in again.">
            <button type="button" className="btn btn-danger-ghost btn-sm" onClick={logout}>
              Sign out
            </button>
          </Row>
        </Section>
      </div>
    </>
  );
}
