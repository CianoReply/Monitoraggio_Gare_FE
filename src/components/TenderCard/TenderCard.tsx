import type { Tender } from '../../api/types';
import { useToday } from '../../app/useToday';
import { formatDate, formatDeadline, formatEuro } from '../../domain/format';
import { deriveReportStatus, REPORT_STATUS_META } from '../../domain/report';
import { sectionLabel } from '../../domain/search';
import { deadlineUrgency } from '../../domain/urgency';
import { isActiveWatch, type WatchMark } from '../../domain/watchlist';
import { IconBuilding, IconEye } from '../icons';
import { RelevanceScore } from '../RelevanceScore/RelevanceScore';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import { WatchMarkControl } from '../WatchMarkControl/WatchMarkControl';
import styles from './TenderCard.module.css';

export interface TenderCardProps {
  tender: Tender;
  variant?: 'default' | 'watchlist' | 'search';
  onOpen: (tender: Tender) => void;
  onToggleWatch?: (tender: Tender) => void;
  onMark?: (tender: Tender, mark: WatchMark) => void;
  onRemove?: (tender: Tender) => void;
  animationIndex?: number;
  /** Livello del titolo, per mantenere la gerarchia dei titoli della pagina. */
  headingLevel?: 2 | 3;
}

/** Card di una gara. Mostra solo urgenza, rilevanza, titolo, ente, importo, scadenza, stato report e azioni. */
export function TenderCard({
  tender,
  variant = 'default',
  onOpen,
  onToggleWatch,
  onMark,
  onRemove,
  animationIndex = 0,
  headingLevel = 2,
}: TenderCardProps) {
  const today = useToday();
  const watched = isActiveWatch(tender, today);
  const report = REPORT_STATUS_META[deriveReportStatus(tender.report)];
  const isWatchlist = variant === 'watchlist';
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const delay = Math.min(animationIndex, 8) * (variant === 'default' ? 45 : 40);

  return (
    <article className={`${styles.card}${isWatchlist ? ` ${styles.watch}` : ''}`} style={{ animationDelay: `${delay}ms` }}>
      <div className={styles.top}>
        <StatusBadge status={deadlineUrgency(tender.submission_deadline, today)} />
        <RelevanceScore score={tender.relevance_score} />
      </div>

      <div className={styles.body}>
        <Heading className={styles.title}>{tender.title}</Heading>
        <p className={styles.buyer}>
          <IconBuilding />
          {tender.buyer_name}
        </p>
      </div>

      <dl className={styles.facts}>
        <div>
          <dt>Importo stimato</dt>
          <dd className="data">{formatEuro(tender.estimated_value)}</dd>
        </div>
        <div>
          <dt>Scadenza offerte</dt>
          <dd className="data">{formatDeadline(tender.submission_deadline)}</dd>
        </div>
      </dl>

      <div className={styles.status}>
        <StatusBadge status={report} />
        {variant === 'search' && <span className={styles.meta}>{sectionLabel(tender, today)}</span>}
        {isWatchlist && tender.watched_at && (
          <span className={styles.meta}>
            In osservazione dal <span className="data">{formatDate(tender.watched_at)}</span>
          </span>
        )}
      </div>

      {isWatchlist && onMark && (
        <>
          <p className={styles.segLabel}>Contrassegna come</p>
          <WatchMarkControl value={tender.watch_status} onMark={(m) => onMark(tender, m)} />
        </>
      )}

      <div className={styles.foot}>
        <button type="button" className="btn btn-primary" onClick={() => onOpen(tender)}>
          Apri dettaglio
        </button>
        {isWatchlist ? (
          <button type="button" className="btn btn-quiet" onClick={() => onRemove?.(tender)}>
            Rimuovi dall’osservazione
          </button>
        ) : (
          <button type="button" className="btn btn-ghost" aria-pressed={watched} onClick={() => onToggleWatch?.(tender)}>
            <IconEye />
            {watched ? 'In osservazione' : 'Tieni d’occhio'}
          </button>
        )}
      </div>
    </article>
  );
}
