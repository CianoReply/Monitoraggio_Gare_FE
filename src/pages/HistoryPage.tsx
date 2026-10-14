import { Outlet, useSearchParams } from 'react-router-dom';
import { useDecidedTenders } from '../api/queries';
import { useDetailNavigation } from '../app/useDetailNavigation';
import { useRetry } from '../app/useRetry';
import { useToday } from '../app/useToday';
import { DecisionHistoryList, DecisionHistoryListSkeleton } from '../components/DecisionHistoryList/DecisionHistoryList';
import { HistoryFilters } from '../components/HistoryFilters/HistoryFilters';
import { IconDocLines, IconWarning } from '../components/icons';
import { StateMessage } from '../components/StateMessage/StateMessage';
import {
  buyerOptions,
  DEFAULT_HISTORY_FILTERS,
  filterHistory,
  hasActiveHistoryFilters,
  historyFiltersFromParams,
  historyFiltersToParams,
  type HistoryFilterKey,
  type HistoryFilters as Filters,
} from '../domain/history';

const FILTER_PARAMS = ['periodo', 'esito', 'ente', 'cpv', 'importo', 'punteggio'];

/** Storico decisioni — HANDOFF.md §8.4. I filtri vivono nella query string. */
export function HistoryPage() {
  const today = useToday();
  const query = useDecidedTenders();
  const [params, setParams] = useSearchParams();
  const { open } = useDetailNavigation();
  const retry = useRetry();

  const filters = historyFiltersFromParams(params);
  const tenders = query.data ?? [];
  const items = filterHistory(tenders, filters, today);
  const anyActive = hasActiveHistoryFilters(filters);

  const apply = (next: Filters) => {
    const p = new URLSearchParams(params);
    FILTER_PARAMS.forEach((k) => p.delete(k));
    historyFiltersToParams(next).forEach((v, k) => p.set(k, v));
    setParams(p, { replace: true });
  };
  const change = (key: HistoryFilterKey, value: string) => apply({ ...filters, [key]: value } as Filters);
  const reset = () => apply(DEFAULT_HISTORY_FILTERS);

  return (
    <section className="sec">
      <header className="page-head">
        <div>
          <h1 className="title">Storico decisioni</h1>
          <p className="sub">Gare valutate e relativi esiti</p>
        </div>
        {query.isSuccess && anyActive && (
          <button type="button" className="btn btn-quiet" onClick={reset}>
            Azzera filtri
          </button>
        )}
      </header>

      {query.isPending && <DecisionHistoryListSkeleton />}

      {query.isError && (
        <StateMessage
          variant="error"
          icon={<IconWarning />}
          title="Impossibile caricare lo storico decisioni."
          description="Riprova tra qualche istante."
          action={{ label: 'Riprova', onClick: retry, primary: true }}
        />
      )}

      {query.isSuccess && tenders.length === 0 && (
        <StateMessage
          icon={<IconDocLines />}
          title="Nessuna decisione registrata"
          description="Quando il team contrassegna una gara come scartata, monitorata, approfondita o candidata, la decisione compare qui con data e motivazione."
        />
      )}

      {query.isSuccess && tenders.length > 0 && (
        <>
          <HistoryFilters value={filters} buyers={buyerOptions(tenders)} onChange={change} />
          {items.length > 0 ? (
            <DecisionHistoryList tenders={items} onOpen={(t) => open(t.id)} />
          ) : (
            <StateMessage
              title="Nessuna decisione con questi filtri"
              description="Prova ad ampliare il periodo o a rimuovere un filtro."
              action={{ label: 'Azzera filtri', onClick: reset }}
            />
          )}
        </>
      )}

      <Outlet />
    </section>
  );
}
