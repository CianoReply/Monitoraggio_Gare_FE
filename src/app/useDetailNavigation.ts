import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { closeDetailUrl, detailUrl } from './navigation';

/** Apre/chiude il dettaglio come pannello sopra la lista corrente (…/gara/:id). */
export function useDetailNavigation() {
  const location = useLocation();
  const navigate = useNavigate();

  const open = useCallback(
    (id: string) => navigate(detailUrl(location.pathname, location.search, id), { state: location.state }),
    [navigate, location.pathname, location.search, location.state],
  );

  const close = useCallback(
    () => navigate(closeDetailUrl(location.pathname, location.search), { state: location.state }),
    [navigate, location.pathname, location.search, location.state],
  );

  return { open, close };
}
