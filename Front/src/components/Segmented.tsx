import type { ReactNode } from 'react';

interface Option<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: Option<T>[];
  /** Accessible name for the whole group */
  label: string;
  /** Show only the icons (labels stay available to screen readers) */
  iconOnly?: boolean;
}

export default function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  iconOnly = false,
}: SegmentedProps<T>) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          className={`segmented-item${option.value === value ? ' is-active' : ''}`}
          onClick={() => onChange(option.value)}
        >
          {option.icon}
          <span className={iconOnly ? 'sr-only' : undefined}>{option.label}</span>
        </button>
      ))}
    </div>
  );
}
