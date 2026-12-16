import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from './endpoints';
import { ApiError } from './client';

function mockFetch(status = 200, body: unknown = []) {
  const fn = vi.fn().mockImplementation(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe('api endpoints (contratti §6)', () => {
  it('costruisce le query delle liste', async () => {
    const fetch = mockFetch();
    await api.listTenders({ published: 'today' });
    await api.listTenders({ watch: 'active' });
    await api.listTenders({ decided: true });
    expect(fetch.mock.calls.map((c) => c[0])).toEqual([
      '/api/tenders?published=today',
      '/api/tenders?watch=active',
      '/api/tenders?decided=true',
    ]);
  });

  it('codifica la query di ricerca', async () => {
    const fetch = mockFetch();
    await api.search('cybersecurity Lombardia');
    expect(fetch.mock.calls[0][0]).toBe('/api/search?q=cybersecurity%20Lombardia');
  });

  it('usa i metodi e i corpi previsti per le mutazioni', async () => {
    const fetch = mockFetch(200, {});
    await api.setWatch('t01', { watch_status: 'watching' });
    await api.setDecision('t01', { status: 'candidate' });
    await api.updateReportField('t01', 'f01', { verification_status: 'verified' });
    await api.downloadDocuments('t01');
    const calls = fetch.mock.calls.map(([url, init]) => [url, init.method, init.body]);
    expect(calls).toEqual([
      ['/api/tenders/t01/watch', 'PUT', '{"watch_status":"watching"}'],
      ['/api/tenders/t01/decision', 'POST', '{"status":"candidate"}'],
      ['/api/tenders/t01/report/fields/f01', 'PATCH', '{"verification_status":"verified"}'],
      ['/api/tenders/t01/documents/download', 'POST', undefined],
    ]);
  });

  it('solleva ApiError sulle risposte non ok', async () => {
    mockFetch(500, {});
    await expect(api.getMonitoringStatus()).rejects.toBeInstanceOf(ApiError);
  });
});
