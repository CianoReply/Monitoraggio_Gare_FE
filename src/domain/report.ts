// Stato del report e campi di verifica — HANDOFF.md §7.3, §8.5.
import type { Report, ReportField, ReportFieldUpdate, ReportStatus } from '../api/types';
import { formatDate } from './format';
import type { StatusMeta } from './urgency';

export const REPORT_STATUS_META: Record<ReportStatus, StatusMeta> = {
  absent: { label: 'Report assente', tone: 'gray', shape: 'none' },
  to_review: { label: 'Report da verificare', tone: 'amber', shape: 'pending' },
  verified: { label: 'Report verificato', tone: 'green', shape: 'ok' },
};

export const VERIFICATION_META: Record<ReportField['verification_status'], StatusMeta> = {
  to_review: { label: 'Da verificare', tone: 'amber', shape: 'pending' },
  verified: { label: 'Verificato', tone: 'green', shape: 'ok' },
};

/** Nessun report → assente; tutti i campi verificati → verificato; altrimenti da verificare. */
export function deriveReportStatus(report: Report | null): ReportStatus {
  if (!report) return 'absent';
  return report.fields.every((f) => f.verification_status === 'verified') ? 'verified' : 'to_review';
}

export function verifiedCount(fields: ReportField[]): number {
  return fields.filter((f) => f.verification_status === 'verified').length;
}

/** "N/M verificati" */
export function verifiedCountLabel(fields: ReportField[]): string {
  return `${verifiedCount(fields)}/${fields.length} verificati`;
}

export function fieldsByGroup(report: Report | null, group: ReportField['group']): ReportField[] {
  return report ? report.fields.filter((f) => f.group === group) : [];
}

/** Campi verificati con revisore, dal più recente. */
export function reviewedFields(fields: ReportField[]): ReportField[] {
  return fields
    .filter((f) => f.verification_status === 'verified' && f.reviewer && f.reviewed_at)
    .sort((a, b) => (a.reviewed_at! < b.reviewed_at! ? 1 : a.reviewed_at! > b.reviewed_at! ? -1 : 0));
}

/** Testo del ReportFooter (§8.5, punto 5). */
export function reportFooterText(report: Report | null): string {
  if (!report) return 'Report IA non ancora generato: i dati mostrati provengono dall’avviso TED.';
  const reviewed = reviewedFields(report.fields);
  if (reviewed.length === 0) return 'Contenuto generato con IA — non ancora revisionato';
  const last = reviewed[0];
  const base = `Contenuto generato con IA — revisionato da ${last.reviewer}, ${formatDate(last.reviewed_at!)}`;
  const total = report.fields.length;
  return reviewed.length < total ? `${base} · ${reviewed.length} di ${total} campi verificati` : base;
}

/** "Verificato da {nome} · {data}" oppure "Corretto da {nome} · {data}"; null se non revisionato. */
export function reviewLine(field: ReportField): string | null {
  if (!field.reviewer || !field.reviewed_at) return null;
  return `${field.corrected ? 'Corretto da' : 'Verificato da'} ${field.reviewer} · ${formatDate(field.reviewed_at)}`;
}

/** Fonte del campo: "{documento} · p. {pagina}"; solo il documento se la pagina manca. */
export function fieldSource(field: ReportField): string {
  return field.source_page === null ? field.source_doc : `${field.source_doc} · p. ${field.source_page}`;
}

/** Campi il cui valore è una data o un importo: mostrati in Ubuntu. */
const DATA_FIELD_LABELS = new Set(['Scadenza offerte', 'Scadenza chiarimenti', 'Importo a base d’asta']);

export function isDataField(field: ReportField): boolean {
  return DATA_FIELD_LABELS.has(field.label);
}

/**
 * Applica una conferma o una correzione a un campo (usata sia dall'aggiornamento
 * ottimistico sia dal mock). Revisore = utente corrente, data = oggi.
 */
export function applyFieldUpdate(
  report: Report,
  fieldId: string,
  update: ReportFieldUpdate,
  reviewer: string,
  today: string,
): Report {
  return {
    ...report,
    fields: report.fields.map((f) => {
      if (f.id !== fieldId) return f;
      const corrected = 'value' in update;
      return {
        ...f,
        value: corrected ? update.value : f.value,
        verification_status: 'verified',
        reviewer,
        reviewed_at: today,
        corrected: corrected || f.corrected === true,
      };
    }),
  };
}

/** Applica conferma/correzione a una gara e ricalcola lo stato del report. */
export function applyFieldUpdateToTender<T extends { report: Report | null; report_status: ReportStatus }>(
  t: T,
  fieldId: string,
  update: ReportFieldUpdate,
  reviewer: string,
  today: string,
): T {
  if (!t.report) return t;
  const report = applyFieldUpdate(t.report, fieldId, update, reviewer, today);
  return { ...t, report, report_status: deriveReportStatus(report) };
}

/** Documenti di gara: "N/M scaricati". */
export function documentCountLabel(docs: { status: 'downloaded' | 'unavailable' }[]): string {
  return `${docs.filter((d) => d.status === 'downloaded').length}/${docs.length} scaricati`;
}
