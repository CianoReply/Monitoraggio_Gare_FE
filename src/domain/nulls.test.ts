// Valori assenti che arrivano dal backend reale (importo, scadenza, pagina, ultima esecuzione).
import { describe, expect, it } from 'vitest';
import { makeReport, makeTender, TODAY } from '../test/factories';
import { monthCells, weekGroups } from './calendar';
import { daysLeft, timeOf } from './dates';
import { formatDate, formatDateTime, formatEuro } from './format';
import { DEFAULT_HISTORY_FILTERS, filterHistory } from './history';
import { monitoringLabel } from './monitoring';
import { fieldSource } from './report';
import { deadlineUrgency } from './urgency';
import { WATCH_FILTERS } from './watchlist';

const noDeadline = makeTender({ id: 'n1', submission_deadline: null, estimated_value: null });

describe('valori assenti dal backend', () => {
  it('una gara senza scadenza resta aperta e va in fondo', () => {
    expect(daysLeft(null, TODAY)).toBe(Number.POSITIVE_INFINITY);
    expect(deadlineUrgency(null, TODAY)).toEqual({ label: 'Scadenza non indicata', tone: 'gray', shape: 'none' });
    expect(timeOf(null)).toBe('—');
  });

  it('date e importi assenti hanno un testo leggibile', () => {
    expect(formatDate(null)).toBe('non indicata');
    expect(formatDateTime(null)).toBe('non indicata');
    expect(formatEuro(null)).toBe('non indicato');
  });

  it('il calendario ignora le gare senza scadenza', () => {
    expect(weekGroups([noDeadline], TODAY)).toEqual([]);
    const cells = monthCells({ year: 2026, month0: 9 }, [noDeadline], TODAY);
    expect(cells.every((c) => c.events.length === 0)).toBe(true);
  });

  it('i filtri per importo escludono le gare senza importo', () => {
    const big = WATCH_FILTERS.find((f) => f.id === 'v1');
    expect(big?.test(noDeadline, TODAY)).toBe(false);
    const decided = { ...noDeadline, decision: { status: 'monitored' as const, reason: '', decided_at: TODAY, decided_by: 'x' } };
    expect(filterHistory([decided], { ...DEFAULT_HISTORY_FILTERS, value: 'gt' }, TODAY)).toEqual([]);
    expect(filterHistory([decided], DEFAULT_HISTORY_FILTERS, TODAY)).toHaveLength(1);
  });

  it('la fonte senza pagina mostra solo il documento', () => {
    const field = { ...makeReport().fields[0], source_page: null };
    expect(fieldSource(field)).toBe(field.source_doc);
  });

  it('il monitoraggio mai eseguito ha un messaggio dedicato', () => {
    expect(monitoringLabel({ state: 'ok', last_run_at: null, next_run_at: `${TODAY}T06:00` }, TODAY)).toEqual({
      tone: 'ok',
      label: 'Monitoraggio non ancora eseguito',
    });
  });
});
