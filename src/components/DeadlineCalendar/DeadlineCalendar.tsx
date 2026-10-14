import type { Tender } from '../../api/types';
import type { MonthRef } from '../../domain/calendar';
import { formatMonthYear } from '../../domain/format';
import { URGENCY_LEGEND } from '../../domain/urgency';
import { CalendarMonth } from '../CalendarMonth/CalendarMonth';
import { CalendarWeekList } from '../CalendarWeekList/CalendarWeekList';
import { IconChevronLeft, IconChevronRight } from '../icons';
import { standaloneShapeClass, toneTextClass } from '../StatusBadge/shapes';
import { ViewToggle } from '../ViewToggle/ViewToggle';
import styles from './DeadlineCalendar.module.css';

export type CalendarMode = 'mese' | 'settimane';

interface DeadlineCalendarProps {
  tenders: Tender[];
  today: string;
  mode: CalendarMode;
  month: MonthRef;
  onModeChange: (mode: CalendarMode) => void;
  onMonthChange: (delta: -1 | 1) => void;
  onOpen: (t: Tender) => void;
}

/** Calendario delle scadenze delle gare in osservazione: vista mese o lista settimanale. */
export function DeadlineCalendar({ tenders, today, mode, month, onModeChange, onMonthChange, onOpen }: DeadlineCalendarProps) {
  return (
    <section className={styles.cal} aria-label="Calendario scadenze">
      <div className={styles.bar}>
        <div className={styles.nav}>
          <button type="button" className="icon-btn" aria-label="Periodo precedente" onClick={() => onMonthChange(-1)}>
            <IconChevronLeft />
          </button>
          <h2 className={styles.title} aria-live="polite">
            {mode === 'settimane' ? 'Prossime scadenze' : formatMonthYear(month.year, month.month0)}
          </h2>
          <button type="button" className="icon-btn" aria-label="Periodo successivo" onClick={() => onMonthChange(1)}>
            <IconChevronRight />
          </button>
        </div>
        <ul className={styles.legend} aria-label="Legenda urgenza">
          {URGENCY_LEGEND.map((l) => (
            <li key={l.label} className={toneTextClass(l.tone)}>
              <span className={standaloneShapeClass(l.tone, l.shape)} aria-hidden="true" />
              {l.label}
            </li>
          ))}
        </ul>
        <ViewToggle
          ariaLabel="Vista calendario"
          value={mode}
          onChange={onModeChange}
          options={[
            { id: 'mese', label: 'Mese' },
            { id: 'settimane', label: 'Lista settimanale' },
          ]}
        />
      </div>
      {mode === 'mese' ? (
        <CalendarMonth month={month} tenders={tenders} today={today} onOpen={onOpen} />
      ) : (
        <CalendarWeekList tenders={tenders} today={today} onOpen={onOpen} />
      )}
    </section>
  );
}
