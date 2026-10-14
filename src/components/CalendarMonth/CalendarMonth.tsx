import type { Tender } from '../../api/types';
import { eventAriaLabel, eventTone, monthCells, shortTitle, type MonthRef } from '../../domain/calendar';
import { timeOf } from '../../domain/dates';
import { shapeClass } from '../StatusBadge/shapes';
import styles from './CalendarMonth.module.css';

const DOW = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const TONE_CLASS = { red: styles.red, amber: styles.amber, gray: styles.gray } as Record<string, string>;

interface CalendarMonthProps {
  month: MonthRef;
  tenders: Tender[];
  today: string;
  onOpen: (t: Tender) => void;
}

/** Griglia del mese, settimane da lunedì. Ogni scadenza è un bottone colorato per urgenza. */
export function CalendarMonth({ month, tenders, today, onOpen }: CalendarMonthProps) {
  const cells = monthCells(month, tenders, today);
  return (
    <>
      <div className={styles.dow} aria-hidden="true">
        {DOW.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className={styles.grid}>
        {cells.map((c) => (
          <div key={c.iso} className={`${styles.day}${c.inMonth ? '' : ` ${styles.out}`}${c.isToday ? ` ${styles.today}` : ''}`}>
            <span className={`${styles.n} data`}>{c.day}</span>
            {c.events.map((t) => {
              const tone = eventTone(t, today);
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`${styles.ev} ${TONE_CLASS[tone.tone]} ${shapeClass(tone.shape)}`}
                  aria-label={eventAriaLabel(t)}
                  onClick={() => onOpen(t)}
                >
                  <span className={styles.t}>{shortTitle(t.title)}</span>
                  <span className={styles.m}>{t.buyer_name}</span>
                  <span className={`${styles.h} data`}>ore {timeOf(t.submission_deadline)}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}
