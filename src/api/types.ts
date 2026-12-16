// Contratti dell'API REST — HANDOFF.md §6. Non modificare senza allineare il backend.

export type ReportStatus = 'absent' | 'to_review' | 'verified';
export type WatchStatus = 'none' | 'watching' | 'to_deepen' | 'candidate' | 'discarded';
export type DecisionStatus = 'discarded' | 'monitored' | 'deepened' | 'candidate';
export type VerificationStatus = 'to_review' | 'verified';

export interface Tender {
  id: string;
  publication_number: string; // es. "612408-2026"
  title: string;
  buyer_name: string;
  cpv_codes: string[];
  estimated_value: number; // euro
  publication_date: string; // ISO date
  submission_deadline: string | null; // ISO datetime, es. "2026-10-25T12:00"; null se l'avviso non la indica
  relevance_score: 1 | 2 | 3 | 4 | 5;
  report_status: ReportStatus;
  watch_status: WatchStatus;
  watched_at?: string | null; // data di aggiunta in osservazione
  decision: Decision | null;
  documents: TenderDocument[];
  report: Report | null;
}

export interface Decision {
  status: DecisionStatus;
  reason: string;
  decided_at: string;
  decided_by: string;
}

export interface TenderDocument {
  name: string;
  status: 'downloaded' | 'unavailable';
  url: string; // per 'unavailable': link alla piattaforma dell'ente
  file_url?: string | null; // "/api/tenders/{id}/documents/{docId}/file" se scaricato
}

export type DocumentsDownloadOutcome = 'downloaded' | 'partial' | 'not_available' | 'retry_later' | 'not_relevant';

export interface DocumentsDownloadResponse {
  outcome: DocumentsDownloadOutcome;
  message: string; // in italiano, da mostrare così com'è
  downloaded_count: number;
  tender: Tender;
}

export interface Report {
  summary: string; // sintesi esecutiva, 3–5 righe
  fields: ReportField[];
}

export interface ReportField {
  id: string;
  group: 'key_info' | 'requirements';
  label: string;
  value: string;
  source_doc: string;
  source_page: number;
  verification_status: VerificationStatus;
  reviewer: string | null;
  reviewed_at: string | null;
  corrected?: boolean; // true se il valore è stato corretto dal revisore
}

export type MonitoringState = 'ok' | 'running' | 'failed';

export interface MonitoringStatus {
  state: MonitoringState;
  last_run_at: string; // ISO datetime
  next_run_at: string; // ISO datetime
}

export type TenderListQuery =
  | { open: true }
  | { watch: 'active' }
  | { decided: true };

export interface WatchUpdate {
  watch_status: WatchStatus;
}

export interface DecisionInput {
  status: DecisionStatus;
  reason?: string;
}

export type ReportFieldUpdate =
  | { verification_status: 'verified' }
  | { value: string; verification_status: 'verified' };
