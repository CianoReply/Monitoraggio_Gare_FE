import type { ReactNode } from 'react';
import type { LaneDef } from '../../domain/watchlist';
import { Skeleton, SkeletonCard } from '../SkeletonCard/SkeletonCard';
import { StatusShape } from '../StatusBadge/StatusBadge';
import styles from './WatchlistLane.module.css';

interface WatchlistLaneProps {
  def: LaneDef;
  count: number;
  emptyMessage: string;
  children: ReactNode;
}

/** Colonna della pipeline: forma + titolo + descrizione + conteggio, poi le card o il messaggio di lane vuota. */
export function WatchlistLane({ def, count, emptyMessage, children }: WatchlistLaneProps) {
  return (
    <section className={styles.lane} aria-label={def.title}>
      <header className={styles.head}>
        <div>
          <h2 className={styles.title}>
            <StatusShape status={def} />
            {def.title}
          </h2>
          <p className={styles.desc}>{def.description}</p>
        </div>
        <span className={`${styles.n} data`} aria-label={`${count} gare`}>
          {count}
        </span>
      </header>
      {children}
      {count === 0 && <p className={styles.empty}>{emptyMessage}</p>}
    </section>
  );
}

/** Lane segnaposto durante il caricamento: titolo + 2 skeleton card. */
export function WatchlistLaneSkeleton() {
  return (
    <div className={styles.lane}>
      <Skeleton height={20} width="55%" style={{ margin: 8 }} />
      <SkeletonCard variant="lane-long" />
      <SkeletonCard variant="lane-short" />
    </div>
  );
}
