import { describe, expect, it } from 'vitest';
import { makeReport, makeTender, TODAY } from '../test/factories';
import { noResultsMessage, normalize, searchTenders, sectionLabel, tokenize } from './search';

const t01 = makeTender({ id: 't01', publication_number: '612408-2026', title: 'Servizi di sviluppo e manutenzione applicativa per il sistema informativo regionale', buyer_name: 'Regione Valdora', cpv_codes: ['72200000', '72260000'], report: makeReport([0, 3]) });
const t03 = makeTender({ id: 't03', publication_number: '613105-2026', title: 'Servizi di cybersecurity e SOC', buyer_name: 'Azienda Sanitaria Territoriale Colli Alti', cpv_codes: ['72000000', '72590000'], report: makeReport('all') });
const t08 = makeTender({ id: 't08', publication_date: '2026-09-30', title: 'Piattaforma di interoperabilità e API gateway per i servizi al cittadino', buyer_name: 'Comune di Lagonero', cpv_codes: ['72230000'], watch_status: 'watching', report: makeReport([0]) });
const t12 = makeTender({ id: 't12', publication_date: '2026-09-01', submission_deadline: '2026-10-06T12:00', title: 'Sviluppo del portale regionale dei servizi turistici', buyer_name: 'Regione Valdora', decision: { status: 'monitored', reason: '', decided_at: '2026-09-15', decided_by: 'L. Gatti' } });
const arch = makeTender({ id: 'arch', publication_date: '2026-08-01', submission_deadline: '2026-09-01T12:00', watch_status: 'watching' });
const all = [t01, t03, t08, t12, arch];

const find = (q: string) => searchTenders(all, q, TODAY).map((t) => t.id);

describe('ricerca (§8.6)', () => {
  it('normalizza maiuscole e accenti', () => {
    expect(normalize('Interoperabilità ÀÈ')).toBe('interoperabilita ae');
    expect(tokenize('  SOC   cyber ')).toEqual(['soc', 'cyber']);
  });

  it('trova le gare attese dai criteri di accettazione', () => {
    expect(find('SOC')).toEqual(['t03']);
    expect(find('72200000')).toEqual(['t01']);
    expect(find('612408')).toEqual(['t01']);
    expect(find('cybersecurity Lombardia')).toEqual([]);
  });

  it('tutte le parole devono comparire, in qualunque campo', () => {
    expect(find('regione valdora')).toEqual(['t01', 't12']);
    expect(find('valdora portale')).toEqual(['t12']);
    expect(find('INTEROPERABILITA')).toEqual(['t08']);
  });

  it('cerca anche per sezione ed etichetta dello stato report', () => {
    expect(find('in osservazione')).toEqual(['t08']);
    expect(find('storico monitorata')).toEqual(['t12']);
    expect(find('report verificato')).toEqual(['t03']);
    expect(find('archivio')).toEqual(['arch']);
  });

  it('query vuota → nessun risultato', () => {
    expect(find('   ')).toEqual([]);
  });

  it('etichette di sezione', () => {
    expect(sectionLabel(t01, TODAY)).toBe('Aperta');
    expect(sectionLabel(t08, TODAY)).toBe('In osservazione');
    expect(sectionLabel(t12, TODAY)).toBe('Storico · Monitorata');
    expect(sectionLabel(arch, TODAY)).toBe('Archivio');
  });

  it('messaggio di nessun risultato', () => {
    expect(noResultsMessage(' cybersecurity Lombardia ')).toBe('Nessuna gara trovata per ‘cybersecurity Lombardia’. Prova a rimuovere un filtro.');
  });
});
