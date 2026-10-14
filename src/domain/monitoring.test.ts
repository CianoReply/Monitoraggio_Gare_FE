import { describe, expect, it } from 'vitest';
import { lastRunTime, monitoringLabel, nextRunTime } from './monitoring';

const TODAY = '2026-10-13';

describe('barra di stato del monitoraggio', () => {
  it('tre stati', () => {
    expect(monitoringLabel({ state: 'ok', last_run_at: '2026-10-13T06:12', next_run_at: '2026-10-14T06:00' }, TODAY)).toEqual({
      tone: 'ok',
      label: 'Ultimo aggiornamento: oggi alle 06:12',
    });
    expect(monitoringLabel({ state: 'running', last_run_at: '2026-10-13T06:00', next_run_at: '' }, TODAY).label).toBe('Aggiornamento in corso…');
    expect(monitoringLabel({ state: 'failed', last_run_at: '2026-10-13T06:00', next_run_at: '' }, TODAY)).toEqual({
      tone: 'failed',
      label: 'Monitoraggio fallito alle 06:00',
    });
  });

  it('ultimo aggiornamento di un altro giorno', () => {
    expect(monitoringLabel({ state: 'ok', last_run_at: '2026-10-12T06:12', next_run_at: '' }, TODAY).label).toBe('Ultimo aggiornamento: il 12 ott 2026 alle 06:12');
  });

  it('orari per gli stati vuoto ed errore', () => {
    const s = { state: 'ok' as const, last_run_at: '2026-10-13T06:12', next_run_at: '2026-10-14T06:00' };
    expect(nextRunTime(s)).toBe('06:00');
    expect(lastRunTime(s)).toBe('06:12');
    expect(nextRunTime(undefined)).toBe('06:00');
  });
});
