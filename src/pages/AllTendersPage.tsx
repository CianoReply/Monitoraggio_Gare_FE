import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useMonitoringStatus, useOpenTenders } from '../api/queries';
import { useDetailNavigation } from '../app/useDetailNavigation';
import { useRetry } from '../app/useRetry';
import { useTenderActions } from '../app/useTenderActions';
import { useToday } from '../app/useToday';
import { AllTendersHeader } from '../components/AllTendersHeader/AllTendersHeader';
import { DigestSummary } from '../components/DigestSummary/DigestSummary';
import { FilterChips } from '../components/FilterChips/FilterChips';
import { IconInbox, IconRefresh, IconWarning } from '../components/icons';
import { Skeleton, SkeletonCard } from '../components/SkeletonCard/SkeletonCard';
import { StateMessage } from '../components/StateMessage/StateMessage';
import { TenderCard } from '../components/TenderCard/TenderCard';
import { TenderGrid } from '../components/TenderGrid/TenderGrid';
import { nextRunTime } from '../domain/monitoring';
import {
  digestCounts,
  filterToday,
  latestFilterLabel,
  latestPublicationDay,
  TODAY_FILTERS,
  todayFilterCounts,
  todayFilterLabel,
  type TodayFilterId,
} from '../domain/today';
import styles from './AllTendersPage.module.css';

/** Tutte le gare non scadute — HANDOFF.md §8.1, DECISIONS D70. */
export function AllTendersPage() {
  const today = useToday();
  const query = useOpenTenders();
  const status = useMonitoringStatus().data;
  const [filter, setFilter] = useState<TodayFilterId>('all');
  const { open } = useDetailNavigation();
  const actions = useTenderActions();
  const retry = useRetry();
  const navigate = useNavigate();

  const tenders = query.data ?? [];
  const items = filterToday(tenders, filter, today);
  const counts = todayFilterCounts(tenders, today);
  const digest = digestCounts(tenders, today);
  const latestLabel = latestFilterLabel(latestPublicationDay(tenders), today);

  return (
    <section className="sec">
      <AllTendersHeader />

      {query.isPending && (
        <div role="status" aria-busy="true" aria-label="Caricamento delle gare">
          <Skeleton height={30} width="min(640px, 100%)" style={{ marginBottom: 26 }} />
          <div className={styles.skelChips}>
            {[84, 112, 120, 116].map((w) => (
              <Skeleton key={w} height={40} width={w} radius={999} />
            ))}
          </div>
          <TenderGrid>
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <SkeletonCard key={k} />
            ))}
          </TenderGrid>
        </div>
      )}

      {query.isError && (
        <StateMessage
          variant="error"
          icon={<IconWarning />}
          title="Non è stato possibile caricare le gare."
          description="Il backend non ha risposto. Le gare in osservazione e lo storico restano disponibili."
          action={{ label: 'Riprova', onClick: retry, primary: true, icon: <IconRefresh /> }}
        />
      )}

      {query.isSuccess && tenders.length === 0 && (
        <StateMessage
          icon={<IconInbox />}
          title="Nessuna gara aperta."
          description={
            <>
              Il prossimo monitoraggio è previsto alle <span className="data">{nextRunTime(status)}</span>. Nel frattempo puoi seguire le gare già in osservazione.
            </>
          }
          action={{ label: 'Vai a In osservazione', onClick: () => navigate('/osservazione') }}
        />
      )}

      {query.isSuccess && tenders.length > 0 && (
        <>
          <DigestSummary total={digest.total} relevant={digest.relevant} expiring={digest.expiring} onFilter={setFilter} />
          <FilterChips
            items={TODAY_FILTERS.map((f) => ({ id: f.id, label: f.id === 'latest' ? latestLabel : f.label, count: counts[f.id], pressed: filter === f.id }))}
            onToggle={setFilter}
          />
          {items.length > 0 ? (
            <TenderGrid>
              {items.map((t, i) => (
                <TenderCard
                  key={t.id}
                  tender={t}
                  animationIndex={i}
                  onOpen={(x) => open(x.id)}
                  onToggleWatch={actions.toggleWatch}
                />
              ))}
            </TenderGrid>
          ) : (
            <StateMessage
              title="Nessuna gara corrisponde a questo filtro"
              description={`Tra le gare aperte nessuna rientra in “${filter === 'latest' ? latestLabel : todayFilterLabel(filter)}”.`}
              action={{ label: 'Mostra tutte', onClick: () => setFilter('all') }}
            />
          )}
        </>
      )}

      <Outlet />
    </section>
  );
}
