import { useState } from 'react';
import { fetchDocumentFile, saveBlob } from '../../api/documents';
import type { TenderDocument } from '../../api/types';
import type { StatusMeta } from '../../domain/urgency';
import { IconDoc, IconDownload, IconExternal } from '../icons';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import { useToast } from '../Toast/toastContext';
import styles from './DocumentList.module.css';

const DOWNLOADED: StatusMeta = { label: 'Scaricato', tone: 'green', shape: 'ok' };
const UNAVAILABLE: StatusMeta = { label: 'Non accessibile', tone: 'gray', shape: 'none' };

/** Documenti di gara: nome, stato, file scaricato (se c'è) o link alla pagina dell'ente. */
export function DocumentList({ documents }: { documents: TenderDocument[] }) {
  const toast = useToast();
  const [opening, setOpening] = useState<string | null>(null);

  const open = async (d: TenderDocument) => {
    if (!d.file_url || opening) return;
    setOpening(d.name);
    try {
      const file = await fetchDocumentFile(d.file_url, d.name);
      if (file.ok) saveBlob(file.blob, file.name);
      else toast(file.message);
    } finally {
      setOpening(null);
    }
  };

  return (
    <ul className={styles.docs}>
      {documents.map((d, i) => {
        const unavailable = d.status === 'unavailable';
        const busy = opening === d.name;
        return (
          <li key={`${i}-${d.name}`} className={styles.doc}>
            <IconDoc />
            <span className={`${styles.name} data`}>{d.name}</span>
            <StatusBadge status={unavailable ? UNAVAILABLE : DOWNLOADED} />
            {d.file_url ? (
              <button type="button" className="btn-s" onClick={() => open(d)} aria-label={busy ? `Apertura di ${d.name}` : `Apri ${d.name}`} aria-busy={busy} disabled={opening !== null && !busy}>
                {busy ? <span className={styles.spinner} aria-hidden="true" /> : <IconDownload size={15} />}
                {busy ? 'Apertura…' : 'Apri'}
              </button>
            ) : (
              d.url && (
                <a className="ext" href={d.url} target="_blank" rel="noopener noreferrer">
                  {unavailable ? 'Piattaforma dell’ente' : 'Link al documento'}
                  <IconExternal />
                  <span className="sr"> (si apre in una nuova scheda)</span>
                </a>
              )
            )}
          </li>
        );
      })}
    </ul>
  );
}
