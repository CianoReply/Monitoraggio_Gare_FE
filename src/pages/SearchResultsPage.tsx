import { Outlet } from 'react-router-dom';
import { useSearchTenders } from '../api/queries';
import { useDetailNavigation } from '../app/useDetailNavigation';
import { useSearchNavigation } from '../app/useSearchNavigation';
import { useTenderActions } from '../app/useTenderActions';
import { IconSearchOff } from '../components/icons';
import { StateMessage } from '../components/StateMessage/StateMessage';
import { TenderCard } from '../components/TenderCard/TenderCard';
import { TenderGrid } from '../components/TenderGrid/TenderGrid';
import { formatResultCount } from '../domain/format';
import { noResultsMessage } from '../domain/search';

/** Risultati della ricerca globale — HANDOFF.md §8.6. Sostituiscono il contenuto della sezione. */
export function SearchResultsPage() {
  const { query, close } = useSearchNavigation();
  const search = useSearchTenders(query);
  const { open } = useDetailNavigation();
  const actions = useTenderActions();
  const results = search.data ?? [];
  const ready = search.isSuccess;

  return (
    <section className="sec" aria-live="polite">
      <header className="page-head">
        <div>
          <p className="eyebrow">Ricerca in Tutte, In osservazione e Storico decisioni</p>
          <h1 className="title">Risultati per “{query}”</h1>
          <p className="sub data">{ready ? formatResultCount(results.length) : ' '}</p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={close}>
          Chiudi ricerca
        </button>
      </header>

      {ready && results.length > 0 && (
        <TenderGrid>
          {results.map((t, i) => (
            <TenderCard
              key={t.id}
              tender={t}
              variant="search"
              animationIndex={i}
              onOpen={(x) => open(x.id)}
              onToggleWatch={actions.toggleWatch}
            />
          ))}
        </TenderGrid>
      )}

      {ready && results.length === 0 && (
        <StateMessage
          icon={<IconSearchOff />}
          title={noResultsMessage(query)}
          description="Puoi cercare per parole del titolo, nome dell’ente, codice CPV (es. 72200000) o numero di pubblicazione TED."
          action={{ label: 'Torna alla sezione', onClick: close }}
        />
      )}

      <Outlet />
    </section>
  );
}
