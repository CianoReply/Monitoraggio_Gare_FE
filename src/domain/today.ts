// Resoconto di oggi: filtri rapidi e frase di riepilogo — HANDOFF.md §8.1.
import type { Tender } from '../api/types';
import { daysLeft } from './dates';
import { deriveReportStatus } from './report';
import { isRelevant } from './urgency';
import { isActiveWatch } from './watchlist';

export type TodayFilterId = 'all' | 'relevant' | 'fresh' | 'deadline' | 'review';

export interface TodayFilterDef {
  id: TodayFilterId;
  label: string;
  test: (t: Tender, today: string) => boolean;
}

export const TODAY_FILTERS: TodayFilterDef[] = [
  { id: 'all', label: 'Tutte', test: () => true },
  { id: 'relevant', label: 'Rilevanti', test: (t) => isRelevant(t.relevance_score) },
  { id: 'fresh', label: 'Nuove oggi', test: (t, today) => !isActiveWatch(t, today) && !t.decision },
  {
    id: 'deadline',
    label: 'In scadenza',
    test: (t, today) => {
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

export function filterToday(tenders: Tender[], id: TodayFilterId, today: string): Tender[] {
  const f = def(id);
  return tenders.filter((t) => f.test(t, today));
}

export function todayFilterCounts(tenders: Tender[], today: string): Record<TodayFilterId, number> {
  const out = {} as Record<TodayFilterId, number>;
  for (const f of TODAY_FILTERS) out[f.id] = tenders.filter((t) => f.test(t, today)).length;
  return out;
}

/** I tre numeri della frase "Oggi sono uscite N nuove gare, di cui X rilevanti e Y in scadenza entro 7 giorni." */
export function digestCounts(tenders: Tender[], today: string): { total: number; relevant: number; expiring: number } {
  const c = todayFilterCounts(tenders, today);
  return { total: tenders.length, relevant: c.relevant, expiring: c.deadline };
}
