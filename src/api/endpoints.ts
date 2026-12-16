// Endpoint dell'API — HANDOFF.md §6. Unico punto in cui compaiono i percorsi.
import { request } from './client';
import type {
  DecisionInput,
  DocumentsDownloadResponse,
  MonitoringStatus,
  ReportFieldUpdate,
  Tender,
  TenderListQuery,
  WatchUpdate,
} from './types';

function listQueryString(query: TenderListQuery): string {
  if ('published' in query) return `published=${query.published}`;
  if ('watch' in query) return `watch=${query.watch}`;
  return 'decided=true';
}

export const api = {
  getMonitoringStatus: () => request<MonitoringStatus>('GET', '/monitoring/status'),

  listTenders: (query: TenderListQuery) => request<Tender[]>('GET', `/tenders?${listQueryString(query)}`),

  getTender: (id: string) => request<Tender>('GET', `/tenders/${encodeURIComponent(id)}`),

  search: (q: string) => request<Tender[]>('GET', `/search?q=${encodeURIComponent(q)}`),

  setWatch: (id: string, body: WatchUpdate) =>
    request<Tender>('PUT', `/tenders/${encodeURIComponent(id)}/watch`, body),

  setDecision: (id: string, body: DecisionInput) =>
    request<Tender>('POST', `/tenders/${encodeURIComponent(id)}/decision`, body),

  downloadDocuments: (id: string) =>
    request<DocumentsDownloadResponse>('POST', `/tenders/${encodeURIComponent(id)}/documents/download`),

  updateReportField: (id: string, fieldId: string, body: ReportFieldUpdate) =>
    request<Tender>(
      'PATCH',
      `/tenders/${encodeURIComponent(id)}/report/fields/${encodeURIComponent(fieldId)}`,
      body,
    ),
};
