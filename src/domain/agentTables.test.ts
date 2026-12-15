import { describe, expect, it } from 'vitest';
import { MAX_TABLE_ROWS, readTables, tableAmount, tableCount, tableDeadline } from './agentTables';

const row = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  publication_number: `${900000 + id}-2026`,
  title: `Gara ${id}`,
  buyer: 'Comune di Prova',
  estimated_value: 250000,
  currency: 'EUR',
  submission_deadline: '2026-11-20 12:00',
  ...extra,
});

describe('readTables', () => {
  it('copia le righe valide e conserva totale e argomenti', () => {
    const [table] = readTables([{ tool: 'search_tenders', arguments: { min_value: 250000 }, total: 45, rows: [row(1), row(2)] }]);
    expect(table.tool).toBe('search_tenders');
    expect(table.arguments).toEqual({ min_value: 250000 });
    expect(table.total).toBe(45);
    expect(table.rows.map((r) => r.id)).toEqual([1, 2]);
  });

  it('scarta righe senza id intero o numero di pubblicazione', () => {
    const [table] = readTables([{ tool: 'search_tenders', total: 4, rows: [row(1), { id: '2', publication_number: 'x' }, { id: 3 }, null, row(4)] }]);
    expect(table.rows.map((r) => r.id)).toEqual([1, 4]);
  });

  it('valori mancanti o strani diventano vuoti, mai inventati', () => {
    const [table] = readTables([{ tool: 'list_deadlines', rows: [{ id: 7, publication_number: '7-2026', estimated_value: 'tanti', title: 42 }] }]);
    expect(table.rows[0]).toMatchObject({ estimated_value: null, title: '', buyer: '', currency: 'EUR', submission_deadline: '' });
    expect(table.total).toBe(1);
    expect(table.arguments).toEqual({});
  });

  it('ignora dati che non sono tabelle e taglia oltre il massimo', () => {
    expect(readTables(undefined)).toEqual([]);
    expect(readTables('tabella')).toEqual([]);
    expect(readTables([{ tool: 'search_tenders' }, 3])).toEqual([]);
    const many = Array.from({ length: MAX_TABLE_ROWS + 5 }, (_, i) => row(i + 1));
    const [table] = readTables([{ tool: 'search_tenders', total: 10, rows: many }]);
    expect(table.rows).toHaveLength(MAX_TABLE_ROWS);
    expect(table.total).toBe(MAX_TABLE_ROWS);
  });
});

describe('formati della tabella', () => {
  it('importi in euro, altre valute e importo assente', () => {
    const [table] = readTables([{ rows: [row(1, { estimated_value: 4500000 }), row(2, { estimated_value: 1000.4, currency: 'USD' }), row(3, { estimated_value: null })] }]);
    expect(table.rows.map(tableAmount)).toEqual(['€ 4.500.000', '1.000 USD', '—']);
  });

  it('scadenze in ora italiana, solo data o testo non riconosciuto', () => {
    expect(tableDeadline('2026-11-20 12:00')).toBe('20 nov 2026, ore 12:00');
    expect(tableDeadline('2026-01-05')).toBe('5 gen 2026');
    expect(tableDeadline('entro fine mese')).toBe('entro fine mese');
    expect(tableDeadline('')).toBe('—');
  });

  it('conteggio completo o parziale', () => {
    const [full] = readTables([{ total: 1, rows: [row(1)] }]);
    expect(tableCount(full)).toBe('1 gara');
    const [partial] = readTables([{ total: 250, rows: [row(1), row(2)] }]);
    expect(tableCount(partial)).toBe('2 gare su 250');
  });
});
