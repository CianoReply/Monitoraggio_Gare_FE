// Ricerca globale ↔ URL: /cerca?q=… sostituisce il contenuto della sezione, i tab restano visibili.
import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { listPath, searchUrl, sectionOfPath, type NavState } from './navigation';

export function useSearchNavigation() {
  const location = useLocation();
  const navigate = useNavigate();
  const onSearch = sectionOfPath(location.pathname) === 'cerca';
  const query = onSearch ? (new URLSearchParams(location.search).get('q') ?? '') : '';
  const from = (location.state as NavState | null)?.from ?? '/tutte';

  /** Imposta la query: entra in /cerca (ricordando la sezione di partenza) o la aggiorna. */
  const setQuery = useCallback(
    (q: string) => {
      if (q.trim() === '') {
        if (onSearch) navigate(from);
        return;
      }
      if (onSearch) navigate(searchUrl(q), { replace: true, state: { from } satisfies NavState });
      else navigate(searchUrl(q), { state: { from: `${listPath(location.pathname)}${location.search}` } satisfies NavState });
    },
    [navigate, onSearch, from, location.pathname, location.search],
  );

  /** "Chiudi ricerca" / "Torna alla sezione": svuota la query e torna alla sezione di partenza. */
  const close = useCallback(() => navigate(from), [navigate, from]);

  return { query, onSearch, setQuery, close };
}
