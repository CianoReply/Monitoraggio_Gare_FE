import type { Report } from '../../api/types';
import { reportFooterText } from '../../domain/report';
import { IconInfo } from '../icons';
import styles from './ReportFooter.module.css';

/** Nota obbligatoria sull'origine IA del contenuto e sul suo stato di revisione. */
export function ReportFooter({ report }: { report: Report | null }) {
  return (
    <footer className={styles.foot}>
      <IconInfo />
      <span>{reportFooterText(report)}</span>
    </footer>
  );
}
