// Aritmetica delle date di calendario. Tutte le funzioni lavorano su stringhe ISO
// ("2026-10-13" o "2026-10-25T12:00") e usano UTC internamente, così il cambio
// dell'ora legale non sposta mai i conteggi dei giorni.

const DAY_MS = 86_400_000;

/** Parte data di una stringa ISO: "2026-10-25T12:00" → "2026-10-25". */
export function isoDate(iso: string): string {
  return iso.slice(0, 10);
}

/** Millisecondi UTC della mezzanotte della data indicata. */
export function utcDay(iso: string): number {
  const [y, m, d] = isoDate(iso).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function fromUtcDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Giorni di calendario da `from` a `to` (negativo se `to` è nel passato). */
export function daysBetween(from: string, to: string): number {
  return Math.round((utcDay(to) - utcDay(from)) / DAY_MS);
}

/** Giorni di calendario da oggi alla scadenza (§7.2); senza scadenza la gara non scade mai. */
export function daysLeft(deadline: string | null, today: string): number {
  return deadline === null ? Number.POSITIVE_INFINITY : daysBetween(today, deadline);
}

/** Ordine per scadenza crescente; le gare senza scadenza vanno in fondo. */
export function compareDeadlines(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a.localeCompare(b);
}

/** Aggiunge `n` giorni a una data ISO, mantenendo l'eventuale orario ("T12:00"). */
export function addDays(iso: string, n: number): string {
  return fromUtcDay(utcDay(iso) + n * DAY_MS) + iso.slice(10);
}

/** Orario "HH:MM" di una data ISO; senza orario la scadenza vale fino a fine giornata. */
export function timeOf(iso: string): string {
  return iso.length > 10 ? iso.slice(11, 16) : '23:59';
}

/** Giorno della settimana, 0 = domenica … 6 = sabato. */
export function weekday(iso: string): number {
  return new Date(utcDay(iso)).getUTCDay();
}

/** Lunedì della settimana che contiene la data. */
export function mondayOf(iso: string): string {
  return addDays(isoDate(iso), -((weekday(iso) + 6) % 7));
}

/** Data corrente del browser in formato ISO (fuso locale). */
export function todayIso(now: Date = new Date()): string {
  const m = now.getMonth() + 1;
  const d = now.getDate();
  return `${now.getFullYear()}-${m < 10 ? '0' : ''}${m}-${d < 10 ? '0' : ''}${d}`;
}
