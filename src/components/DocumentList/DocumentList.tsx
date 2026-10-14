import type { TenderDocument } from '../../api/types';
import type { StatusMeta } from '../../domain/urgency';
import { IconDoc, IconExternal } from '../icons';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import styles from './DocumentList.module.css';

const DOWNLOADED: StatusMeta = { label: 'Scaricato', tone: 'green', shape: 'ok' };
const UNAVAILABLE: StatusMeta = { label: 'Non accessibile', tone: 'gray', shape: 'none' };

/** Documenti di gara: nome, stato e, se non accessibili, link alla piattaforma dell'ente. */
export function DocumentList({ documents }: { documents: TenderDocument[] }) {
  return (
    <ul className={styles.docs}>
      {documents.map((d) => {
        const unavailable = d.status === 'unavailable';
        return (
          <li key={d.name} className={styles.doc}>
            <IconDoc />
            <span className={`${styles.name} data`}>{d.name}</span>
            <StatusBadge status={unavailable ? UNAVAILABLE : DOWNLOADED} />
            {unavailable && (
              <a className="ext" href={d.url} target="_blank" rel="noopener noreferrer">
                Piattaforma dell’ente
                <IconExternal />
                <span className="sr"> (si apre in una nuova scheda)</span>
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
