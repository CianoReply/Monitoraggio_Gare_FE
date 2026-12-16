import { describe, expect, it } from 'vitest';
import { makeReport, makeTender, TODAY } from '../test/factories';
import { digestCounts, filterToday, latestFilterLabel, latestPublicationDay, todayFilterCounts, todayFilterLabel } from './today';

const tenders = [
  makeTender({ id: 'a', relevance_score: 5, submission_deadline: '2026-10-25T12:00', report: makeReport([0, 3]) }),
  makeTender({ id: 'b', relevance_score: 3, submission_deadline: '2026-10-16T13:00' }),
  makeTender({ id: 'c', relevance_score: 4, submission_deadline: '2026-11-07T12:00', report: makeReport('all') }),
  makeTender({ id: 'd', relevance_score: 2, submission_deadline: '2026-10-19T12:00', publication_date: '2026-10-02' }),
  makeTender({ id: 'e', relevance_score: 4, submission_deadline: '2026-10-31T12:00', report: makeReport([0]), watch_status: 'watching', watched_at: TODAY }),
  makeTender({ id: 'f', relevance_score: 1, submission_deadline: '2026-11-03T12:00', publication_date: '2026-09-30' }),
];

const ids = (list: { id: string }[]) => list.map((t) => t.id);

describe('filtri di Tutte (§8.1, D70)', () => {
  it('Tutte', () => expect(ids(filterToday(tenders, 'all', TODAY))).toEqual(['a', 'b', 'c', 'd', 'e', 'f']));
  it('Rilevanti: punteggio ≥ 4', () => expect(ids(filterToday(tenders, 'relevant', TODAY))).toEqual(['a', 'c', 'e']));
  it('Ultime pubblicate: il giorno TED più recente', () =>
    expect(ids(filterToday(tenders, 'latest', TODAY))).toEqual(['a', 'b', 'c', 'e']));
  it('In scadenza: 0–7 giorni', () => expect(ids(filterToday(tenders, 'deadline', TODAY))).toEqual(['b', 'd']));
  it('Da verificare: report da verificare', () => expect(ids(filterToday(tenders, 'review', TODAY))).toEqual(['a', 'e']));

  it('una gara scaduta non è "in scadenza"', () => {
    const t = makeTender({ submission_deadline: '2026-10-12T12:00' });
    expect(filterToday([t], 'deadline', TODAY)).toEqual([]);
  });

  it('l’ora nella data di pubblicazione non cambia il filtro', () => {
    const t = makeTender({ publication_date: `${TODAY}T08:30` });
    expect(filterToday([t], 'latest', TODAY)).toHaveLength(1);
  });

  it('Ultime pubblicate: il giorno TED più recente in lista, anche se non è oggi', () => {
    const older = [makeTender({ id: 'x', publication_date: '2026-10-12' }), makeTender({ id: 'y', publication_date: '2026-10-09' })];
    expect(ids(filterToday(older, 'latest', TODAY))).toEqual(['x']);
    expect(latestPublicationDay(older)).toBe('2026-10-12');
    expect(latestPublicationDay([])).toBeNull();
    expect(latestFilterLabel(TODAY, TODAY)).toBe('Pubblicate oggi');
    expect(latestFilterLabel('2026-10-12', TODAY)).toBe('Pubblicate ieri');
    expect(latestFilterLabel('2026-10-09', TODAY)).toBe('Pubblicate il 9 ott');
    expect(latestFilterLabel(null, TODAY)).toBe('Ultime pubblicate');
  });

  it('conteggi dei chip e frase di riepilogo', () => {
    expect(todayFilterCounts(tenders, TODAY)).toEqual({ all: 6, relevant: 3, latest: 4, deadline: 2, review: 2 });
    expect(digestCounts(tenders, TODAY)).toEqual({ total: 6, relevant: 3, expiring: 2 });
  });

  it('etichetta del filtro per il messaggio di filtro vuoto', () => {
    expect(todayFilterLabel('deadline')).toBe('In scadenza');
  });
});
