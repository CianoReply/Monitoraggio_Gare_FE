import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useParams } from 'react-router-dom';
import { useSetDecision, useUpdateReportField } from '../../api/mutations';
import { useTender } from '../../api/queries';
import type { Tender } from '../../api/types';
import { useDetailNavigation } from '../../app/useDetailNavigation';
import { useTenderActions } from '../../app/useTenderActions';
import { useToday } from '../../app/useToday';
import { formatDate, formatDeadlineDateTime, formatEuro } from '../../domain/format';
import { DECISION_META } from '../../domain/history';
import { deriveReportStatus, documentCountLabel, fieldsByGroup, REPORT_STATUS_META, verifiedCountLabel } from '../../domain/report';
import { isActiveWatch } from '../../domain/watchlist';
import { DecisionMenu } from '../DecisionMenu/DecisionMenu';
import { DocumentList } from '../DocumentList/DocumentList';
import { DocumentsDownload } from '../DocumentList/DocumentsDownload';
import { IconBuilding, IconClose, IconExternal, IconEye, IconShare } from '../icons';
import { ReportFooter } from '../ReportFooter/ReportFooter';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import { useToast } from '../Toast/toastContext';
import { TedFact, VerificationField } from '../VerificationField/VerificationField';
import styles from './TenderDetailPanel.module.css';
import { useDialogFocus } from './useDialogFocus';

/** Rotta "…/gara/:id": pannello laterale sopra la lista corrente. */
export function TenderDetailPanel() {
  const { id } = useParams();
  const { data, isError } = useTender(id);
  const { close } = useDetailNavigation();

  // Gara inesistente: si torna alla lista sottostante.
  useEffect(() => {
    if (isError && !data) close();
  }, [isError, data, close]);

  if (!data) return null;
  return createPortal(<PanelDialog tender={data} onClose={close} />, document.body);
}

function PanelDialog({ tender: t, onClose }: { tender: Tender; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useDialogFocus(panel, onClose);

  const today = useToday();
  const location = useLocation();
  const toast = useToast();
  const actions = useTenderActions();
  const setDecision = useSetDecision();
  const updateField = useUpdateReportField();

  const watched = isActiveWatch(t, today);
  const report = t.report;
  const keyFields = fieldsByGroup(report, 'key_info');
  const reqFields = fieldsByGroup(report, 'requirements');
  const tedUrl = `https://ted.europa.eu/it/notice/-/detail/${t.publication_number}`;
  const d = t.decision;

  const share = async () => {
    const url = `${window.location.origin}${location.pathname}${location.search}`;
    try {
      await navigator.clipboard?.writeText(url);
    } catch {
      // Appunti non disponibili (permessi o contesto non sicuro): il messaggio resta quello del prototipo.
    }
    toast('Link alla gara copiato negli appunti');
  };

  const confirm = (fieldId: string) => updateField.mutate({ id: t.id, fieldId, update: { verification_status: 'verified' } });
  const correct = (fieldId: string, value: string) => {
    updateField.mutate({ id: t.id, fieldId, update: { value, verification_status: 'verified' } });
    toast('Correzione salvata');
  };

  return (
    <>
      <button type="button" className={styles.scrim} aria-label="Chiudi dettaglio" tabIndex={-1} onClick={onClose} />
      <div ref={panel} className={styles.panel} role="dialog" aria-modal="true" aria-labelledby="detail-title" tabIndex={-1}>
        <header className={styles.head}>
          <div className={styles.top}>
            <p className={styles.buyer}>
              <IconBuilding size={15} />
              {t.buyer_name}
            </p>
            <button type="button" className="icon-btn" aria-label="Chiudi dettaglio" onClick={onClose}>
              <IconClose />
            </button>
          </div>
          <h2 id="detail-title" className={styles.title}>
            {t.title}
          </h2>
          <div className={styles.meta}>
            <span>
              N. TED <span className="data">{t.publication_number}</span>
            </span>
            <span>
              CPV <span className="data">{t.cpv_codes.join(', ')}</span>
            </span>
            <span>
              Pubblicata il <span className="data">{formatDate(t.publication_date)}</span>
            </span>
            <a className="ext" href={tedUrl} target="_blank" rel="noopener noreferrer">
              Apri su TED
              <IconExternal />
              <span className="sr"> (si apre in una nuova scheda)</span>
            </a>
          </div>
          <div className={styles.actions}>
            <button type="button" className="btn btn-ghost" aria-pressed={watched} onClick={() => actions.toggleWatch(t)}>
              <IconEye />
              {watched ? 'In osservazione' : 'Tieni d’occhio'}
            </button>
            <DecisionMenu
              current={d?.status ?? null}
              onPick={(status) => {
                setDecision.mutate({ id: t.id, status });
                toast(`Decisione registrata: ${DECISION_META[status].label} · visibile in Storico decisioni`);
              }}
            />
            <button type="button" className="btn btn-ghost" onClick={share}>
              <IconShare />
              Condividi
            </button>
          </div>
          {d && (
            <p className={styles.decision}>
              <StatusBadge status={DECISION_META[d.status]} />
              <span>
                Decisa il {formatDate(d.decided_at)} da {d.decided_by}
                {d.reason ? ` — ${d.reason}` : ''}
              </span>
            </p>
          )}
        </header>

        <div className={styles.body}>
          <section className={styles.sec} aria-labelledby="h-sintesi">
            <div className={styles.secHead}>
              <h3 id="h-sintesi">Sintesi esecutiva</h3>
              <StatusBadge status={REPORT_STATUS_META[deriveReportStatus(report)]} />
            </div>
            {report ? (
              <p className={styles.summary}>{report.summary}</p>
            ) : (
              <p className={`${styles.summary} ${styles.summaryEmpty}`}>
                Report non ancora disponibile: i documenti di gara non sono stati scaricati, quindi la sintesi e i requisiti verranno generati appena accessibili. Qui sotto trovi i dati principali dell’avviso TED.
              </p>
            )}
          </section>

          <section className={styles.sec} aria-labelledby="h-info">
            <div className={styles.secHead}>
              <h3 id="h-info">Informazioni chiave</h3>
              <span className={`${styles.count} data`}>{report ? verifiedCountLabel(keyFields) : 'dati TED'}</span>
            </div>
            {report ? (
              <div className={styles.fields}>
                {keyFields.map((f) => (
                  <VerificationField key={f.id} field={f} idPrefix={t.id} onConfirm={() => confirm(f.id)} onCorrect={(v) => correct(f.id, v)} />
                ))}
              </div>
            ) : (
              <div className={styles.tedFacts}>
                <TedFact label="Scadenza offerte" value={formatDeadlineDateTime(t.submission_deadline)} source="Fonte: avviso TED" />
                <TedFact label="Importo stimato" value={formatEuro(t.estimated_value)} source="Fonte: avviso TED" />
                <TedFact label="Rilevanza" value={`${t.relevance_score}/5`} source="Calcolata su CPV e oggetto" />
              </div>
            )}
          </section>

          {report && (
            <section className={styles.sec} aria-labelledby="h-req">
              <div className={styles.secHead}>
                <h3 id="h-req">Requisiti e certificazioni</h3>
                <span className={`${styles.count} data`}>{verifiedCountLabel(reqFields)}</span>
              </div>
              <div className={styles.fields}>
                {reqFields.map((f) => (
                  <VerificationField key={f.id} field={f} idPrefix={t.id} onConfirm={() => confirm(f.id)} onCorrect={(v) => correct(f.id, v)} />
                ))}
              </div>
            </section>
          )}

          <section className={styles.sec} aria-labelledby="h-docs">
            <div className={styles.secHead}>
              <h3 id="h-docs">Documenti di gara</h3>
              <span className={`${styles.count} data`}>{documentCountLabel(t.documents)}</span>
            </div>
            <DocumentsDownload key={t.id} tenderId={t.id} />
            <DocumentList documents={t.documents} />
          </section>
        </div>

        <ReportFooter report={report} />
      </div>
    </>
  );
}
