import type { Tender } from '../../api/types';
import { timelineSteps } from '../../domain/history';
import styles from './DecisionTimeline.module.css';

const KIND_CLASS = { done: styles.done, skip: styles.skip, final: `${styles.done} ${styles.final}` };

/** 4 passi orizzontali: pubblicazione, osservazione, verifica report, decisione. */
export function DecisionTimeline({ tender, id }: { tender: Tender; id?: string }) {
  return (
    <ol id={id} className={styles.tl} aria-label="Timeline della gara">
      {timelineSteps(tender).map((s) => (
        <li key={s.label} className={`${styles.step} ${KIND_CLASS[s.kind]}`}>
          <span className={styles.dot} aria-hidden="true" />
          <div>
            <p className={styles.label}>{s.label}</p>
            <p className={styles.meta}>
              <span className="data">{s.date}</span> {s.meta}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
