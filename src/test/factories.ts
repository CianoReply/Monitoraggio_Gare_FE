// Costruttori di dati per i test del dominio.
import type { Report, ReportField, Tender } from '../api/types';

export const TODAY = '2026-10-13';

const FIELD_DEFS: [ReportField['group'], string][] = [
  ['key_info', 'Scadenza offerte'],
  ['key_info', 'Scadenza chiarimenti'],
  ['key_info', 'Sopralluogo'],
  ['key_info', 'Importo a base d’asta'],
  ['key_info', 'Durata del contratto'],
  ['key_info', 'Criterio di aggiudicazione'],
  ['requirements', 'ISO 9001'],
  ['requirements', 'ISO 27001'],
  ['requirements', 'Fatturato minimo'],
  ['requirements', 'Referenze'],
  ['requirements', 'Requisiti di qualificazione'],
];

/** Report con 11 campi; `verified` = indici dei campi già verificati (o 'all'). */
export function makeReport(verified: number[] | 'all' = [], reviewer = 'L. Gatti', reviewedAt = TODAY): Report {
  return {
    summary: 'Sintesi di prova.',
    fields: FIELD_DEFS.map(([group, label], i) => {
      const ok = verified === 'all' || verified.includes(i);
      return {
        id: `f${String(i + 1).padStart(2, '0')}`,
        group,
        label,
        value: `Valore ${i + 1}`,
        source_doc: 'Disciplinare di gara.pdf',
        source_page: i + 1,
        verification_status: ok ? 'verified' : 'to_review',
        reviewer: ok ? reviewer : null,
        reviewed_at: ok ? reviewedAt : null,
      };
    }),
  };
}

export function makeTender(overrides: Partial<Tender> = {}): Tender {
  return {
    id: 't00',
    publication_number: '600000-2026',
    title: 'Gara di prova',
    buyer_name: 'Comune di Prova',
    cpv_codes: ['72000000'],
    estimated_value: 500_000,
    publication_date: TODAY,
    submission_deadline: '2026-10-30T12:00',
    relevance_score: 3,
    report_status: 'absent',
    watch_status: 'none',
    watched_at: null,
    decision: null,
    documents: [],
    report: null,
    ...overrides,
  };
}
