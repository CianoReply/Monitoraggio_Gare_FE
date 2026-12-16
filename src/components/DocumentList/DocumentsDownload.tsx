import { useEffect, useState } from 'react';
import { ApiError } from '../../api/client';
import { useDownloadDocuments } from '../../api/mutations';
import type { DocumentsDownloadOutcome } from '../../api/types';
import { IconDownload } from '../icons';
import styles from './DocumentList.module.css';
import { linkify } from './linkify';

const TONE: Record<DocumentsDownloadOutcome, string> = {
  downloaded: styles.ok,
  partial: styles.warn,
  not_available: styles.info,
  retry_later: styles.warn,
  not_relevant: styles.info,
};

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 404) return 'La gara non esiste più nel sistema.';
  return 'Non è stato possibile contattare il servizio. Riprova tra poco.';
}

function useElapsed(active: boolean): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!active) return;
    setSeconds(0);
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return seconds;
}

/** Bottone "Scarica allegati" con l'esito del download mostrato com'è arrivato dal backend. */
export function DocumentsDownload({ tenderId }: { tenderId: string }) {
  const download = useDownloadDocuments();
  const pending = download.isPending;
  const seconds = useElapsed(pending);

  return (
    <div className={styles.download}>
      <button
        type="button"
        className={`btn-s ${styles.downloadBtn}`}
        onClick={() => download.mutate(tenderId)}
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? <span className={styles.spinner} aria-hidden="true" /> : <IconDownload size={15} />}
        {pending ? 'Download in corso…' : 'Scarica allegati'}
      </button>
      <div role="status" aria-live="polite" className={styles.statusSlot}>
        {pending && (
          <p className={`${styles.result} ${styles.info}`}>
            Scarico gli allegati dalla piattaforma dell’ente: può richiedere qualche decina di secondi
            <span className={`data ${styles.elapsed}`}> · {seconds} s</span>
          </p>
        )}
        {!pending && download.isSuccess && (
          <p className={`${styles.result} ${TONE[download.data.outcome] ?? styles.info}`} data-outcome={download.data.outcome}>
            {linkify(download.data.message)}
          </p>
        )}
        {!pending && download.isError && <p className={`${styles.result} ${styles.err}`}>{errorMessage(download.error)}</p>}
      </div>
    </div>
  );
}
