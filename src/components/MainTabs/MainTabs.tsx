import { Link, useLocation } from 'react-router-dom';
import { useDecidedTenders, useTodayTenders, useWatchlistTenders } from '../../api/queries';
import { activeSection, SECTIONS, type NavState, type SectionId } from '../../app/navigation';
import styles from './MainTabs.module.css';

/** Tre tab a pillola con conteggio; l'indicatore bianco scorre sotto il tab attivo. */
export function MainTabs() {
  const location = useLocation();
  const active = activeSection(location.pathname, location.state as NavState | null);
  const counts: Record<SectionId, number | undefined> = {
    oggi: useTodayTenders().data?.length,
    watch: useWatchlistTenders().data?.length,
    storico: useDecidedTenders().data?.length,
  };
  const index = SECTIONS.findIndex((s) => s.id === active);

  return (
    <nav className={styles.tabs} aria-label="Sezioni principali">
      <span className={styles.indicator} style={{ transform: `translateX(${index * 100}%)` }} aria-hidden="true" />
      {SECTIONS.map((s) => (
        <Link key={s.id} to={s.path} className={styles.tab} aria-current={s.id === active ? 'page' : undefined}>
          {s.label}{' '}
          <span className={`${styles.n} data`}>{counts[s.id] ?? '–'}</span>
        </Link>
      ))}
    </nav>
  );
}
