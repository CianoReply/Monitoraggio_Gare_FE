import type { AgentResultTable, AgentTenderRow } from '../api/agent';
import { formatEuro, MONTHS_SHORT } from './format';

export const MAX_TABLE_ROWS = 100;

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function readRow(value: unknown): AgentTenderRow | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Record<string, unknown>;
  const id = item.id;
  const number = text(item.publication_number);
  if (typeof id !== 'number' || !Number.isInteger(id) || !number) return null;
  const amount = item.estimated_value;
  return {
    id,
    publication_number: number,
    title: text(item.title),
    buyer: text(item.buyer),
    estimated_value: typeof amount === 'number' && Number.isFinite(amount) ? amount : null,
    currency: text(item.currency) || 'EUR',
    submission_deadline: text(item.submission_deadline),
  };
}

export function readTables(value: unknown): AgentResultTable[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry): AgentResultTable[] => {
    if (!entry || typeof entry !== 'object') return [];
    const table = entry as Record<string, unknown>;
    if (!Array.isArray(table.rows)) return [];
    const rows = table.rows.map(readRow).filter((row): row is AgentTenderRow => row !== null).slice(0, MAX_TABLE_ROWS);
    const total = typeof table.total === 'number' && Number.isInteger(table.total) ? Math.max(table.total, rows.length) : rows.length;
    const args = table.arguments && typeof table.arguments === 'object' && !Array.isArray(table.arguments) ? (table.arguments as Record<string, unknown>) : {};
    return [{ tool: text(table.tool), arguments: args, total, rows }];
  });
}

export function tableAmount(row: AgentTenderRow): string {
  if (row.estimated_value === null) return '—';
  if (row.currency === 'EUR') return formatEuro(row.estimated_value);
  return `${formatEuro(row.estimated_value).replace('€ ', '')} ${row.currency}`;
}

const ROME_TIME = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?$/;

export function tableDeadline(value: string): string {
  const match = ROME_TIME.exec(value);
  if (!match) return value || '—';
  const [, year, month, day, time] = match;
  const date = `${Number(day)} ${MONTHS_SHORT[Number(month) - 1]} ${year}`;
  return time ? `${date}, ore ${time}` : date;
}

export function tableCount(table: AgentResultTable): string {
  const shown = table.rows.length === 1 ? '1 gara' : `${table.rows.length} gare`;
  return table.rows.length >= table.total ? shown : `${shown} su ${table.total}`;
}
