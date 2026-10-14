import { describe, expect, it } from 'vitest';
import { makeReport, makeTender, TODAY } from '../test/factories';
import { digestCounts, filterToday, todayFilterCounts, todayFilterLabel } from './today';

const tenders = [
  makeTender({ id: 'a', relevance_score: 5, submission_deadline: '2026-10-25T12:00', report: makeReport([0, 3]) }),
  makeTender({ id: 'b', relevance_score: 3, submission_deadline: '2026-10-16T13:00' }),
  makeTender({ id: 'c', relevance_score: 4, submission_deadline: '2026-11-07T12:00', report: makeReport('all') }),
  makeTender({ id: 'd', relevance_score: 2, submission_deadline: '2026-10-19T12:00' }),
  makeTender({ id: 'e', relevance_score: 4, submission_deadline: '2026-10-31T12:00', report: makeReport([0]), watch_status: 'watching', watched_at: TODAY }),
  makeTender({ id: 'f', relevance_score: 1, submission_deadline: '2026-11-03T12:00' }),
];

const ids = (list: { id: string }[]) => list.map((t) => t.id);

describe('filtri di Oggi (§8.1)', () => {
  it('Tutte', () => expect(ids(filterToday(tenders, 'all', TODAY))).toEqual(['a', 'b', 'c', 'd', 'e', 'f']));
  it('Rilevanti: punteggio ≥ 4', () => expect(ids(filterToday(tenders, 'relevant', TODAY))).toEqual(['a', 'c', 'e']));
  it('Nuove oggi: non in osservazione e senza decisione', () =>
    expect(ids(filterToday(tenders, 'fresh', TODAY))).toEqual(['a', 'b', 'c', 'd', 'f']));
  it('In scadenza: 0–7 giorni', () => expect(ids(filterToday(tenders, 'deadline', TODAY))).toEqual(['b', 'd']));
  it('Da verificare: report da verificare', () => expect(ids(filterToday(tenders, 'review', TODAY))).toEqual(['a', 'e']));

  it('una gara scaduta non è "in scadenza"', () => {
    const t = makeTender({ submission_deadline: '2026-10-12T12:00' });
    expect(filterToday([t], 'deadline', TODAY)).toEqual([]);
  });

  it('una gara con decisione non è "nuova"', () => {
    const t = makeTender({ decision: { status: 'discarded', reason: '', decided_at: TODAY, decided_by: 'F. Ciano' } });
    expect(filterToday([t], 'fresh', TODAY)).toEqual([]);
  });

  it('conteggi dei chip e frase di riepilogo', () => {
    expect(todayFilterCounts(tenders, TODAY)).toEqual({ all: 6, relevant: 3, fresh: 5, deadline: 2, review: 2 });
    expect(digestCounts(tenders, TODAY)).toEqual({ total: 6, relevant: 3, expiring: 2 });
  });

  it('etichetta del filtro per il messaggio di filtro vuoto', () => {
    expect(todayFilterLabel('deadline')).toBe('In scadenza');
  });
});
