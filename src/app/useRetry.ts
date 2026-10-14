import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { queryKeys } from '../api/queries';

/**
 * "Riprova": ricarica i dati delle sezioni mostrando di nuovo il caricamento.
 * Se l'errore era forzato con ?demo=, il parametro viene rimosso (DECISIONS.md D3).
 */
export function useRetry() {
  const qc = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();

  return useCallback(() => {
    const params = new URLSearchParams(location.search);
    if (params.has('demo')) {
      params.delete('demo');
      const qs = params.toString();
      navigate(`${location.pathname}${qs ? `?${qs}` : ''}`, { replace: true, state: location.state });
    }
    void qc.resetQueries({ queryKey: queryKeys.lists });
    void qc.invalidateQueries({ queryKey: queryKeys.monitoring });
  }, [qc, location.pathname, location.search, location.state, navigate]);
}
