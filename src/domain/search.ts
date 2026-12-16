// Ricerca globale — HANDOFF.md §8.6.
import type { Tender } from '../api/types';
import { daysLeft } from './dates';
import { deriveReportStatus, REPORT_STATUS_META } from './report';
import { DECISION_META } from './history';
import { isActiveWatch } from './watchlist';

/** Minuscolo e senza accenti. */
export function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function tokenize(query: string): string[] {
  return normalize(query.trim()).split(/\s+/).filter(Boolean);
}

/** Sezione in cui si trova la gara: "Storico · {esito}", "In osservazione", "Aperta" o "Archivio" (scaduta). */
export function sectionLabel(t: Tender, today: string): string {
  if (t.decision) return `Storico · ${DECISION_META[t.decision.status].label}`;
  if (isActiveWatch(t, today)) return 'In osservazione';
  if (daysLeft(t.submission_deadline, today) >= 0) return 'Aperta';
  return 'Archivio';
}

/** Testo su cui si cerca: titolo, ente, CPV, numero TED, sezione, etichetta dello stato report. */
export function searchHaystack(t: Tender, today: string): string {
  return normalize(
    [
      t.title,
      t.buyer_name,
      t.cpv_codes.join(' '),
      t.publication_number,
      sectionLabel(t, today),
      REPORT_STATUS_META[deriveReportStatus(t.report)].label,
    ].join(' '),
  );
}

/** Tutte le parole della query devono comparire nel testo della gara. */
export function searchTenders(tenders: Tender[], query: string, today: string): Tender[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];
  return tenders.filter((t) => {
    const hay = searchHaystack(t, today);
    return tokens.every((k) => hay.includes(k));
  });
}

/** Messaggio di nessun risultato. */
export function noResultsMessage(query: string): string {
  return `Nessuna gara trovata per ‘${query.trim()}’. Prova a rimuovere un filtro.`;
}
