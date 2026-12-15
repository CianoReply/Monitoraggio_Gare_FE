import { describe, expect, it } from 'vitest';
import { activeSection, closeDetailUrl, detailIdOf, detailUrl, listPath, searchUrl, sectionOfPath } from './navigation';

describe('navigazione (§5)', () => {
  it('riconosce la lista sotto il pannello e l’id della gara', () => {
    expect(listPath('/oggi/gara/t01')).toBe('/oggi');
    expect(listPath('/osservazione/calendario/gara/t07')).toBe('/osservazione/calendario');
    expect(listPath('/storico')).toBe('/storico');
    expect(detailIdOf('/cerca/gara/t03')).toBe('t03');
    expect(detailIdOf('/oggi')).toBeNull();
  });

  it('individua la sezione', () => {
    expect(sectionOfPath('/oggi/gara/t01')).toBe('oggi');
    expect(sectionOfPath('/osservazione/calendario')).toBe('watch');
    expect(sectionOfPath('/storico')).toBe('storico');
    expect(sectionOfPath('/cerca')).toBe('cerca');
    expect(sectionOfPath('/assistente')).toBe('assistente');
    expect(sectionOfPath('/altro')).toBeNull();
  });

  it('durante la ricerca il tab attivo è la sezione di partenza', () => {
    expect(activeSection('/storico/gara/t11', null)).toBe('storico');
    expect(activeSection('/cerca', { from: '/osservazione/calendario?vista=mese' })).toBe('watch');
    expect(activeSection('/cerca', null)).toBe('oggi');
    expect(activeSection('/assistente', null)).toBe('assistente');
  });

  it('costruisce gli URL del dettaglio conservando la query string', () => {
    expect(detailUrl('/oggi', '', 't01')).toBe('/oggi/gara/t01');
    expect(detailUrl('/storico', '?esito=candidate', 't13')).toBe('/storico/gara/t13?esito=candidate');
    expect(detailUrl('/oggi/gara/t01', '', 't02')).toBe('/oggi/gara/t02');
    expect(closeDetailUrl('/osservazione/calendario/gara/t07', '?vista=settimane')).toBe('/osservazione/calendario?vista=settimane');
    expect(searchUrl('cybersecurity Lombardia')).toBe('/cerca?q=cybersecurity%20Lombardia');
  });
});
