import { useMonitoringStatus } from '../../api/queries';
import { useToday } from '../../app/useToday';
import { monitoringLabel } from '../../domain/monitoring';
import styles from './MonitoringStatusBar.module.css';

/** Stato del monitoraggio: ok (cerchio verde), in corso (ambra pulsante), fallito (quadrato rosso). */
export function MonitoringStatusBar() {
  const today = useToday();
  const { data } = useMonitoringStatus();
  const info = data ? monitoringLabel(data, today) : null;
  const toneClass = info?.tone === 'failed' ? styles.failed : info?.tone === 'running' ? styles.running : '';

  return (
    <span className={`${styles.status} ${toneClass} ${info ? '' : styles.pending}`} role="status">
      <span className={styles.dot} aria-hidden="true" />
      <span>{info ? info.label : 'Ultimo aggiornamento'}</span>
    </span>
  );
}
