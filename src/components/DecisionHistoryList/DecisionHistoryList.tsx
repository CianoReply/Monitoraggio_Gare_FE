import { useState } from 'react';
import type { Tender } from '../../api/types';
import { DecisionHistoryItem } from '../DecisionHistoryItem/DecisionHistoryItem';
import { SkeletonCard } from '../SkeletonCard/SkeletonCard';
import styles from './DecisionHistoryList.module.css';

interface DecisionHistoryListProps {
  tenders: Tender[];
  onOpen: (t: Tender) => void;
}

/** Elenco delle decisioni (già filtrate e ordinate); una sola timeline aperta alla volta. */
export function DecisionHistoryList({ tenders, onOpen }: DecisionHistoryListProps) {
  const [openTl, setOpenTl] = useState<string | null>(null);
  return (
    <ol className={styles.list}>
      {tenders.map((t, i) => (
        <DecisionHistoryItem
          key={t.id}
          tender={t}
          index={i}
          timelineOpen={openTl === t.id}
          onToggleTimeline={() => setOpenTl((cur) => (cur === t.id ? null : t.id))}
          onOpen={() => onOpen(t)}
        />
      ))}
    </ol>
  );
}

/** Caricamento: 3 righe skeleton. */
export function DecisionHistoryListSkeleton() {
  return (
    <div className={styles.list} role="status" aria-busy="true" aria-label="Caricamento storico">
      {[0, 1, 2].map((k) => (
        <SkeletonCard key={k} variant="history" />
      ))}
    </div>
  );
}
