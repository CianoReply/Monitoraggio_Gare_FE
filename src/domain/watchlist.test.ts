import { describe, expect, it } from 'vitest';
import { makeReport, makeTender, TODAY } from '../test/factories';
import {
  applyWatchFilters,
  groupLanes,
  isActiveWatch,
  LANE_FILTERED_EMPTY,
  selectActiveWatch,
  toggleMark,
  watchFilterCounts,
  type WatchFilterId,
} from './watchlist';

// Specchio delle gare t07–t10 del prototipo (oggi = 13/10/2026).
const t07 = makeTender({ id: 't07', relevance_score: 5, estimated_value: 3_200_000, submission_deadline: '2026-10-15T13:00', watch_status: 'candidate', report: makeReport('all') });
const t08 = makeTender({ id: 't08', relevance_score: 4, estimated_value: 690_000, submission_deadline: '2026-10-20T12:00', watch_status: 'watching', report: makeReport([0, 3]) });
const t09 = makeTender({ id: 't09', relevance_score: 4, estimated_value: 1_480_000, submission_deadline: '2026-11-12T12:00', watch_status: 'to_deepen', report: makeReport('all') });
const t10 = makeTender({ id: 't10', relevance_score: 3, estimated_value: 210_000, submission_deadline: '2026-11-04T12:00', watch_status: 'watching', report: makeReport([]) });
const watched = [t09, t10, t08, t07];

const ids = (list: { id: string }[]) => list.map((t) => t.id);

describe('appartenenza alla watchlist', () => {
  it('include "Da scartare" ed esclude scadute e stato none', () => {
    const discarded = makeTender({ id: 'x', watch_status: 'discarded' });
    const expired = makeTender({ id: 'y', watch_status: 'watching', submission_deadline: '2026-10-09T12:00' });
    const none = makeTender({ id: 'z' });
    expect(isActiveWatch(discarded, TODAY)).toBe(true);
    expect(isActiveWatch(expired, TODAY)).toBe(false);
    expect(ids(selectActiveWatch([discarded, expired, none, t07], TODAY))).toEqual(['x', 't07']);
  });

  it('una scadenza di oggi è ancora attiva', () => {
    expect(isActiveWatch(makeTender({ watch_status: 'watching', submission_deadline: '2026-10-13T12:00' }), TODAY)).toBe(true);
  });
});

describe('lane della pipeline (§8.2)', () => {
  it('assegna ogni gara alla lane corretta, ordinata per scadenza', () => {
    const lanes = groupLanes(watched, TODAY, false);
    expect(lanes.map((l) => [l.def.id, ids(l.items)])).toEqual([
      ['imminent', ['t07', 't08']],
      ['deepen', ['t09']],
      ['review', ['t10']],
    ]);
  });

  it('il confine dei 7 giorni va in "Scadenza imminente"', () => {
    const seven = makeTender({ id: 's', submission_deadline: '2026-10-20T12:00', report: makeReport('all') });
    const eight = makeTender({ id: 'e', submission_deadline: '2026-10-21T12:00', report: makeReport('all') });
    const [imm, deep] = groupLanes([seven, eight], TODAY, false);
    expect(ids(imm.items)).toEqual(['s']);
    expect(ids(deep.items)).toEqual(['e']);
  });

  it('report assente → "In attesa di verifica"', () => {
    const lanes = groupLanes([makeTender({ id: 'n', report: null })], TODAY, false);
    expect(ids(lanes[2].items)).toEqual(['n']);
  });

  it('messaggi di lane vuota, con e senza filtri', () => {
    const empty = groupLanes([], TODAY, false);
    expect(empty.map((l) => l.emptyMessage)).toEqual([
      'Nessuna scadenza nei prossimi 7 giorni.',
      'Nessuna gara in questa fase.',
      'Tutti i report sono verificati.',
    ]);
    expect(groupLanes([], TODAY, true).every((l) => l.emptyMessage === LANE_FILTERED_EMPTY)).toBe(true);
  });
});

describe('filtri della watchlist (AND)', () => {
  const run = (...f: WatchFilterId[]) => ids(applyWatchFilters(watched, new Set(f), TODAY)).sort();

  it('singoli filtri', () => {
    expect(run('d7')).toEqual(['t07', 't08']);
    expect(run('s4')).toEqual(['t07', 't08', 't09']);
    expect(run('v1')).toEqual(['t07', 't09']);
    expect(run('ver')).toEqual(['t07', 't09']);
    expect(run('rev')).toEqual(['t08', 't10']);
  });

  it('filtri combinati in AND', () => {
    expect(run('s4', 'v1')).toEqual(['t07', 't09']);
    expect(run('d7', 'ver')).toEqual(['t07']);
    expect(run('ver', 'rev')).toEqual([]);
    expect(run()).toEqual(['t07', 't08', 't09', 't10']);
  });

  it('conteggi sull’intera watchlist', () => {
    expect(watchFilterCounts(watched, TODAY)).toEqual({ d7: 2, s4: 3, v1: 2, ver: 2, rev: 2 });
  });
});

describe('contrassegni', () => {
  it('impostano il segmento scelto e ricliccando tornano a watching', () => {
    expect(toggleMark('watching', 'candidate')).toBe('candidate');
    expect(toggleMark('candidate', 'to_deepen')).toBe('to_deepen');
    expect(toggleMark('candidate', 'candidate')).toBe('watching');
    expect(toggleMark('discarded', 'discarded')).toBe('watching');
  });
});
