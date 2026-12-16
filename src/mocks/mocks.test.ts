import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { DocumentsDownloadResponse, MonitoringStatus, Tender } from '../api/types';
import { deriveReportStatus } from '../domain/report';
import { digestCounts } from '../domain/today';
import { MockDb, parseDemo, type DemoState } from './db';
import { buildTenders } from './fixtures/tenders';
import { createHandlers } from './handlers';

const TODAY = '2026-10-13';

describe('fixture (§6)', () => {
  const all = buildTenders(TODAY);
  const byId = Object.fromEntries(all.map((t) => [t.id, t]));

  it('contiene le 13 gare, con 11 campi per ogni report', () => {
    expect(all.map((t) => t.id)).toEqual(['t01', 't02', 't03', 't04', 't05', 't06', 't07', 't08', 't09', 't10', 't11', 't12', 't13']);
    for (const t of all) if (t.report) expect(t.report.fields).toHaveLength(11);
    expect(all.filter((t) => !t.report).map((t) => t.id)).toEqual(['t02', 't04', 't06', 't11']);
  });

  it('espande i campi con fonti e pagine del prototipo', () => {
    const f = byId.t01.report!.fields;
    expect(f.map((x) => `${x.label}|${x.source_doc}|${x.source_page}`)).toEqual([
      'Scadenza offerte|Disciplinare di gara.pdf|4',
      'Scadenza chiarimenti|Disciplinare di gara.pdf|5',
      'Sopralluogo|Disciplinare di gara.pdf|6',
      'Importo a base d’asta|Disciplinare di gara.pdf|3',
      'Durata del contratto|Schema di contratto.pdf|2',
      'Criterio di aggiudicazione|Disciplinare di gara.pdf|18',
      'ISO 9001|Disciplinare di gara.pdf|11',
      'ISO 27001|Disciplinare di gara.pdf|11',
      'Fatturato minimo|Disciplinare di gara.pdf|10',
      'Referenze|Disciplinare di gara.pdf|10',
      'Requisiti di qualificazione|Disciplinare di gara.pdf|9',
    ]);
    expect(f[0].value).toBe('25 ott 2026, ore 12:00');
    expect(f[1].value).toBe('19 ott 2026, ore 12:00');
    expect(f[3].value).toBe('€ 4.500.000 IVA esclusa');
    expect(f.filter((x) => x.verification_status === 'verified').map((x) => x.id)).toEqual(['f01', 'f04']);
    expect(f[0]).toMatchObject({ reviewer: 'L. Gatti', reviewed_at: TODAY });
    expect(f[1]).toMatchObject({ reviewer: null, reviewed_at: null });
  });

  it('stato del report coerente con i campi', () => {
    for (const t of all) expect(t.report_status).toBe(deriveReportStatus(t.report));
    expect(byId.t03.report_status).toBe('verified');
    expect(byId.t10.report_status).toBe('to_review');
  });

  it('frase di Tutte: 10 gare aperte, 6 rilevanti, 4 in scadenza', () => {
    const open = new MockDb(TODAY).list({ open: true });
    expect(digestCounts(open, TODAY)).toEqual({ total: 10, relevant: 6, expiring: 4 });
  });

  it('sposta tutte le date mantenendo gli scarti in giorni', () => {
    const later = buildTenders('2027-01-05'); // +84 giorni
    const t09 = later.find((t) => t.id === 't09')!;
    expect(t09.publication_date).toBe('2026-12-25');
    expect(t09.submission_deadline).toBe('2027-02-04T12:00');
    expect(t09.watched_at).toBe('2026-12-29');
    expect(t09.decision!.decided_at).toBe('2026-12-31');
    expect(t09.report!.fields[1].value).toBe('22 gen 2027, ore 12:00');
    const t03 = later.find((t) => t.id === 't03')!;
    expect(t03.report!.fields[2].value).toBe('Facoltativo, entro il 15 gen 2027');
  });
});

describe('MockDb', () => {
  it('liste: aperte, osservazione attiva, decise', () => {
    const db = new MockDb(TODAY);
    const ids = (l: Tender[]) => l.map((t) => t.id);
    expect(ids(db.list({ open: true }))).toEqual(['t07', 't01', 't08', 't05', 't03', 't09', 't02', 't10', 't04', 't06']);
    expect(ids(db.list({ watch: 'active' }))).toEqual(['t07', 't08', 't09', 't10']);
    expect(ids(db.list({ decided: true }))).toEqual(['t09', 't11', 't12', 't13']);
  });

  it('"Tieni d’occhio" aggiunge con la data di oggi; rimuovere la toglie dalla watchlist', () => {
    const db = new MockDb(TODAY);
    expect(db.setWatch('t01', 'watching')).toMatchObject({ watch_status: 'watching', watched_at: TODAY });
    expect(db.list({ watch: 'active' }).map((t) => t.id)).toContain('t01');
    // contrassegnare non cambia la data di aggiunta
    expect(db.setWatch('t08', 'candidate')!.watched_at).toBe('2026-10-02');
    db.setWatch('t01', 'none');
    expect(db.list({ watch: 'active' }).map((t) => t.id)).not.toContain('t01');
  });

  it('una decisione compare subito tra le decise', () => {
    const db = new MockDb(TODAY);
    db.setDecision('t03', { status: 'candidate' });
    const t03 = db.list({ decided: true }).find((t) => t.id === 't03')!;
    expect(t03.decision).toEqual({ status: 'candidate', reason: '', decided_at: TODAY, decided_by: 'F. Ciano' });
  });

  it('confermando tutti i campi il report diventa verificato', () => {
    const db = new MockDb(TODAY);
    const t = db.get('t10')!;
    let last: Tender | null | 'no-field' = null;
    for (const f of t.report!.fields) last = db.updateField('t10', f.id, { verification_status: 'verified' });
    expect((last as Tender).report_status).toBe('verified');
    expect(db.get('t10')!.report!.fields.every((f) => f.reviewer === 'F. Ciano')).toBe(true);
    expect(db.updateField('t02', 'f01', { verification_status: 'verified' })).toBe('no-field');
  });

  it('restituisce copie: modificare il risultato non altera lo stato', () => {
    const db = new MockDb(TODAY);
    db.get('t01')!.title = 'X';
    expect(db.get('t01')!.title).not.toBe('X');
  });

  it('legge ?demo= dall’URL', () => {
    expect(parseDemo('?demo=vuoto')).toBe('vuoto');
    expect(parseDemo('?demo=errore&x=1')).toBe('errore');
    expect(parseDemo('?demo=boh')).toBe('normale');
    expect(parseDemo('')).toBe('normale');
  });
});

describe('handler MSW (contratti §6 e ?demo=)', () => {
  let demo: DemoState = 'normale';
  const server = setupServer(...createHandlers({ db: new MockDb(TODAY), latency: false, demo: () => demo }));
  const url = (p: string) => new URL(`/api${p}`, location.origin).toString();
  const json = async <T,>(p: string, init?: RequestInit) => {
    const r = await fetch(url(p), init);
    return { status: r.status, body: (await r.json()) as T };
  };

  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => {
    demo = 'normale';
  });
  afterAll(() => server.close());

  it('GET /monitoring/status', async () => {
    expect((await json<MonitoringStatus>('/monitoring/status')).body).toEqual({ state: 'ok', last_run_at: '2026-10-13T06:12', next_run_at: '2026-10-14T06:00' });
    demo = 'errore';
    expect((await json<MonitoringStatus>('/monitoring/status')).body.state).toBe('failed');
    demo = 'caricamento';
    expect((await json<MonitoringStatus>('/monitoring/status')).body.state).toBe('running');
  });

  it('GET /tenders con le tre query', async () => {
    expect((await json<Tender[]>('/tenders?open=true')).body).toHaveLength(10);
    expect((await json<Tender[]>('/tenders?watch=active')).body).toHaveLength(4);
    expect((await json<Tender[]>('/tenders?decided=true')).body).toHaveLength(4);
    expect((await json('/tenders')).status).toBe(400);
  });

  it('?demo=vuoto e ?demo=errore sulle liste', async () => {
    demo = 'vuoto';
    expect((await json<Tender[]>('/tenders?watch=active')).body).toEqual([]);
    demo = 'errore';
    expect((await json('/tenders?decided=true')).status).toBe(500);
  });

  it('?demo=caricamento non risponde mai', async () => {
    demo = 'caricamento';
    const pending = fetch(url('/tenders?open=true'));
    const outcome = await Promise.race([pending.then(() => 'risposta'), new Promise((r) => setTimeout(() => r('in attesa'), 150))]);
    expect(outcome).toBe('in attesa');
  });

  it('GET /tenders/:id e /search', async () => {
    expect((await json<Tender>('/tenders/t09')).body.decision!.status).toBe('deepened');
    expect((await json('/tenders/zz')).status).toBe(404);
    expect((await json<Tender[]>('/search?q=SOC')).body.map((t) => t.id)).toEqual(['t03']);
    expect((await json<Tender[]>('/search?q=72200000')).body.map((t) => t.id)).toEqual(['t01']);
    expect((await json<Tender[]>('/search?q=612408')).body.map((t) => t.id)).toEqual(['t01']);
    expect((await json<Tender[]>('/search?q=cybersecurity%20Lombardia')).body).toEqual([]);
  });

  it('mutazioni PUT / POST / PATCH', async () => {
    const send = (method: string, p: string, body: unknown) =>
      json<Tender>(p, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    expect((await send('PUT', '/tenders/t02/watch', { watch_status: 'watching' })).body.watched_at).toBe(TODAY);
    expect((await send('PUT', '/tenders/t02/watch', { watch_status: 'boh' })).status).toBe(400);
    expect((await send('POST', '/tenders/t02/decision', { status: 'monitored', reason: 'x' })).body.decision!.reason).toBe('x');
    const r = await send('PATCH', '/tenders/t01/report/fields/f03', { value: 'Obbligatorio', verification_status: 'verified' });
    expect(r.body.report!.fields[2]).toMatchObject({ value: 'Obbligatorio', corrected: true, reviewer: 'F. Ciano' });
    expect((await send('PATCH', '/tenders/t02/report/fields/f01', { verification_status: 'verified' })).status).toBe(404);
  });

  it('POST /tenders/:id/documents/download con i cinque esiti e GET del file', async () => {
    const download = async (id: string) => json<DocumentsDownloadResponse>(`/tenders/${id}/documents/download`, { method: 'POST' });
    expect((await download('t05')).body).toMatchObject({ outcome: 'partial', downloaded_count: 0 });
    expect((await download('t10')).body.outcome).toBe('retry_later');
    expect((await download('t02')).body.outcome).toBe('not_available');
    expect((await download('t06')).body.outcome).toBe('not_relevant');
    expect((await fetch(url('/tenders/t01/documents/4/file'))).status).toBe(409);
    const done = await download('t01');
    expect(done.body).toMatchObject({ outcome: 'downloaded', downloaded_count: 1 });
    expect(done.body.tender.documents[3]).toMatchObject({ status: 'downloaded', file_url: '/api/tenders/t01/documents/4/file' });
    const file = await fetch(url('/tenders/t01/documents/4/file'));
    expect(file.status).toBe(200);
    expect(file.headers.get('Content-Disposition')).toContain('Allegati%20tecnici%20e%20DGUE');
    expect((await download('nope')).status).toBe(404);
  });
});
