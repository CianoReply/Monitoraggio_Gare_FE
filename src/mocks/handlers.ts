// Handler MSW che simulano l'API REST del §6, con latenza 400–700 ms.
// ?demo=caricamento | vuoto | errore (nell'URL della pagina) forza lo stato delle sezioni.
import { delay, http, HttpResponse, type HttpHandler } from 'msw';
import { API_BASE_URL } from '../api/client';
import type { DecisionInput, ReportFieldUpdate, TenderListQuery, WatchUpdate } from '../api/types';
import { todayIso } from '../domain/dates';
import { MockDb, parseDemo, type DemoState } from './db';

export interface HandlerOptions {
  db?: MockDb;
  latency?: boolean;
  demo?: () => DemoState;
}

const DECISIONS = ['discarded', 'monitored', 'deepened', 'candidate'];
const WATCH = ['none', 'watching', 'to_deepen', 'candidate', 'discarded'];

function listQuery(url: URL): TenderListQuery | null {
  if (url.searchParams.get('published') === 'today') return { published: 'today' };
  if (url.searchParams.get('watch') === 'active') return { watch: 'active' };
  if (url.searchParams.get('decided') === 'true') return { decided: true };
  return null;
}

const notFound = () => HttpResponse.json({ error: 'not_found' }, { status: 404 });
const badRequest = () => HttpResponse.json({ error: 'bad_request' }, { status: 400 });

export function createHandlers(options: HandlerOptions = {}): HttpHandler[] {
  const db = options.db ?? new MockDb(todayIso());
  const latency = options.latency ?? true;
  const demo = options.demo ?? (() => parseDemo(globalThis.location?.search ?? ''));
  const base = API_BASE_URL;

  const wait = async () => {
    if (latency) await delay(400 + Math.round(Math.random() * 300));
  };

  return [
    http.get(`${base}/monitoring/status`, async () => {
      await wait();
      return HttpResponse.json(db.status(demo()));
    }),

    http.get(`${base}/tenders`, async ({ request }) => {
      const query = listQuery(new URL(request.url));
      if (!query) return badRequest();
      const state = demo();
      if (state === 'caricamento') await delay('infinite');
      await wait();
      if (state === 'errore') return HttpResponse.json({ error: 'server_error' }, { status: 500 });
      if (state === 'vuoto') return HttpResponse.json([]);
      return HttpResponse.json(db.list(query));
    }),

    http.get(`${base}/tenders/:id`, async ({ params }) => {
      await wait();
      const t = db.get(String(params.id));
      return t ? HttpResponse.json(t) : notFound();
    }),

    http.get(`${base}/search`, async ({ request }) => {
      await wait();
      return HttpResponse.json(db.search(new URL(request.url).searchParams.get('q') ?? ''));
    }),

    http.put(`${base}/tenders/:id/watch`, async ({ params, request }) => {
      const body = (await request.json()) as WatchUpdate;
      if (!WATCH.includes(body?.watch_status)) return badRequest();
      await wait();
      const t = db.setWatch(String(params.id), body.watch_status);
      return t ? HttpResponse.json(t) : notFound();
    }),

    http.post(`${base}/tenders/:id/decision`, async ({ params, request }) => {
      const body = (await request.json()) as DecisionInput;
      if (!DECISIONS.includes(body?.status)) return badRequest();
      await wait();
      const t = db.setDecision(String(params.id), body);
      return t ? HttpResponse.json(t) : notFound();
    }),

    http.post(`${base}/tenders/:id/documents/download`, async ({ params }) => {
      if (latency) await delay(1800 + Math.round(Math.random() * 1200));
      const res = db.downloadDocuments(String(params.id));
      return res ? HttpResponse.json(res) : notFound();
    }),

    http.get(`${base}/tenders/:id/documents/:docId/file`, async ({ params }) => {
      await wait();
      const file = db.documentFile(String(params.id), Number(params.docId));
      if (!file) return notFound();
      if (file === 'not-downloaded') {
        return HttpResponse.json(
          { error: 'document_not_downloaded', message: 'Il documento non è ancora stato scaricato.' },
          { status: 409 },
        );
      }
      return new HttpResponse(`Documento di prova: ${file.name}`, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(`${file.name}.txt`)}`,
        },
      });
    }),

    http.patch(`${base}/tenders/:id/report/fields/:fieldId`, async ({ params, request }) => {
      const body = (await request.json()) as ReportFieldUpdate;
      if (body?.verification_status !== 'verified') return badRequest();
      if ('value' in body && typeof body.value !== 'string') return badRequest();
      await wait();
      const t = db.updateField(String(params.id), String(params.fieldId), body);
      if (t === 'no-field' || !t) return notFound();
      return HttpResponse.json(t);
    }),
  ];
}

export const handlers: HttpHandler[] = createHandlers();
