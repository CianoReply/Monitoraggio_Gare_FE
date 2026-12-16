import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { queryKeys } from '../../api/queries';
import type { Tender } from '../../api/types';
import { MockDb } from '../../mocks/db';
import { PLATFORM_URL } from '../../mocks/fixtures/tenders';
import { createHandlers } from '../../mocks/handlers';
import { DocumentList } from './DocumentList';
import { DocumentsDownload } from './DocumentsDownload';
import { linkify } from './linkify';

const TODAY = '2026-10-13';
let db = new MockDb(TODAY);
const server = setupServer(...createHandlers({ db: { downloadDocuments: (id: string) => db.downloadDocuments(id) } as never, latency: false }));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  db = new MockDb(TODAY);
});
afterAll(() => server.close());

function renderDownload(id: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  qc.setQueryData(queryKeys.tender(id), db.get(id));
  render(
    <QueryClientProvider client={qc}>
      <DocumentsDownload tenderId={id} />
    </QueryClientProvider>,
  );
  return qc;
}

describe('linkify', () => {
  it('rende cliccabili i link senza la punteggiatura finale', () => {
    render(<p>{linkify(`Scarica da ${PLATFORM_URL}.`)}</p>);
    expect(screen.getByRole('link', { name: /piattaforma-ente/ })).toHaveAttribute('href', PLATFORM_URL);
    expect(screen.getByText(/Scarica da/).textContent).toMatch(/\.$/);
  });
});

describe('Scarica allegati', () => {
  it('scarica, mostra il messaggio e aggiorna la gara in cache', async () => {
    const qc = renderDownload('t01');
    await userEvent.click(screen.getByRole('button', { name: 'Scarica allegati' }));
    const status = await screen.findByText(/Scaricati 4 allegati su 4/);
    expect(status).toHaveAttribute('data-outcome', 'downloaded');
    const cached = qc.getQueryData<Tender>(queryKeys.tender('t01'))!;
    expect(cached.documents.every((d) => d.status === 'downloaded' && d.file_url)).toBe(true);
  });

  it('se la piattaforma non lo consente mostra il link alla pagina della gara', async () => {
    renderDownload('t02');
    await userEvent.click(screen.getByRole('button', { name: 'Scarica allegati' }));
    const status = await screen.findByText(/non consente il download/);
    expect(status).toHaveAttribute('data-outcome', 'not_available');
    expect(within(status).getByRole('link')).toHaveAttribute('href', PLATFORM_URL);
  });

  it('gara non rilevante: lo dice senza scaricare', async () => {
    renderDownload('t04');
    await userEvent.click(screen.getByRole('button', { name: 'Scarica allegati' }));
    expect(await screen.findByText(/non è tra quelle rilevanti/)).toHaveAttribute('data-outcome', 'not_relevant');
  });
});

describe('DocumentList', () => {
  it('offre "Apri" per i file scaricati e il link per gli altri', () => {
    render(<DocumentList documents={db.get('t01')!.documents} />);
    expect(screen.getAllByRole('button', { name: /^Apri / })).toHaveLength(3);
    expect(screen.getByRole('link', { name: /Piattaforma dell’ente/ })).toHaveAttribute('href', PLATFORM_URL);
  });
});
