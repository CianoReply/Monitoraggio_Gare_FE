// Formattazione — HANDOFF.md §7.1. Formattatori dedicati: Intl it-IT non produce
// esattamente questi formati (es. non raggruppa le migliaia sotto 10.000).
import { isoDate, timeOf, utcDay, weekday } from './dates';

export const MONTHS_SHORT = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
export const MONTHS_LONG = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre',
];
export const WEEKDAYS_LONG = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
export const WEEKDAYS_SHORT = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];

function parts(iso: string): { y: number; m: number; d: number } {
  const dt = new Date(utcDay(iso));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate() };
}

/** "13 ott 2026" */
export function formatDate(iso: string): string {
  const { y, m, d } = parts(iso);
  return `${d} ${MONTHS_SHORT[m]} ${y}`;
}

/** "25 ott 2026, ore 12:00" */
export function formatDateTime(iso: string): string {
  return `${formatDate(iso)}, ore ${timeOf(iso)}`;
}

/** Scadenza in breve; "Non indicata" se l'avviso non la riporta. */
export function formatDeadline(iso: string | null): string {
  return iso === null ? 'Non indicata' : formatDate(iso);
}

/** Scadenza con l'ora; "Non indicata" se l'avviso non la riporta. */
export function formatDeadlineDateTime(iso: string | null): string {
  return iso === null ? 'Non indicata' : formatDateTime(iso);
}

/** "Martedì 13 ottobre 2026" */
export function formatLongDate(iso: string): string {
  const { y, m, d } = parts(iso);
  return `${WEEKDAYS_LONG[weekday(isoDate(iso))]} ${d} ${MONTHS_LONG[m].toLowerCase()} ${y}`;
}

/** "Ottobre 2026" (month0: 0 = gennaio) */
export function formatMonthYear(year: number, month0: number): string {
  return `${MONTHS_LONG[month0]} ${year}`;
}

/** "€ 4.500.000": separatore delle migliaia punto, nessun decimale. */
export function formatEuro(value: number): string {
  const n = Math.round(value);
  const sign = n < 0 ? '-' : '';
  return `€ ${sign}${String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

/** "1 gara trovata" / "N gare trovate" */
export function formatResultCount(n: number): string {
  return n === 1 ? '1 gara trovata' : `${n} gare trovate`;
}
