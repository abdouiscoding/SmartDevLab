import type { ReactNode } from 'react';

/** Label + control (+ optional hint). The label wraps the control, so no ids are needed. */
export default function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </label>
  );
}
