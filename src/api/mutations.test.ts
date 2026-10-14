import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { applyDecision } from '../domain/history';
import { applyWatchStatus } from '../domain/watchlist';
import { makeTender, TODAY } from '../test/factories';
import { patchTenderInCache } from './mutations';
import { queryKeys } from './queries';
import type { Tender } from './types';

function setup() {
  const qc = new QueryClient();
  const a = makeTender({ id: 'a' });
  const b = makeTender({ id: 'b', watch_status: 'watching' });
  qc.setQueryData(queryKeys.today, [a, b]);
  qc.setQueryData(queryKeys.watch, [b]);
  qc.setQueryData(queryKeys.decided, []);
  qc.setQueryData(queryKeys.search('gara'), [a]);
  qc.setQueryData(queryKeys.tender('a'), a);
  return { qc, a, b };
}

const ids = (qc: QueryClient, key: readonly unknown[]) => (qc.getQueryData<Tender[]>(key) ?? []).map((t) => t.id);

describe('aggiornamento ottimistico della cache', () => {
  it('"Tieni d’occhio" aggiorna tutte le copie e aggiunge alla watchlist', () => {
    const { qc } = setup();
    patchTenderInCache(qc, 'a', (t) => applyWatchStatus(t, 'watching', TODAY), { watch: 'add' });
    expect(ids(qc, queryKeys.watch)).toEqual(['b', 'a']);
    expect(qc.getQueryData<Tender[]>(queryKeys.today)![0].watch_status).toBe('watching');
    expect(qc.getQueryData<Tender[]>(queryKeys.search('gara'))![0].watched_at).toBe(TODAY);
    expect(qc.getQueryData<Tender>(queryKeys.tender('a'))!.watch_status).toBe('watching');
  });

  it('rimuovere toglie dalla watchlist', () => {
    const { qc } = setup();
    patchTenderInCache(qc, 'b', (t) => applyWatchStatus(t, 'none', TODAY), { watch: 'remove' });
    expect(ids(qc, queryKeys.watch)).toEqual([]);
    expect(qc.getQueryData<Tender[]>(queryKeys.today)![1].watch_status).toBe('none');
  });

  it('una decisione entra subito nello storico', () => {
    const { qc } = setup();
    patchTenderInCache(qc, 'a', (t) => applyDecision(t, 'candidate', '', 'F. Ciano', TODAY), { decided: 'add' });
    const decided = qc.getQueryData<Tender[]>(queryKeys.decided)!;
    expect(decided.map((t) => t.id)).toEqual(['a']);
    expect(decided[0].decision).toEqual({ status: 'candidate', reason: '', decided_at: TODAY, decided_by: 'F. Ciano' });
  });

  it('lo snapshot permette di tornare allo stato precedente', () => {
    const { qc } = setup();
    const snapshot = patchTenderInCache(qc, 'b', (t) => applyWatchStatus(t, 'none', TODAY), { watch: 'remove' });
    snapshot.forEach(([key, data]) => qc.setQueryData(key, data));
    expect(ids(qc, queryKeys.watch)).toEqual(['b']);
  });
});
