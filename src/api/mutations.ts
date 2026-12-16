// Mutazioni con aggiornamento ottimistico (§6): la cache cambia subito in tutte le liste,
// nel dettaglio e nei risultati di ricerca; in caso di errore torna allo stato precedente,
// a operazione conclusa si riallinea con il server.
import { useMutation, useQueryClient, type QueryClient, type QueryKey } from '@tanstack/react-query';
import { useCurrentUser } from '../app/useCurrentUser';
import { useToday } from '../app/useToday';
import { applyDecision } from '../domain/history';
import { applyFieldUpdateToTender } from '../domain/report';
import { applyWatchStatus, isActiveWatch } from '../domain/watchlist';
import { api } from './endpoints';
import { queryKeys } from './queries';
import type { DecisionStatus, ReportFieldUpdate, Tender, WatchStatus } from './types';

type Snapshot = [QueryKey, unknown][];

/** Modifica ogni copia in cache della gara `id`; `membership` aggiunge/rimuove dalle liste. */
export function patchTenderInCache(
  qc: QueryClient,
  id: string,
  patch: (t: Tender) => Tender,
  membership: { watch?: 'add' | 'remove'; decided?: 'add' } = {},
): Snapshot {
  const snapshot: Snapshot = [];
  const touched = [
    ...qc.getQueriesData<Tender[]>({ queryKey: queryKeys.lists }),
    ...qc.getQueriesData<Tender[]>({ queryKey: queryKeys.searchAll }),
  ];
  let source: Tender | undefined = qc.getQueryData<Tender>(queryKeys.tender(id));
  for (const [, list] of touched) source ??= list?.find((t) => t.id === id);
  const next = source ? patch(source) : undefined;

  for (const [key, list] of touched) {
    if (!Array.isArray(list)) continue;
    snapshot.push([key, list]);
    let out = list.map((t) => (t.id === id ? patch(t) : t));
    const isWatch = key[1] === 'watch';
    const isDecided = key[1] === 'decided';
    if (isWatch && membership.watch === 'remove') out = out.filter((t) => t.id !== id);
    if (next && ((isWatch && membership.watch === 'add') || (isDecided && membership.decided === 'add')) && !out.some((t) => t.id === id)) {
      out = [...out, next];
    }
    qc.setQueryData(key, out);
  }

  const detail = qc.getQueryData<Tender>(queryKeys.tender(id));
  if (detail) {
    snapshot.push([queryKeys.tender(id), detail]);
    qc.setQueryData(queryKeys.tender(id), patch(detail));
  }
  return snapshot;
}

function restore(qc: QueryClient, snapshot: Snapshot | undefined) {
  snapshot?.forEach(([key, data]) => qc.setQueryData(key, data));
}

async function cancelTenderQueries(qc: QueryClient, id: string) {
  await Promise.all([
    qc.cancelQueries({ queryKey: queryKeys.lists }),
    qc.cancelQueries({ queryKey: queryKeys.searchAll }),
    qc.cancelQueries({ queryKey: queryKeys.tender(id) }),
  ]);
}

function invalidateTender(qc: QueryClient, id: string) {
  return Promise.all([
    qc.invalidateQueries({ queryKey: queryKeys.lists }),
    qc.invalidateQueries({ queryKey: queryKeys.searchAll }),
    qc.invalidateQueries({ queryKey: queryKeys.tender(id) }),
  ]);
}

/** Aggiunge, contrassegna o rimuove (`none`) una gara dall'osservazione. */
export function useSetWatch() {
  const qc = useQueryClient();
  const today = useToday();
  return useMutation({
    mutationFn: ({ tender, status }: { tender: Tender; status: WatchStatus }) => api.setWatch(tender.id, { watch_status: status }),
    onMutate: async ({ tender, status }) => {
      await cancelTenderQueries(qc, tender.id);
      const after = applyWatchStatus(tender, status, today);
      return patchTenderInCache(qc, tender.id, (t) => applyWatchStatus(t, status, today), {
        watch: isActiveWatch(after, today) ? 'add' : 'remove',
      });
    },
    onError: (_e, _v, snapshot) => restore(qc, snapshot),
    onSettled: (_d, _e, { tender }) => invalidateTender(qc, tender.id),
  });
}

/** Registra una decisione (data oggi, utente corrente): compare subito in Storico. */
export function useSetDecision() {
  const qc = useQueryClient();
  const today = useToday();
  const user = useCurrentUser();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: DecisionStatus }) => api.setDecision(id, { status }),
    onMutate: async ({ id, status }) => {
      await cancelTenderQueries(qc, id);
      return patchTenderInCache(qc, id, (t) => applyDecision(t, status, '', user.name, today), { decided: 'add' });
    },
    onError: (_e, _v, snapshot) => restore(qc, snapshot),
    onSettled: (_d, _e, { id }) => invalidateTender(qc, id),
  });
}

/** Conferma o corregge un campo del report: lo stato del report si ricalcola ovunque. */
export function useUpdateReportField() {
  const qc = useQueryClient();
  const today = useToday();
  const user = useCurrentUser();
  return useMutation({
    mutationFn: ({ id, fieldId, update }: { id: string; fieldId: string; update: ReportFieldUpdate }) =>
      api.updateReportField(id, fieldId, update),
    onMutate: async ({ id, fieldId, update }) => {
      await cancelTenderQueries(qc, id);
      return patchTenderInCache(qc, id, (t) => applyFieldUpdateToTender(t, fieldId, update, user.name, today));
    },
    onError: (_e, _v, snapshot) => restore(qc, snapshot),
    onSettled: (_d, _e, { id }) => invalidateTender(qc, id),
  });
}

/** "Scarica allegati": il backend scarica subito e restituisce la gara aggiornata, che sostituisce ogni copia in cache. */
export function useDownloadDocuments() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.downloadDocuments(id),
    onSuccess: (res, id) => {
      patchTenderInCache(qc, id, () => res.tender);
      qc.setQueryData(queryKeys.tender(id), res.tender);
    },
    onSettled: (_d, _e, id) => invalidateTender(qc, id),
  });
}
