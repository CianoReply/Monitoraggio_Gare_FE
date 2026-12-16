import { GlobalSearch } from '../GlobalSearch/GlobalSearch';
import { IconRadar } from '../icons';
import { MainTabs } from '../MainTabs/MainTabs';
import { MonitoringStatusBar } from '../MonitoringStatusBar/MonitoringStatusBar';
import styles from './AppHeader.module.css';

/** Header fisso: marchio + stato del monitoraggio, tab principali, ricerca globale. */
export function AppHeader() {
  return (
    <header className={styles.header}>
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
