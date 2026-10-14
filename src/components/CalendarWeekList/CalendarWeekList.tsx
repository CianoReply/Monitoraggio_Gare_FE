import type { Tender } from '../../api/types';
import { weekGroups } from '../../domain/calendar';
import { timeOf } from '../../domain/dates';
import { deadlineUrgency } from '../../domain/urgency';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import styles from './CalendarWeekList.module.css';

interface CalendarWeekListProps {
  tenders: Tender[];
  today: string;
  onOpen: (t: Tender) => void;
}

/** Lista settimanale: solo le scadenze future, raggruppate per settimana. */
export function CalendarWeekList({ tenders, today, onOpen }: CalendarWeekListProps) {
  const groups = weekGroups(tenders, today);
  if (groups.length === 0) return <p className={styles.empty}>Nessuna scadenza imminente tra le gare in osservazione.</p>;
  return (
    <>
      {groups.map((g) => (
        <div key={g.monday} className={styles.wk}>
          <h3 className={styles.title}>{g.label}</h3>
          {g.items.map(({ tender: t, dayNum, dow }) => (
            <button key={t.id} type="button" className={styles.row} onClick={() => onOpen(t)}>
              <span className={styles.date}>
                <span className={`${styles.d} data`}>{dayNum}</span>
                <span className={styles.dow}>{dow}</span>
              </span>
              <span className={styles.main}>
                <span className={styles.t}>{t.title}</span>
                <span className={styles.buyer}>{t.buyer_name}</span>
              </span>
              <StatusBadge status={deadlineUrgency(t.submission_deadline, today)} />
              <span className={`${styles.time} data`}>ore {timeOf(t.submission_deadline)}</span>
            </button>
          ))}
        </div>
      ))}
    </>
  );
}
