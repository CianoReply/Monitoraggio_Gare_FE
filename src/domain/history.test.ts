import { describe, expect, it } from 'vitest';
import type { Decision } from '../api/types';
import { makeReport, makeTender, TODAY } from '../test/factories';
import {
  buyerOptions,
  DEFAULT_HISTORY_FILTERS,
  filterHistory,
  hasActiveHistoryFilters,
  historyFiltersFromParams,
  historyFiltersToParams,
  reasonText,
  timelineSteps,
  type HistoryFilters,
} from './history';
import { applyFieldUpdate } from './report';

const dec = (status: Decision['status'], decided_at: string, reason = 'Motivo'): Decision => ({
  status,
  reason,
  decided_at,
  decided_by: 'M. Ferri',
});

// Specchio di t09, t11, t12, t13 del prototipo.
const t09 = makeTender({ id: 't09', buyer_name: 'Azienda Ospedaliera San Teodoro', cpv_codes: ['72300000', '48600000'], estimated_value: 1_480_000, relevance_score: 4, decision: dec('deepened', '2026-10-08') });
const t11 = makeTender({ id: 't11', buyer_name: 'Comune di Ripafonda', cpv_codes: ['72253000'], estimated_value: 95_000, relevance_score: 2, decision: dec('discarded', '2026-09-22') });
const t12 = makeTender({ id: 't12', buyer_name: 'Regione Valdora', cpv_codes: ['72413000', '72212000'], estimated_value: 540_000, relevance_score: 3, decision: dec('monitored', '2026-09-15') });
const t13 = makeTender({ id: 't13', buyer_name: 'Autorità Portuale del Mar di Levante', cpv_codes: ['48400000', '72267000'], estimated_value: 1_900_000, relevance_score: 4, decision: dec('candidate', '2026-09-12') });
const undecided = makeTender({ id: 'u' });
const all = [t11, undecided, t13, t09, t12];

const run = (f: Partial<HistoryFilters>) => filterHistory(all, { ...DEFAULT_HISTORY_FILTERS, ...f }, TODAY).map((t) => t.id);

describe('storico: filtri e ordinamento (§8.4)', () => {
  it('senza filtri: solo gare decise, per data di decisione decrescente', () => {
    expect(run({})).toEqual(['t09', 't11', 't12', 't13']);
  });

  it('periodo', () => {
    expect(run({ period: '30' })).toEqual(['t09', 't11', 't12']); // t13 è stata decisa 31 giorni fa
    expect(filterHistory([t13], { ...DEFAULT_HISTORY_FILTERS, period: '30' }, TODAY)).toEqual([]);
  });

  it('esito, ente, CPV per prefisso', () => {
    expect(run({ outcome: 'candidate' })).toEqual(['t13']);
    expect(run({ buyer: 'Regione Valdora' })).toEqual(['t12']);
    expect(run({ cpv: '48' })).toEqual(['t09', 't13']);
    expect(run({ cpv: '642' })).toEqual([]);
  });

  it('importo e punteggio', () => {
    expect(run({ value: 'lt' })).toEqual(['t11']);
    expect(run({ value: 'mid' })).toEqual(['t12']);
    expect(run({ value: 'gt' })).toEqual(['t09', 't13']);
    expect(run({ score: '4' })).toEqual(['t09', 't13']);
    expect(run({ score: '3' })).toEqual(['t12']);
    expect(run({ score: '2' })).toEqual(['t11']);
  });

  it('i 6 filtri si combinano', () => {
    expect(run({ cpv: '72', value: 'gt', score: '4', outcome: 'deepened', period: '90', buyer: 'Azienda Ospedaliera San Teodoro' })).toEqual(['t09']);
    expect(run({ cpv: '72', value: 'lt', score: '4' })).toEqual([]);
  });

  it('enti in ordine alfabetico e filtri attivi', () => {
    expect(buyerOptions([t12, t09, t13, t11]).map((o) => o.label)).toEqual([
      'Tutti',
      'Autorità Portuale del Mar di Levante',
      'Azienda Ospedaliera San Teodoro',
      'Comune di Ripafonda',
      'Regione Valdora',
    ]);
    expect(hasActiveHistoryFilters(DEFAULT_HISTORY_FILTERS)).toBe(false);
    expect(hasActiveHistoryFilters({ ...DEFAULT_HISTORY_FILTERS, score: '3' })).toBe(true);
  });

  it('filtri ↔ query string, ignorando valori non validi', () => {
    const f: HistoryFilters = { ...DEFAULT_HISTORY_FILTERS, outcome: 'candidate', buyer: 'Regione Valdora', value: 'gt' };
    const p = historyFiltersToParams(f);
    expect(p.toString()).toBe('esito=candidate&ente=Regione+Valdora&importo=gt');
    expect(historyFiltersFromParams(p)).toEqual(f);
    expect(historyFiltersFromParams(new URLSearchParams('esito=boh&punteggio=9'))).toEqual(DEFAULT_HISTORY_FILTERS);
  });

  it('motivazione', () => {
    expect(reasonText('Fuori perimetro')).toEqual({ text: '“Fuori perimetro”', missing: false });
    expect(reasonText('')).toEqual({ text: 'Nessuna motivazione registrata', missing: true });
  });
});

describe('timeline a 4 passi', () => {
  it('gara seguita con report verificato', () => {
    const t = makeTender({
      publication_date: '2026-10-02',
      publication_number: '598041-2026',
      watched_at: '2026-10-06',
      report: makeReport('all', 'A. Rinaldi', '2026-10-07'),
      decision: { status: 'deepened', reason: '', decided_at: '2026-10-08', decided_by: 'A. Rinaldi' },
    });
    expect(timelineSteps(t)).toEqual([
      { label: 'Pubblicazione su TED', date: '2 ott 2026', meta: 'n. 598041-2026', kind: 'done' },
      { label: 'Aggiunta in osservazione', date: '6 ott 2026', meta: '', kind: 'done' },
      { label: 'Report verificato', date: '7 ott 2026', meta: 'da A. Rinaldi', kind: 'done' },
      { label: 'Decisione: Approfondita', date: '8 ott 2026', meta: 'da A. Rinaldi', kind: 'final' },
    ]);
  });

  it('mai seguita e senza report', () => {
    const steps = timelineSteps(t11);
    expect(steps[1]).toEqual({ label: 'Non aggiunta in osservazione', date: '', meta: 'Decisione presa dal resoconto giornaliero', kind: 'skip' });
    expect(steps[2]).toEqual({ label: 'Verifica report', date: '', meta: 'Report non disponibile', kind: 'skip' });
    expect(steps[3].label).toBe('Decisione: Scartata');
  });

  it('verifica parziale', () => {
    const report = applyFieldUpdate(makeReport([0, 3], 'L. Gatti', '2026-10-05'), 'f02', { verification_status: 'verified' }, 'F. Ciano', TODAY);
    const step = timelineSteps({ ...t12, report })[2];
    expect(step).toEqual({ label: 'Verifica report in corso', date: '13 ott 2026', meta: '3 di 11 campi verificati', kind: 'skip' });
  });

  it('verifica non ancora iniziata', () => {
    const step = timelineSteps({ ...t12, report: makeReport([]) })[2];
    expect(step).toEqual({ label: 'Verifica report in corso', date: '', meta: '0 di 11 campi verificati', kind: 'skip' });
  });
});
