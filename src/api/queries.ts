// Hook TanStack Query: cache, caricamento ed errore per sezione. Usano solo `api` (endpoints.ts).
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './endpoints';
import type { Tender } from './types';

export const queryKeys = {
  monitoring: ['monitoring'] as const,
  lists: ['tenders'] as const,
  today: ['tenders', 'today'] as const,
  watch: ['tenders', 'watch'] as const,
  decided: ['tenders', 'decided'] as const,
  tender: (id: string) => ['tender', id] as const,
  searchAll: ['search'] as const,
  search: (q: string) => ['search', q] as const,
};

export function useMonitoringStatus() {
  return useQuery({ queryKey: queryKeys.monitoring, queryFn: api.getMonitoringStatus });
}

export function useTodayTenders() {
  return useQuery({ queryKey: queryKeys.today, queryFn: () => api.listTenders({ published: 'today' }) });
}

export function useWatchlistTenders() {
  return useQuery({ queryKey: queryKeys.watch, queryFn: () => api.listTenders({ watch: 'active' }) });
}

export function useDecidedTenders() {
  return useQuery({ queryKey: queryKeys.decided, queryFn: () => api.listTenders({ decided: true }) });
}

/** Dettaglio completo; mentre arriva usa la copia già presente nelle liste, così il pannello si apre subito. */
export function useTender(id: string | undefined) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: queryKeys.tender(id ?? ''),
    queryFn: () => api.getTender(id!),
    enabled: !!id,
    placeholderData: () => {
      for (const key of [queryKeys.lists, queryKeys.searchAll]) {
        for (const [, list] of qc.getQueriesData<Tender[]>({ queryKey: key })) {
          const hit = Array.isArray(list) ? list.find((t) => t.id === id) : undefined;
          if (hit) return hit;
        }
      }
      return undefined;
    },
  });
}

export function useSearchTenders(q: string) {
  const query = q.trim();
  return useQuery({
    queryKey: queryKeys.search(query),
    queryFn: () => api.search(query),
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
  });
}
