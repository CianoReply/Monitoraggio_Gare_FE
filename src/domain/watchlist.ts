// Gare in osservazione: appartenenza, filtri, lane e contrassegni — HANDOFF.md §6, §8.2.
import type { Tender, WatchStatus } from '../api/types';
import { daysLeft } from './dates';
import { deriveReportStatus } from './report';
import type { StatusMeta } from './urgency';

const ACTIVE_WATCH: WatchStatus[] = ['watching', 'to_deepen', 'candidate', 'discarded'];

/** In osservazione = stato attivo ("Da scartare" compreso) e scadenza non passata. */
export function isActiveWatch(tender: Tender, today: string): boolean {
  return ACTIVE_WATCH.includes(tender.watch_status) && daysLeft(tender.submission_deadline, today) >= 0;
}

export function selectActiveWatch(tenders: Tender[], today: string): Tender[] {
  return tenders.filter((t) => isActiveWatch(t, today));
}

// ---- Filtri (chip a selezione multipla, combinati in AND)

export type WatchFilterId = 'd7' | 's4' | 'v1' | 'ver' | 'rev';

export interface WatchFilterDef {
  id: WatchFilterId;
  label: string;
  test: (t: Tender, today: string) => boolean;
}

export const WATCH_FILTERS: WatchFilterDef[] = [
  { id: 'd7', label: 'Scadenza entro 7 giorni', test: (t, today) => daysLeft(t.submission_deadline, today) <= 7 },
  { id: 's4', label: 'Punteggio 4–5', test: (t) => t.relevance_score >= 4 },
  { id: 'v1', label: 'Importo oltre € 1 M', test: (t) => (t.estimated_value ?? 0) >= 1_000_000 },
  { id: 'ver', label: 'Report verificato', test: (t) => deriveReportStatus(t.report) === 'verified' },
  { id: 'rev', label: 'Report da verificare', test: (t) => deriveReportStatus(t.report) !== 'verified' },
];

export function applyWatchFilters(tenders: Tender[], active: ReadonlySet<WatchFilterId>, today: string): Tender[] {
  const defs = WATCH_FILTERS.filter((f) => active.has(f.id));
  return tenders.filter((t) => defs.every((f) => f.test(t, today)));
}

/** Conteggio di ogni chip, calcolato sull'intera watchlist (non sui filtri attivi), come nel prototipo. */
export function watchFilterCounts(tenders: Tender[], today: string): Record<WatchFilterId, number> {
  const out = {} as Record<WatchFilterId, number>;
  for (const f of WATCH_FILTERS) out[f.id] = tenders.filter((t) => f.test(t, today)).length;
  return out;
}

// ---- Lane della pipeline

export type LaneId = 'imminent' | 'deepen' | 'review';

export interface LaneDef extends Pick<StatusMeta, 'tone' | 'shape'> {
  id: LaneId;
  title: string;
  description: string;
  emptyMessage: string;
  test: (t: Tender, today: string) => boolean;
}

export const LANES: LaneDef[] = [
  {
    id: 'imminent',
    title: 'Scadenza imminente',
    description: 'Offerte da presentare entro 7 giorni',
    emptyMessage: 'Nessuna scadenza nei prossimi 7 giorni.',
    tone: 'red',
    shape: 'warn',
    test: (t, today) => daysLeft(t.submission_deadline, today) <= 7,
  },
  {
    id: 'deepen',
    title: 'Da approfondire',
    description: 'Report verificato, valutazione in corso',
    emptyMessage: 'Nessuna gara in questa fase.',
    tone: 'blue',
    shape: 'pending',
    test: (t, today) => daysLeft(t.submission_deadline, today) > 7 && deriveReportStatus(t.report) === 'verified',
  },
  {
    id: 'review',
    title: 'In attesa di verifica',
    description: 'Report da completare o verificare',
    emptyMessage: 'Tutti i report sono verificati.',
    tone: 'amber',
    shape: 'clock',
    test: (t, today) => daysLeft(t.submission_deadline, today) > 7 && deriveReportStatus(t.report) !== 'verified',
  },
];

export const LANE_FILTERED_EMPTY = 'Nessuna gara con i filtri attivi.';

export interface Lane {
  def: LaneDef;
  items: Tender[];
  emptyMessage: string;
}

/** Raggruppa la watchlist (già filtrata) nelle 3 lane, ordinando per scadenza crescente. */
export function groupLanes(tenders: Tender[], today: string, filtersActive: boolean): Lane[] {
  return LANES.map((def) => ({
    def,
    items: tenders
      .filter((t) => def.test(t, today))
      .sort((a, b) => daysLeft(a.submission_deadline, today) - daysLeft(b.submission_deadline, today)),
    emptyMessage: filtersActive ? LANE_FILTERED_EMPTY : def.emptyMessage,
  }));
}

// ---- Contrassegni (WatchMarkControl)

export type WatchMark = Extract<WatchStatus, 'to_deepen' | 'candidate' | 'discarded'>;

export const WATCH_MARKS: { id: WatchMark; label: string }[] = [
  { id: 'to_deepen', label: 'Da approfondire' },
  { id: 'candidate', label: 'Candidata' },
  { id: 'discarded', label: 'Da scartare' },
];

/** Ricliccare il segmento attivo riporta a "watching". */
export function toggleMark(current: WatchStatus, mark: WatchMark): WatchStatus {
  return current === mark ? 'watching' : mark;
}

/**
 * Applica un nuovo stato di osservazione. Aggiungendo una gara non seguita, la data di
 * aggiunta diventa oggi; contrassegnare una gara già seguita non la cambia.
 */
export function applyWatchStatus(t: Tender, status: WatchStatus, today: string): Tender {
  const becomesActive = status !== 'none';
  return {
    ...t,
    watch_status: status,
    watched_at: becomesActive && !isActiveWatch(t, today) ? today : t.watched_at,
  };
}
