import type { AgentResultTable } from '../../api/agent';
import { tableAmount, tableCount, tableDeadline } from '../../domain/agentTables';
import { tableTitle } from '../../domain/agentSteps';
import styles from './ResultTables.module.css';

interface ResultTablesProps {
  tables: AgentResultTable[];
  label: string;
  onTender?: (publicationNumber: string) => void;
}

const HEADERS = ['Id', 'Numero di pubblicazione', 'Titolo', 'Ente appaltante', 'Importo stimato', 'Scadenza'];

export function ResultTables({ tables, label, onTender }: ResultTablesProps) {
  const shown = tables.filter((table) => table.rows.length > 0);
  if (!shown.length) return null;
  return (
    <div className={styles.tables}>
      {shown.map((table, index) => {
        const title = tableTitle(table);
        const partial = table.rows.length < table.total;
        return (
          <section key={index} className={styles.block} aria-label={`${label}: ${title}`}>
            <div className={styles.head}>
              <p className={styles.title}>{title}</p>
              <p className={`data ${styles.count}`}>{tableCount(table)}</p>
            </div>
            <div className={styles.wrap} role="region" aria-label={`${title}: tabella con ${tableCount(table)}`} tabIndex={0}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    {HEADERS.map((header) => (
                      <th key={header} scope="col">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row) => (
                    <tr key={row.id}>
                      <td className="data">{row.id}</td>
                      <td className={`data ${styles.nowrap}`}>
                        {onTender ? (
                          <button type="button" className={`${styles.tender} data`} onClick={() => onTender(row.publication_number)} title={`Apri il dettaglio della gara ${row.publication_number}`}>
                            {row.publication_number}
                          </button>
                        ) : (
                          row.publication_number
                        )}
                      </td>
                      <td className={styles.wide}>{row.title || '—'}</td>
                      <td>{row.buyer || '—'}</td>
                      <td className={`data ${styles.nowrap} ${styles.num}`}>{tableAmount(row)}</td>
                      <td className={`data ${styles.deadline}`}>{tableDeadline(row.submission_deadline)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {partial && <p className={styles.note}>La tabella mostra le prime {table.rows.length} gare: restringi la domanda per vederle tutte.</p>}
          </section>
        );
      })}
      <p className={styles.source}>Tabelle copiate dai risultati di Radar Gare IT, senza passare dal modello.</p>
    </div>
  );
}
