// Calendario scadenze: griglia del mese e lista settimanale — HANDOFF.md §8.3.
import type { Tender } from '../api/types';
import { addDays, compareDeadlines, daysBetween, daysLeft, fromUtcDay, isoDate, mondayOf, weekday } from './dates';
import { formatDeadlineDateTime, MONTHS_SHORT, WEEKDAYS_SHORT } from './format';
import { urgencyTone } from './urgency';

export interface MonthRef {
  year: number;
  month0: number; // 0 = gennaio
}

export function monthOf(iso: string): MonthRef {
  const [y, m] = iso.split('-').map(Number);
  return { year: y, month0: m - 1 };
}

export function shiftMonth(ref: MonthRef, delta: number): MonthRef {
  const total = ref.year * 12 + ref.month0 + delta;
  return { year: Math.floor(total / 12), month0: ((total % 12) + 12) % 12 };
}

/** "2026-10" ↔ MonthRef (parametro ?mese=). */
export function monthParam(ref: MonthRef): string {
  return `${ref.year}-${String(ref.month0 + 1).padStart(2, '0')}`;
}

export function parseMonthParam(v: string | null): MonthRef | null {
  if (!v || !/^\d{4}-(0[1-9]|1[0-2])$/.test(v)) return null;
  return monthOf(v);
}

export interface CalendarCell {
  iso: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  events: DatedTender[];
}

/** Gara con scadenza: solo queste compaiono nel calendario. */
export type DatedTender = Tender & { submission_deadline: string };

export function hasDeadline(t: Tender): t is DatedTender {
  return t.submission_deadline !== null;
}

/** Celle della vista mese: settimane da lunedì, righe intere. */
export function monthCells(ref: MonthRef, tenders: Tender[], today: string): CalendarCell[] {
  const first = fromUtcDay(Date.UTC(ref.year, ref.month0, 1));
  const offset = (weekday(first) + 6) % 7;
  const daysInMonth = new Date(Date.UTC(ref.year, ref.month0 + 1, 0)).getUTCDate();
  const count = Math.ceil((offset + daysInMonth) / 7) * 7;
  const cells: CalendarCell[] = [];
  for (let i = 0; i < count; i++) {
    const iso = addDays(first, i - offset);
    cells.push({
      iso,
      day: Number(iso.slice(8, 10)),
      inMonth: monthOf(iso).month0 === ref.month0,
      isToday: iso === today,
      events: tenders.filter(hasDeadline).filter((t) => isoDate(t.submission_deadline) === iso),
    });
  }
  return cells;
}

/** Titolo abbreviato dell'evento: oltre 46 caratteri → 44 + "…". */
export function shortTitle(title: string): string {
  return title.length > 46 ? `${title.slice(0, 44).trim()}…` : title;
}

export function eventTone(t: Tender, today: string) {
  return urgencyTone(daysLeft(t.submission_deadline, today));
}

/** aria-label completo dell'evento: titolo, ente, scadenza. */
export function eventAriaLabel(t: Tender): string {
  return `${t.title}, ${t.buyer_name}, scadenza ${formatDeadlineDateTime(t.submission_deadline)}`;
}

export interface WeekGroup {
  monday: string;
  label: string;
  items: { tender: DatedTender; dayNum: number; dow: string }[];
}

function weekRange(monday: string): string {
  const sunday = addDays(monday, 6);
  const mm = monthOf(monday).month0;
  const sm = monthOf(sunday).month0;
  const startDay = Number(monday.slice(8, 10));
  const endDay = Number(sunday.slice(8, 10));
  return `${startDay}${mm !== sm ? ` ${MONTHS_SHORT[mm]}` : ''} – ${endDay} ${MONTHS_SHORT[sm]}`;
}

function weekPrefix(diff: number): string {
  if (diff === 0) return 'Questa settimana';
  if (diff === 1) return 'Prossima settimana';
  return `Tra ${diff} settimane`;
}

/** Lista settimanale: solo scadenze future (oggi compreso), raggruppate per settimana. */
export function weekGroups(tenders: Tender[], today: string): WeekGroup[] {
  const thisMonday = mondayOf(today);
  const upcoming = tenders
    .filter(hasDeadline)
    .filter((t) => daysLeft(t.submission_deadline, today) >= 0)
    .sort((a, b) => compareDeadlines(a.submission_deadline, b.submission_deadline));
  const groups: WeekGroup[] = [];
  for (const t of upcoming) {
    const monday = mondayOf(t.submission_deadline);
    let g = groups.find((x) => x.monday === monday);
    if (!g) {
      const diff = Math.round(daysBetween(thisMonday, monday) / 7);
      g = { monday, label: `${weekPrefix(diff)} · ${weekRange(monday)}`, items: [] };
      groups.push(g);
    }
    const day = isoDate(t.submission_deadline);
    g.items.push({ tender: t, dayNum: Number(day.slice(8, 10)), dow: WEEKDAYS_SHORT[weekday(day)] });
  }
  return groups;
}
