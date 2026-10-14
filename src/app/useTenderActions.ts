import { useCallback } from 'react';
import { useSetWatch } from '../api/mutations';
import type { Tender } from '../api/types';
import { useToast } from '../components/Toast/toastContext';
import { isActiveWatch, toggleMark, type WatchMark } from '../domain/watchlist';
import { useToday } from './useToday';

/** Azioni di osservazione comuni a card e dettaglio, con i Toast del §8.2. */
export function useTenderActions() {
  const setWatch = useSetWatch();
  const toast = useToast();
  const today = useToday();

  const toggleWatch = useCallback(
    (t: Tender) => {
      if (isActiveWatch(t, today)) {
        setWatch.mutate({ tender: t, status: 'none' });
        toast('Rimossa da “In osservazione”');
      } else {
        setWatch.mutate({ tender: t, status: 'watching' });
        toast('Aggiunta a “In osservazione”');
      }
    },
    [setWatch, toast, today],
  );

  const mark = useCallback(
    (t: Tender, m: WatchMark) => setWatch.mutate({ tender: t, status: toggleMark(t.watch_status, m) }),
    [setWatch],
  );

  const remove = useCallback(
    (t: Tender) => {
      setWatch.mutate({ tender: t, status: 'none' });
      toast('Rimossa da “In osservazione”');
    },
    [setWatch, toast],
  );

  return { toggleWatch, mark, remove };
}
