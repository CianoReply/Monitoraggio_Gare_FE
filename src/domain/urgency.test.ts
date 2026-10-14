import { describe, expect, it } from 'vitest';
import { deadlineUrgency, isRelevant, urgency } from './urgency';

describe('urgenza (§7.2)', () => {
  it.each([
    [-1, 'Scaduta', 'red', 'warn'],
    [0, 'Scade oggi', 'red', 'warn'],
    [1, 'Scade domani', 'red', 'warn'],
    [2, 'Scade tra 2 giorni', 'red', 'warn'],
    [3, 'Scade tra 3 giorni', 'red', 'warn'],
    [4, 'Scade tra 4 giorni', 'amber', 'clock'],
    [7, 'Scade tra 7 giorni', 'amber', 'clock'],
    [8, 'Scade tra 8 giorni', 'gray', 'cal'],
    [25, 'Scade tra 25 giorni', 'gray', 'cal'],
  ])('%i giorni → %s', (days, label, tone, shape) => {
    expect(urgency(days)).toEqual({ label, tone, shape });
  });

  it('calcola dalla scadenza e da oggi', () => {
    expect(deadlineUrgency('2026-10-16T13:00', '2026-10-13').label).toBe('Scade tra 3 giorni');
  });

  it('rilevante = punteggio ≥ 4', () => {
    expect(isRelevant(3)).toBe(false);
    expect(isRelevant(4)).toBe(true);
    expect(isRelevant(5)).toBe(true);
  });
});
