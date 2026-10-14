import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, daysLeft, mondayOf, timeOf, todayIso, weekday } from './dates';

describe('dates', () => {
  it('conta i giorni di calendario ignorando l’orario', () => {
    expect(daysLeft('2026-10-25T12:00', '2026-10-13')).toBe(12);
    expect(daysLeft('2026-10-13T23:59', '2026-10-13')).toBe(0);
    expect(daysLeft('2026-10-09T12:00', '2026-10-13')).toBe(-4);
  });

  it('non è influenzato dal cambio dell’ora legale', () => {
    // 25 ottobre 2026: fine dell'ora legale in Italia
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
  });

  it('aggiunge giorni mantenendo l’orario', () => {
    expect(addDays('2026-10-25T12:00', 7)).toBe('2026-11-01T12:00');
    expect(addDays('2026-10-13', -13)).toBe('2026-09-30');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('estrae l’orario, con 23:59 se assente', () => {
    expect(timeOf('2026-10-25T12:00')).toBe('12:00');
    expect(timeOf('2026-10-25')).toBe('23:59');
  });

  it('calcola giorno della settimana e lunedì', () => {
    expect(weekday('2026-10-13')).toBe(2); // martedì
    expect(mondayOf('2026-10-13')).toBe('2026-10-12');
    expect(mondayOf('2026-10-18')).toBe('2026-10-12'); // domenica
    expect(mondayOf('2026-10-19T12:00')).toBe('2026-10-19');
  });

  it('formatta la data locale corrente in ISO', () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
});
