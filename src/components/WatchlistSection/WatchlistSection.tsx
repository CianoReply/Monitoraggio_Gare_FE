import type { Tender } from '../../api/types';
import type { Lane, WatchMark } from '../../domain/watchlist';
import { TenderCard } from '../TenderCard/TenderCard';
import { WatchlistLane, WatchlistLaneSkeleton } from '../WatchlistLane/WatchlistLane';
import styles from './WatchlistSection.module.css';

interface WatchlistSectionProps {
  lanes: Lane[];
  onOpen: (t: Tender) => void;
  onMark: (t: Tender, mark: WatchMark) => void;
  onRemove: (t: Tender) => void;
}

/** Pipeline in 3 lane affiancate (vanno a capo sotto i 1180px). */
export function WatchlistSection({ lanes, onOpen, onMark, onRemove }: WatchlistSectionProps) {
  return (
    <div className={styles.pipeline}>
      {lanes.map((lane, li) => (
        <WatchlistLane key={lane.def.id} def={lane.def} count={lane.items.length} emptyMessage={lane.emptyMessage}>
          {lane.items.map((t, i) => (
            <TenderCard
              key={t.id}
              tender={t}
              variant="watchlist"
              headingLevel={3}
              animationIndex={li * 2 + i}
              onOpen={onOpen}
              onMark={onMark}
              onRemove={onRemove}
            />
          ))}
        </WatchlistLane>
      ))}
    </div>
  );
}

/** Caricamento: 3 lane con 2 skeleton card ciascuna. */
export function WatchlistSectionSkeleton() {
  return (
    <div className={styles.pipeline} role="status" aria-busy="true" aria-label="Caricamento gare in osservazione">
      {[0, 1, 2].map((k) => (
        <WatchlistLaneSkeleton key={k} />
      ))}
    </div>
  );
}
