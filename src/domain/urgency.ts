// Urgenza della scadenza — HANDOFF.md §7.2.
import { daysLeft } from './dates';

/** Tono cromatico condiviso da badge ed eventi; ogni tono ha anche una forma. */
export type Tone = 'green' | 'amber' | 'red' | 'gray' | 'blue';

/** Forme dei marcatori: corrispondono alle classi .i-* del prototipo. */
export type Shape = 'ok' | 'pending' | 'none' | 'warn' | 'clock' | 'cal' | 'x';

export interface StatusMeta {
  label: string;
  tone: Tone;
  shape: Shape;
}

export function urgencyLabel(days: number): string {
  if (days < 0) return 'Scaduta';
  if (days === 0) return 'Scade oggi';
  if (days === 1) return 'Scade domani';
  return `Scade tra ${days} giorni`;
}

/** Rosso/triangolo fino a 3 giorni (scadute comprese), ambra/rombo 4–7, grigio/trattino oltre. */
export function urgencyTone(days: number): Pick<StatusMeta, 'tone' | 'shape'> {
  if (days <= 3) return { tone: 'red', shape: 'warn' };
  if (days <= 7) return { tone: 'amber', shape: 'clock' };
  return { tone: 'gray', shape: 'cal' };
}

export function urgency(days: number): StatusMeta {
  return { label: urgencyLabel(days), ...urgencyTone(days) };
}

export const NO_DEADLINE: StatusMeta = { label: 'Scadenza non indicata', tone: 'gray', shape: 'none' };

export function deadlineUrgency(deadline: string | null, today: string): StatusMeta {
  return deadline === null ? NO_DEADLINE : urgency(daysLeft(deadline, today));
}

/** Legenda del calendario (§8.3). */
export const URGENCY_LEGEND: StatusMeta[] = [
  { label: 'Entro 3 giorni', tone: 'red', shape: 'warn' },
  { label: 'Entro 7 giorni', tone: 'amber', shape: 'clock' },
  { label: 'Oltre 7 giorni', tone: 'gray', shape: 'cal' },
];

/** "Rilevante" = punteggio ≥ 4 (§7.4). */
export function isRelevant(score: number): boolean {
  return score >= 4;
}
