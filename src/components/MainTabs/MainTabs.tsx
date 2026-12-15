import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useDecidedTenders, useTodayTenders, useWatchlistTenders } from '../../api/queries';
import { useAgentRunning } from '../../app/agentChatContext';
import { activeSection, SECTIONS, type NavState, type SectionId } from '../../app/navigation';
import styles from './MainTabs.module.css';

interface Box {
  left: number;
  width: number;
}

export function MainTabs() {
  const location = useLocation();
  const active = activeSection(location.pathname, location.state as NavState | null);
  const counts: Partial<Record<SectionId, number>> = {
    oggi: useTodayTenders().data?.length,
    watch: useWatchlistTenders().data?.length,
    storico: useDecidedTenders().data?.length,
  };
  const agentRunning = useAgentRunning();
  const nav = useRef<HTMLElement | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const countKey = `${counts.oggi}-${counts.watch}-${counts.storico}`;

  useLayoutEffect(() => {
    const el = nav.current;
    if (!el) return;
    const measure = () => {
      const link = el.querySelector<HTMLElement>('a[aria-current="page"]');
      if (link) setBox({ left: link.offsetLeft, width: link.offsetWidth });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    el.querySelectorAll('a').forEach((link) => observer.observe(link));
    return () => observer.disconnect();
  }, [active, countKey]);

  return (
    <nav ref={nav} className={styles.tabs} aria-label="Sezioni principali">
      <span
        className={styles.indicator}
        style={box ? { transform: `translateX(${box.left}px)`, width: `${box.width}px` } : { opacity: 0 }}
        aria-hidden="true"
      />
      {SECTIONS.map((s) => (
        <Link key={s.id} to={s.path} className={styles.tab} aria-current={s.id === active ? 'page' : undefined}>
          {s.label}
          {s.id === 'assistente' && agentRunning && active !== 'assistente' && (
            <>
              <span className={styles.busy} aria-hidden="true" />
              <span className="sr"> (sta rispondendo)</span>
            </>
          )}
          {s.counted && (
            <>
              {' '}
              <span className={`${styles.n} data`}>{counts[s.id] ?? '–'}</span>
            </>
          )}
        </Link>
      ))}
    </nav>
  );
}
