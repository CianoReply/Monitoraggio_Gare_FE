// Testi della barra di stato del monitoraggio — HANDOFF.md §5, §9.
import type { MonitoringStatus } from '../api/types';
import { isoDate, timeOf } from './dates';
import { formatDate } from './format';

export type MonitoringTone = 'ok' | 'running' | 'failed';

export function monitoringLabel(status: MonitoringStatus, today: string): { tone: MonitoringTone; label: string } {
  const time = timeOf(status.last_run_at);
  if (status.state === 'running') return { tone: 'running', label: 'Aggiornamento in corso…' };
  if (status.state === 'failed') return { tone: 'failed', label: `Monitoraggio fallito alle ${time}` };
  if (status.last_run_at === null) return { tone: 'ok', label: 'Monitoraggio non ancora eseguito' };
  const day = isoDate(status.last_run_at) === today ? 'oggi' : `il ${formatDate(status.last_run_at)}`;
  return { tone: 'ok', label: `Ultimo aggiornamento: ${day} alle ${time}` };
}

/** Orario del prossimo monitoraggio ("06:00"), usato nello stato vuoto di Oggi. */
export function nextRunTime(status: MonitoringStatus | undefined): string {
  return status ? timeOf(status.next_run_at) : '06:00';
}

/** Orario dell'ultimo monitoraggio ("06:00"), usato nello stato di errore di Oggi. */
export function lastRunTime(status: MonitoringStatus | undefined): string {
  return status ? timeOf(status.last_run_at) : '06:00';
}
