import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatEuro, formatLongDate, formatMonthYear, formatResultCount } from './format';

describe('format (§7.1)', () => {
  it('formatta le date', () => {
    expect(formatDate('2026-10-13')).toBe('13 ott 2026');
    expect(formatDate('2026-09-01T12:00')).toBe('1 set 2026');
    expect(formatDateTime('2026-10-25T12:00')).toBe('25 ott 2026, ore 12:00');
    expect(formatLongDate('2026-10-13')).toBe('Martedì 13 ottobre 2026');
    expect(formatLongDate('2026-11-01')).toBe('Domenica 1 novembre 2026');
    expect(formatMonthYear(2026, 9)).toBe('Ottobre 2026');
  });

  it('formatta gli importi con il punto delle migliaia e senza decimali', () => {
    expect(formatEuro(4_500_000)).toBe('€ 4.500.000');
    expect(formatEuro(95_000)).toBe('€ 95.000');
    expect(formatEuro(9_500)).toBe('€ 9.500');
    expect(formatEuro(999)).toBe('€ 999');
    expect(formatEuro(1250.6)).toBe('€ 1.251');
  });

  it('conta i risultati al singolare e al plurale', () => {
    expect(formatResultCount(1)).toBe('1 gara trovata');
    expect(formatResultCount(0)).toBe('0 gare trovate');
    expect(formatResultCount(3)).toBe('3 gare trovate');
  });
});
