import { useEffect, useRef, useState } from 'react';
import { useSearchNavigation } from '../../app/useSearchNavigation';
import { IconClose, IconSearch } from '../icons';
import styles from './GlobalSearch.module.css';

const DEBOUNCE_MS = 200;

/** Campo di ricerca globale a pillola, con debounce di 200 ms e bottone × per svuotare. */
export function GlobalSearch() {
  const { query, setQuery } = useSearchNavigation();
  const [value, setValue] = useState(query);
  const pushed = useRef(query);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const input = useRef<HTMLInputElement>(null);

  // Allinea il campo quando la query cambia dall'esterno (click su un tab, "Chiudi ricerca", URL diretto).
  useEffect(() => {
    if (query !== pushed.current) {
      pushed.current = query;
      setValue(query);
    }
  }, [query]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const push = (q: string) => {
    pushed.current = q.trim() === '' ? '' : q;
    setQuery(q);
  };

  const onChange = (q: string) => {
    setValue(q);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => push(q), DEBOUNCE_MS);
  };

  const clear = () => {
    clearTimeout(timer.current);
    setValue('');
    push('');
    input.current?.focus();
  };

  return (
    <div className={styles.search} role="search">
      <label className="sr" htmlFor="global-search">
        Cerca gare
      </label>
      <IconSearch className={styles.icon} />
      <input
        ref={input}
        id="global-search"
        className={styles.input}
        type="search"
        placeholder="Cerca gara, ente, CPV o n. TED"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value.length > 0 && (
        <button type="button" className={styles.clear} aria-label="Cancella ricerca" onClick={clear}>
          <IconClose />
        </button>
      )}
    </div>
  );
}
