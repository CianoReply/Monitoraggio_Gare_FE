import { useLayoutEffect, useRef, type RefObject } from 'react';
import { GlobalSearch } from '../GlobalSearch/GlobalSearch';
import { IconRadar } from '../icons';
import { MainTabs } from '../MainTabs/MainTabs';
import { MonitoringStatusBar } from '../MonitoringStatusBar/MonitoringStatusBar';
import styles from './AppHeader.module.css';

/** Altezza del header in `--app-header-h`, per gli elementi sticky sotto di esso. */
function useHeaderHeightVar(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty('--app-header-h', `${Math.round(el.getBoundingClientRect().height)}px`);
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
}

/** Header fisso: marchio + stato del monitoraggio, tab principali, ricerca globale. */
export function AppHeader() {
  const header = useRef<HTMLElement>(null);
  useHeaderHeightVar(header);
  return (
    <header ref={header} className={styles.header}>
      <div className={`wrap ${styles.row}`}>
        <div className={styles.brand}>
          <span className={styles.mark} aria-hidden="true">
            <IconRadar />
          </span>
          <span className={styles.text}>
            <span className={styles.name}>Monitoraggio Gare IT</span>
            <MonitoringStatusBar />
          </span>
        </div>
        <MainTabs />
        <div className={styles.right}>
          <GlobalSearch />
        </div>
      </div>
    </header>
  );
}
