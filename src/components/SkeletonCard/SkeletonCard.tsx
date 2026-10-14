import type { CSSProperties } from 'react';
import styles from './SkeletonCard.module.css';

interface SkeletonProps {
  width?: CSSProperties['width'];
  height: CSSProperties['height'];
  radius?: CSSProperties['borderRadius'];
  style?: CSSProperties;
}

/** Blocco con shimmer (gradiente #EFEFEA → #F7F7F3 → #EFEFEA, 1.4s). */
export function Skeleton({ width, height, radius, style }: SkeletonProps) {
  return <div className={styles.skel} style={{ width, height, borderRadius: radius, ...style }} />;
}

type Variant = 'today' | 'lane-long' | 'lane-short' | 'history';

/** Card segnaposto durante il caricamento. Misure identiche al prototipo per ogni sezione. */
export function SkeletonCard({ variant = 'today' }: { variant?: Variant }) {
  if (variant === 'lane-long' || variant === 'lane-short') {
    return (
      <div className={styles.card}>
        <Skeleton height={24} width={120} radius={999} />
        <Skeleton height={16} width={variant === 'lane-long' ? '90%' : '80%'} />
        {variant === 'lane-long' && <Skeleton height={16} width="60%" />}
        <Skeleton height={38} />
      </div>
    );
  }
  if (variant === 'history') {
    return (
      <div className={styles.card}>
        <Skeleton height={24} width={110} radius={999} />
        <Skeleton height={18} width="60%" />
        <Skeleton height={14} width="35%" />
        <Skeleton height={14} width="75%" />
      </div>
    );
  }
  return (
    <div className={styles.card}>
      <div className={styles.row}>
        <Skeleton height={26} width={130} radius={999} />
        <Skeleton height={14} width={60} />
      </div>
      <Skeleton height={18} width="92%" />
      <Skeleton height={18} width="70%" />
      <Skeleton height={13} width="45%" />
      <div className={styles.facts}>
        <Skeleton height={34} />
        <Skeleton height={34} />
      </div>
      <div className={styles.actions}>
        <Skeleton height={44} width={140} radius={14} />
        <Skeleton height={44} width={150} radius={14} />
      </div>
    </div>
  );
}
