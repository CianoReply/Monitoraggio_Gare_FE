import type { ReactNode } from 'react';
import styles from './ViewToggle.module.css';

export interface ViewOption<Id extends string> {
  id: Id;
  label: string;
  icon?: ReactNode;
}

interface ViewToggleProps<Id extends string> {
  options: ViewOption<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  ariaLabel: string;
}

/** Controllo segmentato a scelta singola (aria-pressed). */
export function ViewToggle<Id extends string>({ options, value, onChange, ariaLabel }: ViewToggleProps<Id>) {
  return (
    <div className={styles.toggle} role="group" aria-label={ariaLabel}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}
