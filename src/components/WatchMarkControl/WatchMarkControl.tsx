import type { WatchStatus } from '../../api/types';
import { WATCH_MARKS, type WatchMark } from '../../domain/watchlist';
import styles from './WatchMarkControl.module.css';

const MARK_CLASS: Record<WatchMark, string> = {
  to_deepen: styles.deep,
  candidate: styles.cand,
  discarded: styles.disc,
};

interface WatchMarkControlProps {
  value: WatchStatus;
  onMark: (mark: WatchMark) => void;
}

/** Segmentato "Da approfondire · Candidata · Da scartare"; ricliccare il segmento attivo lo annulla. */
export function WatchMarkControl({ value, onMark }: WatchMarkControlProps) {
  return (
    <div className={styles.seg} role="group" aria-label="Contrassegna gara">
      {WATCH_MARKS.map((m) => (
        <button key={m.id} type="button" className={MARK_CLASS[m.id]} aria-pressed={value === m.id} onClick={() => onMark(m.id)}>
          {m.label}
        </button>
      ))}
    </div>
  );
}
