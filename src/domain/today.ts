// Tab "Tutte" (gare non scadute): filtri rapidi e frase di riepilogo — HANDOFF.md §8.1, DECISIONS D70.
import type { Tender } from '../api/types';
import { addDays, daysLeft } from './dates';
import { MONTHS_SHORT } from './format';
import { deriveReportStatus } from './report';
import { isRelevant } from './urgency';

export type TodayFilterId = 'all' | 'relevant' | 'latest' | 'deadline' | 'review';

export interface TodayFilterDef {
  id: TodayFilterId;
  label: string;
  test: (t: Tender, ctx: FilterContext) => boolean;
}

/** `latest`: giorno TED più recente tra le gare in lista. Il backend elabora i bandi del giorno prima, quindi non coincide con oggi. */
interface FilterContext {
  today: string;
  latest: string | null;
}

function context(tenders: Tender[], today: string): FilterContext {
  const days = tenders.map((t) => t.publication_date.slice(0, 10));
  return { today, latest: days.length ? days.reduce((a, b) => (b > a ? b : a)) : null };
}

/** Giorno TED delle "Ultime pubblicate", per il testo d'aiuto del filtro. */
export function latestPublicationDay(tenders: Tender[]): string | null {
  return context(tenders, '').latest;
}

export const TODAY_FILTERS: TodayFilterDef[] = [
  { id: 'all', label: 'Tutte', test: () => true },
  { id: 'relevant', label: 'Rilevanti', test: (t) => isRelevant(t.relevance_score) },
  { id: 'latest', label: 'Ultime pubblicate', test: (t, { latest }) => t.publication_date.slice(0, 10) === latest },
  {
    id: 'deadline',
    label: 'In scadenza',
    test: (t, { today }) => {
      const d = daysLeft(t.submission_deadline, today);
      return d >= 0 && d <= 7;
    },
  },
  { id: 'review', label: 'Da verificare', test: (t) => deriveReportStatus(t.report) === 'to_review' },
];

export function isTodayFilterId(v: string | null): v is TodayFilterId {
  return TODAY_FILTERS.some((f) => f.id === v);
}

function def(id: TodayFilterId): TodayFilterDef {
  return TODAY_FILTERS.find((f) => f.id === id)!;
}

export function todayFilterLabel(id: TodayFilterId): string {
  return def(id).label;
}

/** Etichetta del chip "Ultime pubblicate" con il giorno TED: "Pubblicate oggi", "ieri" o "il 15 dic". */
export function latestFilterLabel(latest: string | null, today: string): string {
  if (latest === null) return def('latest').label;
  if (latest === today) return 'Pubblicate oggi';
  if (latest === addDays(today, -1)) return 'Pubblicate ieri';
  return `Pubblicate il ${Number(latest.slice(8, 10))} ${MONTHS_SHORT[Number(latest.slice(5, 7)) - 1]}`;
}

export function filterToday(tenders: Tender[], id: TodayFilterId, today: string): Tender[] {
  const f = def(id);
  const ctx = context(tenders, today);
  return tenders.filter((t) => f.test(t, ctx));
}

export function todayFilterCounts(tenders: Tender[], today: string): Record<TodayFilterId, number> {
  const out = {} as Record<TodayFilterId, number>;
  const ctx = context(tenders, today);
  for (const f of TODAY_FILTERS) out[f.id] = tenders.filter((t) => f.test(t, ctx)).length;
  return out;
}

/** I numeri della frase "Ci sono N gare aperte, di cui X rilevanti e Y in scadenza entro 7 giorni." */
export function digestCounts(tenders: Tender[], today: string): { total: number; relevant: number; expiring: number } {
  const c = todayFilterCounts(tenders, today);
  return { total: tenders.length, relevant: c.relevant, expiring: c.deadline };
}
