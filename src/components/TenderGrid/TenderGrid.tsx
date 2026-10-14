import type { ReactNode } from 'react';
import styles from './TenderGrid.module.css';

/** Griglia di card: auto-fill con minimo 340px, gap 20px (3 colonne a 1440px). */
export function TenderGrid({ children }: { children: ReactNode }) {
  return <div className={styles.grid}>{children}</div>;
}
