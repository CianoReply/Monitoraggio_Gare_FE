// Stato in memoria del backend simulato: vive per la durata della sessione del browser.
import type { DecisionInput, DocumentsDownloadOutcome, DocumentsDownloadResponse, MonitoringStatus, ReportFieldUpdate, Tender, TenderListQuery, WatchStatus } from '../api/types';
import { CURRENT_USER } from '../app/useCurrentUser';
import { addDays, compareDeadlines, daysLeft } from '../domain/dates';
import { applyDecision } from '../domain/history';
import { applyFieldUpdateToTender } from '../domain/report';
import { searchTenders } from '../domain/search';
import { applyWatchStatus, selectActiveWatch } from '../domain/watchlist';
import { buildTenders, documentFilePath, PLATFORM_URL } from './fixtures/tenders';

/** Esiti fissi per mostrare ogni caso di "Scarica allegati"; le altre gare rilevanti scaricano tutto. */
const DOWNLOAD_OUTCOMES: Record<string, DocumentsDownloadOutcome> = { t02: 'not_available', t05: 'partial', t10: 'retry_later' };

/** Gare non scadute (oggi compreso), dalla più pertinente e poi dalla scadenza più vicina. */
function selectOpen(tenders: Tender[], today: string): Tender[] {
  return tenders
    .filter((t) => daysLeft(t.submission_deadline, today) >= 0)
    .sort((a, b) => b.relevance_score - a.relevance_score || compareDeadlines(a.submission_deadline, b.submission_deadline));
}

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

  private find(id: string): Tender | undefined {
    return this.tenders.find((x) => x.id === id);
  }

  private replace(next: Tender): Tender {
    this.tenders = this.tenders.map((t) => (t.id === next.id ? next : t));
    return this.clone(next);
  }

  status(demo: DemoState): MonitoringStatus {
    const next = `${addDays(this.today, 1)}T06:00`;
    if (demo === 'errore') return { state: 'failed', last_run_at: `${this.today}T06:00`, next_run_at: next };
    if (demo === 'caricamento') return { state: 'running', last_run_at: `${this.today}T06:00`, next_run_at: next };
    return { state: 'ok', last_run_at: `${this.today}T06:12`, next_run_at: next };
  }

  list(query: TenderListQuery): Tender[] {
    let out: Tender[];
    if ('open' in query) out = selectOpen(this.tenders, this.today);
    else if ('watch' in query) out = selectActiveWatch(this.tenders, this.today);
    else out = this.tenders.filter((t) => t.decision !== null);
    return this.clone(out);
  }

  get(id: string): Tender | null {
    const t = this.find(id);
    return t ? this.clone(t) : null;
  }

  search(q: string): Tender[] {
    return this.clone(searchTenders(this.tenders, q, this.today));
  }

  setWatch(id: string, status: WatchStatus): Tender | null {
    const t = this.find(id);
    return t ? this.replace(applyWatchStatus(t, status, this.today)) : null;
  }

  setDecision(id: string, input: DecisionInput): Tender | null {
    const t = this.find(id);
    return t ? this.replace(applyDecision(t, input.status, input.reason ?? '', CURRENT_USER.name, this.today)) : null;
  }

  updateField(id: string, fieldId: string, update: ReportFieldUpdate): Tender | null | 'no-field' {
    const t = this.find(id);
    if (!t) return null;
    if (!t.report || !t.report.fields.some((f) => f.id === fieldId)) return 'no-field';
    return this.replace(applyFieldUpdateToTender(t, fieldId, update, CURRENT_USER.name, this.today));
  }

  downloadDocuments(id: string): DocumentsDownloadResponse | null {
    const t = this.find(id);
    if (!t) return null;
    const outcome: DocumentsDownloadOutcome = t.relevance_score <= 2 ? 'not_relevant' : (DOWNLOAD_OUTCOMES[id] ?? 'downloaded');
    if (outcome === 'not_relevant') {
      return { outcome, message: 'La gara non è tra quelle rilevanti: gli allegati non vengono scaricati.', downloaded_count: 0, tender: this.clone(t) };
    }
    if (outcome === 'not_available') {
      return {
        outcome,
        message: `La piattaforma dell'ente non consente il download automatico degli allegati. Puoi scaricarli dalla pagina della gara: ${PLATFORM_URL}`,
        downloaded_count: 0,
        tender: this.clone(t),
      };
    }
    if (outcome === 'retry_later') {
      return { outcome, message: "La piattaforma dell'ente non risponde in questo momento. Riprova tra qualche minuto.", downloaded_count: 0, tender: this.clone(t) };
    }
    const missing = t.documents.filter((d) => d.status === 'unavailable');
    const fetched = outcome === 'partial' ? [] : missing;
    const documents = t.documents.map((d, i) =>
      fetched.includes(d) ? { ...d, status: 'downloaded' as const, file_url: documentFilePath(t.id, i) } : d,
    );
    const downloaded = documents.filter((d) => d.status === 'downloaded').length;
    const next = this.replace({ ...t, documents });
    const message =
      outcome === 'partial'
        ? `Scaricati ${downloaded} allegati su ${documents.length}: ${missing.map((d) => d.name).join(', ')} non è disponibile. Puoi trovarlo su ${PLATFORM_URL}`
        : `Scaricati ${downloaded} allegati su ${documents.length}.`;
    return { outcome, message, downloaded_count: fetched.length, tender: next };
  }

  documentFile(id: string, index: number): { name: string } | 'not-downloaded' | null {
    const doc = this.find(id)?.documents[index - 1];
    if (!doc) return null;
    return doc.status === 'downloaded' ? { name: doc.name } : 'not-downloaded';
  }
}
