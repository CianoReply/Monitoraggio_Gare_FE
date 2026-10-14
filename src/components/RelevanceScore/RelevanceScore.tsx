import styles from './RelevanceScore.module.css';

/** 5 barrette verticali + "N/5" (§7.4). */
export function RelevanceScore({ score }: { score: number }) {
  return (
    <span className={styles.score} role="img" aria-label={`Rilevanza ${score} su 5`}>
      <span className={styles.pips}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={`${styles.pip}${n <= score ? ` ${styles.on}` : ''}`} />
        ))}
      </span>
      <span className={`${styles.n} data`}>{score}/5</span>
    </span>
  );
}
