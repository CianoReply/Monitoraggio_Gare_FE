// Storico decisioni: esiti, filtri, ordinamento e timeline — HANDOFF.md §8.4.
import type { DecisionStatus, Tender } from '../api/types';
import { daysBetween } from './dates';
import { formatDate } from './format';
import { deriveReportStatus, reviewedFields } from './report';
import type { StatusMeta } from './urgency';

export interface DecisionMeta extends StatusMeta {
  description: string;
}

/** Esiti, nell'ordine del menu "Contrassegna decisione". */
export const DECISION_META: Record<DecisionStatus, DecisionMeta> = {
  discarded: { label: 'Scartata', tone: 'gray', shape: 'x', description: 'Non partecipiamo' },
  monitored: { label: 'Monitorata', tone: 'amber', shape: 'clock', description: 'Seguiamo l’esito senza investire' },
  deepened: { label: 'Approfondita', tone: 'blue', shape: 'pending', description: 'Analisi di dettaglio in corso o conclusa' },
  candidate: { label: 'Candidata', tone: 'green', shape: 'ok', description: 'Prepariamo l’offerta' },
};

export const DECISION_ORDER: DecisionStatus[] = ['discarded', 'monitored', 'deepened', 'candidate'];

// ---- Filtri

export interface HistoryFilters {
  period: 'all' | '30' | '90';
  outcome: 'all' | DecisionStatus;
  buyer: string; // 'all' o nome dell'ente
  cpv: 'all' | '72' | '48' | '302' | '324' | '642';
  value: 'all' | 'lt' | 'mid' | 'gt';
  score: 'all' | '4' | '3' | '2';
}

export type HistoryFilterKey = keyof HistoryFilters;

export const DEFAULT_HISTORY_FILTERS: HistoryFilters = {
  period: 'all',
  outcome: 'all',
  buyer: 'all',
  cpv: 'all',
  value: 'all',
  score: 'all',
};

export interface SelectOption {
  value: string;
  label: string;
}

export const HISTORY_OPTIONS: Record<Exclude<HistoryFilterKey, 'buyer'>, SelectOption[]> = {
  period: [
    { value: 'all', label: 'Tutto' },
    { value: '30', label: 'Ultimi 30 giorni' },
    { value: '90', label: 'Ultimi 90 giorni' },
  ],
  outcome: [{ value: 'all', label: 'Tutti' }, ...DECISION_ORDER.map((s) => ({ value: s, label: DECISION_META[s].label }))],
  cpv: [
    { value: 'all', label: 'Tutti' },
    { value: '72', label: '72 · Servizi IT' },
    { value: '48', label: '48 · Software' },
    { value: '302', label: '302 · Hardware' },
    { value: '324', label: '324 · Reti e AV' },
    { value: '642', label: '642 · Telecomunicazioni' },
  ],
  value: [
    { value: 'all', label: 'Tutti' },
    { value: 'lt', label: 'Fino a € 250.000' },
    { value: 'mid', label: '€ 250.000 – 1 M' },
    { value: 'gt', label: 'Oltre € 1 M' },
  ],
  score: [
    { value: 'all', label: 'Tutti' },
    { value: '4', label: '4–5' },
    { value: '3', label: '3' },
    { value: '2', label: '1–2' },
  ],
};

/** Opzioni "Ente": Tutti + enti presenti nello storico, in ordine alfabetico. */
export function buyerOptions(decided: Tender[]): SelectOption[] {
  const names = [...new Set(decided.map((t) => t.buyer_name))].sort((a, b) => a.localeCompare(b, 'it'));
  return [{ value: 'all', label: 'Tutti' }, ...names.map((n) => ({ value: n, label: n }))];
}

export function hasActiveHistoryFilters(f: HistoryFilters): boolean {
  return (Object.keys(f) as HistoryFilterKey[]).some((k) => f[k] !== 'all');
}

function matches(t: Tender, f: HistoryFilters, today: string): boolean {
  const d = t.decision;
  if (!d) return false;
  if (f.period !== 'all' && daysBetween(d.decided_at, today) > Number(f.period)) return false;
  if (f.outcome !== 'all' && d.status !== f.outcome) return false;
  if (f.buyer !== 'all' && t.buyer_name !== f.buyer) return false;
  if (f.cpv !== 'all' && !t.cpv_codes.some((c) => c.startsWith(f.cpv))) return false;
  const v = t.estimated_value;
  if (f.value !== 'all' && v === null) return false; // senza importo: esclusa dai filtri per importo
  if (v !== null && f.value === 'lt' && v > 250_000) return false;
  if (v !== null && f.value === 'mid' && (v <= 250_000 || v > 1_000_000)) return false;
  if (v !== null && f.value === 'gt' && v <= 1_000_000) return false;
  const s = t.relevance_score;
  if (f.score === '4' && s < 4) return false;
  if (f.score === '3' && s !== 3) return false;
  if (f.score === '2' && s > 2) return false;
  return true;
}

/** Applica i 6 filtri combinati e ordina per data di decisione decrescente. */
export function filterHistory(tenders: Tender[], f: HistoryFilters, today: string): Tender[] {
  return tenders
    .filter((t) => matches(t, f, today))
    .sort((a, b) => (a.decision!.decided_at < b.decision!.decided_at ? 1 : a.decision!.decided_at > b.decision!.decided_at ? -1 : 0));
}

// ---- Query string (/storico?esito=candidate&…)

const PARAM_NAMES: Record<HistoryFilterKey, string> = {
  period: 'periodo',
  outcome: 'esito',
  buyer: 'ente',
  cpv: 'cpv',
  value: 'importo',
  score: 'punteggio',
};

function allowed(key: Exclude<HistoryFilterKey, 'buyer'>, v: string): boolean {
  return HISTORY_OPTIONS[key].some((o) => o.value === v);
}

export function historyFiltersFromParams(params: URLSearchParams): HistoryFilters {
  const out: HistoryFilters = { ...DEFAULT_HISTORY_FILTERS };
  for (const key of Object.keys(PARAM_NAMES) as HistoryFilterKey[]) {
    const v = params.get(PARAM_NAMES[key]);
    if (!v) continue;
    if (key === 'buyer') out.buyer = v;
    else if (allowed(key, v)) (out as unknown as Record<string, string>)[key] = v;
  }
  return out;
}

export function historyFiltersToParams(f: HistoryFilters): URLSearchParams {
  const p = new URLSearchParams();
  for (const key of Object.keys(PARAM_NAMES) as HistoryFilterKey[]) {
    if (f[key] !== 'all') p.set(PARAM_NAMES[key], f[key]);
  }
  return p;
}

// ---- Timeline (4 passi)

export type TimelineStepKind = 'done' | 'skip' | 'final';

export interface TimelineStep {
  label: string;
  date: string; // già formattata, "" se assente
  meta: string;
  kind: TimelineStepKind;
}

export function timelineSteps(t: Tender): TimelineStep[] {
  const d = t.decision!;
  const steps: TimelineStep[] = [
    { label: 'Pubblicazione su TED', date: formatDate(t.publication_date), meta: `n. ${t.publication_number}`, kind: 'done' },
  ];

  steps.push(
    t.watched_at
      ? { label: 'Aggiunta in osservazione', date: formatDate(t.watched_at), meta: '', kind: 'done' }
      : { label: 'Non aggiunta in osservazione', date: '', meta: 'Decisione presa dal resoconto giornaliero', kind: 'skip' },
  );

  if (!t.report) {
    steps.push({ label: 'Verifica report', date: '', meta: 'Report non disponibile', kind: 'skip' });
  } else {
    const reviewed = reviewedFields(t.report.fields);
    const last = reviewed[0];
    if (deriveReportStatus(t.report) === 'verified' && last) {
      steps.push({ label: 'Report verificato', date: formatDate(last.reviewed_at!), meta: `da ${last.reviewer}`, kind: 'done' });
    } else {
      steps.push({
        label: 'Verifica report in corso',
        date: last ? formatDate(last.reviewed_at!) : '',
        meta: `${reviewed.length} di ${t.report.fields.length} campi verificati`,
        kind: 'skip',
      });
    }
  }

  steps.push({
    label: `Decisione: ${DECISION_META[d.status].label}`,
    date: formatDate(d.decided_at),
    meta: `da ${d.decided_by}`,
    kind: 'final',
  });
  return steps;
}

/** Motivazione tra virgolette, oppure il testo di assenza. */
export function reasonText(reason: string): { text: string; missing: boolean } {
  return reason ? { text: `“${reason}”`, missing: false } : { text: 'Nessuna motivazione registrata', missing: true };
}

/** Registra una decisione (data oggi, utente corrente). */
export function applyDecision(t: Tender, status: DecisionStatus, reason: string, user: string, today: string): Tender {
  return { ...t, decision: { status, reason, decided_at: today, decided_by: user } };
}
