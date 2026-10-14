import { HISTORY_OPTIONS, type HistoryFilterKey, type HistoryFilters as Filters, type SelectOption } from '../../domain/history';
import styles from './HistoryFilters.module.css';

interface HistoryFiltersProps {
  value: Filters;
  buyers: SelectOption[];
  onChange: (key: HistoryFilterKey, value: string) => void;
}

const FIELDS: { key: HistoryFilterKey; label: string }[] = [
  { key: 'period', label: 'Periodo' },
  { key: 'outcome', label: 'Esito' },
  { key: 'buyer', label: 'Ente' },
  { key: 'cpv', label: 'CPV' },
  { key: 'value', label: 'Importo' },
  { key: 'score', label: 'Punteggio' },
];

/** 6 select etichettate, combinate tra loro. */
export function HistoryFilters({ value, buyers, onChange }: HistoryFiltersProps) {
  return (
    <div className={styles.filters} role="group" aria-label="Filtri storico">
      {FIELDS.map(({ key, label }) => {
        const options = key === 'buyer' ? buyers : HISTORY_OPTIONS[key];
        return (
          <label key={key} className={styles.field}>
            {label}
            <select value={value[key]} onChange={(e) => onChange(key, e.target.value)}>
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        );
      })}
    </div>
  );
}
