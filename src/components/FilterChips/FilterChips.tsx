import styles from './FilterChips.module.css';

export interface ChipItem<Id extends string> {
  id: Id;
  label: string;
  count: number;
  pressed: boolean;
}

interface FilterChipsProps<Id extends string> {
  items: ChipItem<Id>[];
  onToggle: (id: Id) => void;
  ariaLabel?: string;
}

/** Chip di filtro con conteggio. Selezione singola o multipla: la decide chi chiama. */
export function FilterChips<Id extends string>({ items, onToggle, ariaLabel = 'Filtri rapidi' }: FilterChipsProps<Id>) {
  return (
    <div className={styles.chips} role="group" aria-label={ariaLabel}>
      {items.map((c) => (
        <button key={c.id} type="button" className={styles.chip} aria-pressed={c.pressed} onClick={() => onToggle(c.id)}>
          {c.label}{' '}
          <span className={`${styles.n} data`}>{c.count}</span>
        </button>
      ))}
    </div>
  );
}
