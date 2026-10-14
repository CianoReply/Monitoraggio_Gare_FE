import type { Tender } from '../../api/types';
import { formatDate, formatEuro } from '../../domain/format';
import { DECISION_META, reasonText } from '../../domain/history';
import { DecisionTimeline } from '../DecisionTimeline/DecisionTimeline';
import { IconTimeline } from '../icons';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import styles from './DecisionHistoryItem.module.css';

interface DecisionHistoryItemProps {
  tender: Tender;
  index: number;
  timelineOpen: boolean;
  onToggleTimeline: () => void;
  onOpen: () => void;
}

/** Voce dello storico: esito, data e autore, titolo, ente · importo, motivazione, azioni. */
export function DecisionHistoryItem({ tender, index, timelineOpen, onToggleTimeline, onOpen }: DecisionHistoryItemProps) {
  const d = tender.decision!;
  const reason = reasonText(d.reason);
  const tlId = `timeline-${tender.id}`;
  return (
    <li className={styles.row} style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}>
      <div className={styles.main}>
        <div className={styles.top}>
          <StatusBadge status={DECISION_META[d.status]} />
          <span>
            Decisa il <span className="data">{formatDate(d.decided_at)}</span> da {d.decided_by}
          </span>
        </div>
        <h2 className={styles.title}>{tender.title}</h2>
        <p className={styles.buyer}>
          {tender.buyer_name} · <span className="data">{formatEuro(tender.estimated_value)}</span>
        </p>
        <p className={`${styles.reason}${reason.missing ? ` ${styles.none}` : ''}`}>{reason.text}</p>
      </div>
      <div className={styles.actions}>
        <button type="button" className="btn btn-ghost" aria-expanded={timelineOpen} aria-controls={timelineOpen ? tlId : undefined} onClick={onToggleTimeline}>
          <IconTimeline />
          {timelineOpen ? 'Chiudi timeline' : 'Timeline'}
        </button>
        <button type="button" className="btn btn-quiet" onClick={onOpen}>
          Dettaglio storico
        </button>
      </div>
      {timelineOpen && <DecisionTimeline tender={tender} id={tlId} />}
    </li>
  );
}
