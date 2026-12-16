import type { TodayFilterId } from '../../domain/today';
import styles from './DigestSummary.module.css';

interface DigestSummaryProps {
  total: number;
  relevant: number;
  expiring: number;
  onFilter: (id: TodayFilterId) => void;
}

/** Frase di riepilogo (non card KPI): le parti in grassetto applicano il filtro corrispondente. */
export function DigestSummary({ total, relevant, expiring, onFilter }: DigestSummaryProps) {
  return (
    <p className={styles.digest}>
      Ci sono{' '}
      <button type="button" className={styles.dg} onClick={() => onFilter('all')}>
        <span className="data">{total}</span> {total === 1 ? 'gara aperta' : 'gare aperte'}
      </button>
      , di cui{' '}
      <button type="button" className={`${styles.dg} ${styles.rel}`} onClick={() => onFilter('relevant')}>
        <span className="data">{relevant}</span> {relevant === 1 ? 'rilevante' : 'rilevanti'}
      </button>{' '}
      e{' '}
      <button type="button" className={`${styles.dg} ${styles.urg}`} onClick={() => onFilter('deadline')}>
        <span className="data">{expiring}</span> in scadenza entro 7 giorni
      </button>
      .
    </p>
  );
}
