// Classi CSS dei marcatori e dei toni, riusabili da altri componenti (eventi del calendario, lane, legenda).
import type { Shape, Tone } from '../../domain/urgency';
import styles from './StatusBadge.module.css';

const SHAPE_CLASS: Record<Shape, string> = {
  ok: styles.iOk,
  pending: styles.iPending,
  none: styles.iNone,
  warn: styles.iWarn,
  clock: styles.iClock,
  cal: styles.iCal,
  x: styles.iX,
};

const BADGE_TONE: Record<Tone, string> = {
  green: styles.green,
  amber: styles.amber,
  red: styles.red,
  gray: styles.gray,
  blue: styles.blue,
};

const SHAPE_TONE: Record<Tone, string> = {
  green: styles.cGreen,
  amber: styles.cAmber,
  red: styles.cRed,
  gray: styles.cGray,
  blue: styles.cBlue,
};

export function shapeClass(shape: Shape): string {
  return SHAPE_CLASS[shape];
}

export function badgeClass(tone: Tone, shape: Shape): string {
  return `${styles.badge} ${BADGE_TONE[tone]} ${SHAPE_CLASS[shape]}`;
}

export function standaloneShapeClass(tone: Tone, shape: Shape): string {
  return `${styles.shape} ${SHAPE_TONE[tone]} ${SHAPE_CLASS[shape]}`;
}

/** Solo il colore del testo del tono (legenda del calendario). */
export function toneTextClass(tone: Tone): string {
  return SHAPE_TONE[tone];
}
