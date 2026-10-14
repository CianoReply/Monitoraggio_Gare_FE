import type { StatusMeta } from '../../domain/urgency';
import { badgeClass, standaloneShapeClass } from './shapes';

interface StatusBadgeProps {
  status: StatusMeta;
  className?: string;
}

/** Badge di stato: etichetta testuale + forma del marcatore + colore. */
export function StatusBadge({ status, className }: StatusBadgeProps) {
  return <span className={`${badgeClass(status.tone, status.shape)}${className ? ` ${className}` : ''}`}>{status.label}</span>;
}

/** Forma del marcatore senza etichetta (decorativa: il testo accanto porta il significato). */
export function StatusShape({ status }: { status: Pick<StatusMeta, 'tone' | 'shape'> }) {
  return <span className={standaloneShapeClass(status.tone, status.shape)} aria-hidden="true" />;
}
