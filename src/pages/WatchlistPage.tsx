import { useState } from 'react';
import { Outlet, useNavigate, useSearchParams } from 'react-router-dom';
import { useWatchlistTenders } from '../api/queries';
import { useDetailNavigation } from '../app/useDetailNavigation';
import { useRetry } from '../app/useRetry';
import { useTenderActions } from '../app/useTenderActions';
import { useToday } from '../app/useToday';
import { DeadlineCalendar, type CalendarMode } from '../components/DeadlineCalendar/DeadlineCalendar';
import { FilterChips } from '../components/FilterChips/FilterChips';
import { IconCalendar, IconEye, IconPipeline, IconWarning } from '../components/icons';
import { StateMessage } from '../components/StateMessage/StateMessage';
import { ViewToggle } from '../components/ViewToggle/ViewToggle';
import { WatchlistSection, WatchlistSectionSkeleton } from '../components/WatchlistSection/WatchlistSection';
import { monthOf, monthParam, parseMonthParam, shiftMonth } from '../domain/calendar';
import { applyWatchFilters, groupLanes, WATCH_FILTERS, watchFilterCounts, type WatchFilterId } from '../domain/watchlist';

type View = 'pipeline' | 'calendar';

/** Gare in osservazione — HANDOFF.md §8.2 (pipeline) e §8.3 (calendario). */
export function WatchlistPage({ view }: { view: View }) {
  const today = useToday();
  const query = useWatchlistTenders();
  const [active, setActive] = useState<ReadonlySet<WatchFilterId>>(new Set());
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { open } = useDetailNavigation();
  const actions = useTenderActions();
  const retry = useRetry();

  const tenders = query.data ?? [];
  const mode: CalendarMode = params.get('vista') === 'settimane' ? 'settimane' : 'mese';
  const month = parseMonthParam(params.get('mese')) ?? monthOf(today);

  const toggleFilter = (id: WatchFilterId) =>
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const setCalendar = (next: { vista?: CalendarMode; mese?: string }) => {
    const p = new URLSearchParams(params);
    if (next.vista) p.set('vista', next.vista);
    if (next.mese) p.set('mese', next.mese);
    setParams(p, { replace: true });
  };

  const counts = watchFilterCounts(tenders, today);
  const lanes = groupLanes(applyWatchFilters(tenders, active, today), today, active.size > 0);

  return (
    <section className="sec">
      <header className="page-head">
        <div>
          <h1 className="title">Gare in osservazione</h1>
          <p className="sub">Opportunità seguite dal team</p>
        </div>
        <ViewToggle<View>
          ariaLabel="Vista"
          value={view}
          onChange={(v) => navigate(v === 'pipeline' ? '/osservazione' : '/osservazione/calendario')}
          options={[
            { id: 'pipeline', label: 'Pipeline', icon: <IconPipeline /> },
            { id: 'calendar', label: 'Calendario scadenze', icon: <IconCalendar /> },
          ]}
        />
      </header>

      {query.isPending && <WatchlistSectionSkeleton />}

      {query.isError && (
        <StateMessage
          variant="error"
          icon={<IconWarning />}
          title="Impossibile caricare le gare in osservazione."
          description="Il servizio non ha risposto. I dati non sono andati persi."
          action={{ label: 'Riprova', onClick: retry, primary: true }}
        />
      )}

      {query.isSuccess && tenders.length === 0 && (
        <StateMessage
          icon={<IconEye size={24} />}
          title="Nessuna gara in osservazione"
          description="Usa “Tieni d’occhio” su una gara del resoconto di oggi per seguirla qui, insieme alle sue scadenze."
          action={{ label: 'Vai al resoconto di oggi', onClick: () => navigate('/oggi') }}
        />
      )}

      {query.isSuccess && tenders.length > 0 && view === 'pipeline' && (
        <>
          <FilterChips
            items={WATCH_FILTERS.map((f) => ({ id: f.id, label: f.label, count: counts[f.id], pressed: active.has(f.id) }))}
            onToggle={toggleFilter}
          />
          <WatchlistSection lanes={lanes} onOpen={(t) => open(t.id)} onMark={actions.mark} onRemove={actions.remove} />
        </>
      )}

      {query.isSuccess && tenders.length > 0 && view === 'calendar' && (
        <DeadlineCalendar
          tenders={tenders}
          today={today}
          mode={mode}
          month={month}
          onModeChange={(vista) => setCalendar({ vista })}
          onMonthChange={(delta) => setCalendar({ vista: 'mese', mese: monthParam(shiftMonth(month, delta)) })}
          onOpen={(t) => open(t.id)}
        />
      )}

      <Outlet />
    </section>
  );
}
