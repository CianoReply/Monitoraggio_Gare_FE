import { describe, expect, it } from 'vitest';
import { makeTender, TODAY } from '../test/factories';
import {
  eventAriaLabel,
  eventTone,
  monthCells,
  monthParam,
  parseMonthParam,
  shiftMonth,
  shortTitle,
  weekGroups,
} from './calendar';

const t07 = makeTender({ id: 't07', title: 'Migrazione in cloud dei servizi applicativi e gestione dell’infrastruttura', buyer_name: 'Provincia di Serravento', submission_deadline: '2026-10-15T13:00' });
const t08 = makeTender({ id: 't08', submission_deadline: '2026-10-20T12:00' });
const t10 = makeTender({ id: 't10', submission_deadline: '2026-11-04T12:00' });
const t09 = makeTender({ id: 't09', submission_deadline: '2026-11-12T12:00' });
const old = makeTender({ id: 'old', submission_deadline: '2026-10-09T12:00' });

describe('vista mese', () => {
  const cells = monthCells({ year: 2026, month0: 9 }, [t07, t08, t10, old], TODAY);

  it('parte dal lunedì e copre settimane intere', () => {
    // 1 ottobre 2026 è giovedì → 3 giorni di settembre prima
    expect(cells).toHaveLength(35);
    expect(cells[0]).toMatchObject({ iso: '2026-09-28', day: 28, inMonth: false });
    expect(cells[3]).toMatchObject({ iso: '2026-10-01', day: 1, inMonth: true });
    expect(cells[34]).toMatchObject({ iso: '2026-11-01', inMonth: false });
  });

  it('segna oggi e posiziona gli eventi', () => {
    expect(cells.filter((c) => c.isToday).map((c) => c.iso)).toEqual(['2026-10-13']);
    const byDay = Object.fromEntries(cells.filter((c) => c.events.length).map((c) => [c.iso, c.events.map((e) => e.id)]));
    expect(byDay).toEqual({ '2026-10-09': ['old'], '2026-10-15': ['t07'], '2026-10-20': ['t08'] });
  });

  it('mesi da 6 settimane', () => {
    // marzo 2026: inizia di domenica → 6 righe
    expect(monthCells({ year: 2026, month0: 2 }, [], TODAY)).toHaveLength(42);
  });

  it('navigazione e parametro ?mese=', () => {
    expect(shiftMonth({ year: 2026, month0: 0 }, -1)).toEqual({ year: 2025, month0: 11 });
    expect(shiftMonth({ year: 2026, month0: 11 }, 1)).toEqual({ year: 2027, month0: 0 });
    expect(monthParam({ year: 2026, month0: 9 })).toBe('2026-10');
    expect(parseMonthParam('2026-10')).toEqual({ year: 2026, month0: 9 });
    expect(parseMonthParam('2026-13')).toBeNull();
    expect(parseMonthParam(null)).toBeNull();
  });
});

describe('eventi', () => {
  it('colore per urgenza', () => {
    expect(eventTone(t07, TODAY).tone).toBe('red');
    expect(eventTone(t08, TODAY).tone).toBe('amber');
    expect(eventTone(t10, TODAY).tone).toBe('gray');
    expect(eventTone(old, TODAY).tone).toBe('red');
  });

  it('titolo abbreviato e aria-label', () => {
    expect(shortTitle('Servizi di cybersecurity e SOC')).toBe('Servizi di cybersecurity e SOC');
    expect(shortTitle(t07.title)).toBe('Migrazione in cloud dei servizi applicativi…');
    expect(eventAriaLabel(t07)).toBe(`${t07.title}, Provincia di Serravento, scadenza 15 ott 2026, ore 13:00`);
  });
});

describe('lista settimanale', () => {
  it('raggruppa le scadenze future per settimana', () => {
    const groups = weekGroups([t09, old, t10, t08, t07], TODAY);
    expect(groups.map((g) => [g.label, g.items.map((i) => `${i.tender.id}:${i.dayNum} ${i.dow}`)])).toEqual([
      ['Questa settimana · 12 – 18 ott', ['t07:15 gio']],
      ['Prossima settimana · 19 – 25 ott', ['t08:20 mar']],
      ['Tra 3 settimane · 2 – 8 nov', ['t10:4 mer']],
      ['Tra 4 settimane · 9 – 15 nov', ['t09:12 gio']],
    ]);
  });

  it('settimana a cavallo di due mesi', () => {
    const t = makeTender({ submission_deadline: '2026-11-01T12:00' });
    expect(weekGroups([t], TODAY)[0].label).toBe('Tra 2 settimane · 26 ott – 1 nov');
  });

  it('nessuna scadenza futura → lista vuota', () => {
    expect(weekGroups([old], TODAY)).toEqual([]);
  });
});
