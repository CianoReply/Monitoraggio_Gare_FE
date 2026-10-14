// Stato in memoria del backend simulato: vive per la durata della sessione del browser.
import type { DecisionInput, MonitoringStatus, ReportFieldUpdate, Tender, TenderListQuery, WatchStatus } from '../api/types';
import { CURRENT_USER } from '../app/useCurrentUser';
import { addDays } from '../domain/dates';
import { applyFieldUpdate, deriveReportStatus } from '../domain/report';
import { searchTenders } from '../domain/search';
import { isActiveWatch, selectActiveWatch } from '../domain/watchlist';
import { buildTenders } from './fixtures/tenders';

export type DemoState = 'normale' | 'caricamento' | 'vuoto' | 'errore';

export function parseDemo(search: string): DemoState {
  const v = new URLSearchParams(search).get('demo');
  return v === 'caricamento' || v === 'vuoto' || v === 'errore' ? v : 'normale';
}

export class MockDb {
  private tenders: Tender[];
  readonly today: string;

  constructor(today: string) {
    this.today = today;
    this.tenders = buildTenders(today);
  }

  private clone<T>(v: T): T {
    return structuredClone(v);
  }

  private replace(next: Tender): Tender {
    this.tenders = this.tenders.map((t) => (t.id === next.id ? next : t));
    return this.clone(next);
  }

  status(demo: DemoState): MonitoringStatus {
    if (demo === 'errore') {
      return { state: 'failed', last_run_at: `${this.today}T06:00`, next_run_at: `${addDays(this.today, 1)}T06:00` };
    }
    if (demo === 'caricamento') {
      return { state: 'running', last_run_at: `${this.today}T06:00`, next_run_at: `${addDays(this.today, 1)}T06:00` };
    }
    return { state: 'ok', last_run_at: `${this.today}T06:12`, next_run_at: `${addDays(this.today, 1)}T06:00` };
  }

  list(query: TenderListQuery): Tender[] {
    let out: Tender[];
    if ('published' in query) out = this.tenders.filter((t) => t.publication_date.slice(0, 10) === this.today);
    else if ('watch' in query) out = selectActiveWatch(this.tenders, this.today);
    else out = this.tenders.filter((t) => t.decision !== null);
    return this.clone(out);
  }

  get(id: string): Tender | null {
    const t = this.tenders.find((x) => x.id === id);
    return t ? this.clone(t) : null;
  }

  search(q: string): Tender[] {
    return this.clone(searchTenders(this.tenders, q, this.today));
  }

  setWatch(id: string, status: WatchStatus): Tender | null {
    const t = this.tenders.find((x) => x.id === id);
    if (!t) return null;
    const wasActive = isActiveWatch(t, this.today);
    const becomesActive = status !== 'none';
    return this.replace({
      ...t,
      watch_status: status,
      // la data di aggiunta resta quella originale finché la gara non esce dall'osservazione
      watched_at: becomesActive && !wasActive ? this.today : t.watched_at,
    });
  }

  setDecision(id: string, input: DecisionInput): Tender | null {
    const t = this.tenders.find((x) => x.id === id);
    if (!t) return null;
    return this.replace({
      ...t,
      decision: { status: input.status, reason: input.reason ?? '', decided_at: this.today, decided_by: CURRENT_USER.name },
    });
  }

  updateField(id: string, fieldId: string, update: ReportFieldUpdate): Tender | null | 'no-field' {
    const t = this.tenders.find((x) => x.id === id);
    if (!t) return null;
    if (!t.report || !t.report.fields.some((f) => f.id === fieldId)) return 'no-field';
    const report = applyFieldUpdate(t.report, fieldId, update, CURRENT_USER.name, this.today);
    return this.replace({ ...t, report, report_status: deriveReportStatus(report) });
  }
}
