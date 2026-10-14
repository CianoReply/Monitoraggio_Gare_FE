// Hook TanStack Query: cache, caricamento ed errore per sezione. Usano solo `api` (endpoints.ts).
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from './endpoints';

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

export function useTender(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.tender(id ?? ''),
    queryFn: () => api.getTender(id!),
    enabled: !!id,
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
