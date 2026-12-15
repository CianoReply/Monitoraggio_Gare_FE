import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAgentHandlers, MOCK_ERROR } from '../mocks/agent';
import type { DemoState } from '../mocks/db';
import { EXAMPLE_QUESTIONS } from '../domain/agentSteps';
import { Link, MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { AgentChatProvider } from '../app/AgentChatProvider';
import { CHAT_STORAGE_KEY } from '../app/agentChatContext';
import { AssistantPage } from './AssistantPage';

function Detail() {
  return <p>Dettaglio della gara {useParams().id}</p>;
}

function Page() {
  return (
    <MemoryRouter initialEntries={['/assistente']}>
      <AgentChatProvider>
        <Link to="/oggi">Vai a Oggi</Link>
        <Link to="/assistente">Vai all’Assistente</Link>
        <Routes>
          <Route path="/assistente" element={<AssistantPage />}>
            <Route path="gara/:id" element={<Detail />} />
          </Route>
          <Route path="/oggi" element={<p>Pagina Oggi</p>} />
        </Routes>
      </AgentChatProvider>
    </MemoryRouter>
  );
}

let demo: DemoState = 'normale';
const server = setupServer(...createAgentHandlers({ latency: false, demo: () => demo }));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  demo = 'normale';
  sessionStorage.clear();
  const patched = globalThis.fetch;
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init: RequestInit = {}) => {
    const { signal, ...rest } = init;
    const url = typeof input === 'string' ? new URL(input, location.origin).toString() : input;
    const pending = patched(url, rest);
    if (!signal) return pending;
    return new Promise<Response>((resolve, reject) => {
      signal.addEventListener('abort', () => reject(new DOMException('Interrotta', 'AbortError')));
      pending.then(resolve, reject);
    });
  });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  vi.unstubAllGlobals();
  server.resetHandlers();
});
afterAll(() => server.close());

async function ask(question: string) {
  const user = userEvent.setup();
  render(<Page />);
  await user.type(screen.getByRole('textbox', { name: 'Domanda per l’assistente' }), `${question}{Enter}`);
  return user;
}

describe('pagina Assistente', () => {
  it('stato iniziale: esempi e pannello vuoto', () => {
    render(<Page />);
    expect(screen.getByRole('heading', { level: 1, name: 'Assistente' })).toBeInTheDocument();
    for (const question of EXAMPLE_QUESTIONS) expect(screen.getByRole('button', { name: question })).toBeInTheDocument();
    const panel = screen.getByRole('complementary', { name: 'Ragionamento dell’agente' });
    expect(within(panel).getByText(/qui vedi in tempo reale i passi/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Invia' })).toBeDisabled();
  });

  it('domanda con Invio: risposta in tabella, etichetta IA e passi nel pannello', async () => {
    await ask('Quali gare di cloud ci sono?');
    const answer = await screen.findByRole('article', { name: /Risposta a: Quali gare di cloud/ });
    const table = await within(answer).findByRole('table');
    expect(within(table).getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
      'Id',
      'Numero di pubblicazione',
      'Titolo',
      'Ente appaltante',
      'Importo stimato',
      'Scadenza',
    ]);
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.length).toBeGreaterThan(0);
    expect(within(answer).getByText(`${rows.length} gare`)).toBeInTheDocument();
    expect(within(answer).getByText(/^Gare trovate · testo: “Quali gare di cloud ci sono\?” · punteggio minimo: 3$/)).toBeInTheDocument();
    expect(within(answer).getByRole('region', { name: /Gare trovate .*: tabella con \d+ gare/ })).toHaveAttribute('tabindex', '0');
    expect(within(answer).getByText('Contenuto generato con IA, da verificare sulle fonti')).toBeInTheDocument();
    const panel = screen.getByRole('complementary', { name: 'Ragionamento dell’agente' });
    expect(within(panel).getByText('Domanda ricevuta')).toBeInTheDocument();
    expect(within(panel).getByText('Cerco gare')).toBeInTheDocument();
    expect(within(panel).getByText(/testo: “Quali gare di cloud ci sono\?”/)).toBeInTheDocument();
    expect(within(panel).getByText('Controllo delle fonti: superato')).toBeInTheDocument();
    expect(within(panel).getByText('Tabella preparata dai risultati')).toBeInTheDocument();
    expect(within(panel).getByText('Risposta pronta')).toBeInTheDocument();
    expect(within(panel).getByText(/non espone il proprio ragionamento/)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Risposta pronta.');
    expect(screen.getByRole('textbox', { name: 'Domanda per l’assistente' })).toHaveValue('');
  });

  it('Maiusc+Invio va a capo senza inviare', async () => {
    const user = userEvent.setup();
    render(<Page />);
    const field = screen.getByRole('textbox', { name: 'Domanda per l’assistente' });
    await user.type(field, 'prima riga{Shift>}{Enter}{/Shift}seconda');
    expect(field).toHaveValue('prima riga\nseconda');
    expect(screen.queryByRole('list', { name: 'Conversazione' })).toBeNull();
  });

  it('un esempio parte con un clic e la conversazione prosegue con lo stesso id', async () => {
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST') bodies.push(await request.clone().json());
    });
    const user = userEvent.setup();
    render(<Page />);
    await user.click(screen.getByRole('button', { name: EXAMPLE_QUESTIONS[0] }));
    await screen.findByText('Risposta pronta.');
    await user.type(screen.getByRole('textbox', { name: 'Domanda per l’assistente' }), 'E la seconda?{Enter}');
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(2));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Risposta pronta.'));
    server.events.removeAllListeners();
    expect(bodies[0]).toEqual({ question: EXAMPLE_QUESTIONS[0] });
    expect((bodies[1] as { conversation_id: string }).conversation_id).toMatch(/^[0-9a-f]{32}$/);
  });

  it('errore del servizio: messaggio leggibile', async () => {
    demo = 'errore';
    await ask('Ciao');
    expect(await screen.findByRole('alert')).toHaveTextContent(MOCK_ERROR);
  });

  it('esito diverso da una risposta: annuncio coerente', async () => {
    server.use(
      http.post('*/agent/ask', () => {
        const body = [
          'event: start\ndata: {"conversation_id":"c1","expired":false}\n\n',
          'event: answer\ndata: {"text":"La risposta sta richiedendo troppo tempo.","outcome":"timeout"}\n\n',
          'event: done\ndata: {"trace_id":"t","conversation_id":"c1","outcome":"timeout","model":"m","prompt_version":"v3","elapsed_ms":180000}\n\n',
        ].join('');
        return new HttpResponse(body, { headers: { 'Content-Type': 'text/event-stream' } });
      }),
    );
    await ask('Ciao');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Domanda conclusa: tempo scaduto.'));
  });

  it('tabella parziale: dice quante gare mostra e invita a restringere', async () => {
    const rows = Array.from({ length: 3 }, (_, i) => ({
      id: i + 1,
      publication_number: `${900001 + i}-2026`,
      title: `Gara ${i + 1}`,
      buyer: 'Ente di prova',
      estimated_value: 300000,
      currency: 'EUR',
      submission_deadline: '2026-11-20 12:00',
    }));
    const answer = { text: 'Ci sono 250 gare.', outcome: 'answer', tables: [{ tool: 'search_tenders', arguments: { min_value: 250000 }, total: 250, rows }] };
    server.use(
      http.post('*/agent/ask', () => {
        const body = [
          'event: start\ndata: {"conversation_id":"c1","expired":false}\n\n',
          `event: answer\ndata: ${JSON.stringify(answer)}\n\n`,
          'event: done\ndata: {"trace_id":"t","conversation_id":"c1","outcome":"answer","model":"m","prompt_version":"v4","elapsed_ms":40000}\n\n',
        ].join('');
        return new HttpResponse(body, { headers: { 'Content-Type': 'text/event-stream' } });
      }),
    );
    await ask('Gare sopra 250 mila euro?');
    const article = await screen.findByRole('article', { name: /Risposta a: Gare sopra 250 mila/ });
    const table = await within(article).findByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    expect(within(article).getByText('Gare trovate · importo minimo: € 250.000')).toBeInTheDocument();
    expect(within(article).getByText('3 gare su 250')).toBeInTheDocument();
    expect(within(article).getByText(/restringi la domanda per vederle tutte/)).toBeInTheDocument();
    expect(within(table).getAllByText('€ 300.000')).toHaveLength(3);
    expect(within(table).getAllByText('20 nov 2026, ore 12:00')).toHaveLength(3);
  });

  it('servizio non raggiungibile', async () => {
    server.use(http.post('*/agent/ask', () => HttpResponse.error()));
    await ask('Ciao');
    expect(await screen.findByRole('alert')).toHaveTextContent(/non è raggiungibile/);
  });

  it('Interrompi ferma la domanda', async () => {
    server.use(
      http.post('*/agent/ask', async () => {
        await delay('infinite');
        return HttpResponse.text('');
      }),
    );
    const user = await ask('Domanda lunga');
    await user.click(await screen.findByRole('button', { name: 'Interrompi' }));
    const answer = screen.getByRole('article', { name: /Domanda lunga/ });
    expect(await within(answer).findByText('Hai interrotto la domanda.')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Hai interrotto la domanda.');
    expect(screen.getByRole('button', { name: 'Invia' })).toBeDisabled();
  });

  it('Nuova conversazione svuota la pagina', async () => {
    const user = await ask('Ciao');
    await screen.findByText('Risposta pronta.');
    await user.click(screen.getByRole('button', { name: 'Nuova conversazione' }));
    expect(screen.queryByRole('article')).toBeNull();
    expect(screen.getByRole('button', { name: EXAMPLE_QUESTIONS[1] })).toBeInTheDocument();
  });

  it('su schermi stretti il pannello si apre con un bottone', async () => {
    const user = userEvent.setup();
    render(<Page />);
    const toggle = screen.getByRole('button', { name: 'Mostra il ragionamento' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'agent-steps');
    await user.click(toggle);
    expect(screen.getByRole('button', { name: 'Nascondi il ragionamento' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('mostra il modello in uso e lo stato della preparazione', async () => {
    render(<Page />);
    expect(await screen.findByText('simulatore:demo')).toBeInTheDocument();
    expect(screen.getByText('Modello')).toBeInTheDocument();
  });

  it('servizio spento: lo dice accanto al titolo', async () => {
    server.use(http.get('/agent/health', () => HttpResponse.error()));
    render(<Page />);
    expect(await screen.findByText('Assistente non raggiungibile')).toBeInTheDocument();
  });

  it('modello in preparazione: stato in evidenza', async () => {
    server.use(http.get('/agent/health', () => HttpResponse.json({ status: 'ok', busy: false, model: 'ollama:qwen3.6:35b', prompt_version: 'v3', warm_up: 'running' })));
    render(<Page />);
    expect(await screen.findByText('Preparazione del modello')).toBeInTheDocument();
    expect(screen.getByText('qwen3.6:35b')).toBeInTheDocument();
  });

  it('la conversazione resta quando si cambia tab e torna', async () => {
    const user = await ask('Quali gare di cloud ci sono?');
    await screen.findByRole('article', { name: /Risposta a: Quali gare di cloud/ });
    await screen.findByText('Contenuto generato con IA, da verificare sulle fonti');
    await user.click(screen.getByRole('link', { name: 'Vai a Oggi' }));
    expect(screen.getByText('Pagina Oggi')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Vai all’Assistente' }));
    expect(screen.getByText('Quali gare di cloud ci sono?', { selector: 'div' })).toBeInTheDocument();
    expect(screen.getByRole('article', { name: /Risposta a: Quali gare di cloud/ })).toBeInTheDocument();
  });

  it('la conversazione resta anche ricaricando la pagina; una domanda in corso risulta interrotta', async () => {
    sessionStorage.setItem(
      CHAT_STORAGE_KEY,
      JSON.stringify({
        conversationId: 'a'.repeat(32),
        selectedId: 'q2',
        turns: [
          { id: 'q1', question: 'Prima domanda', status: 'done', startedAt: 1000, answer: 'Risposta salvata.', outcome: 'answer', timeline: [] },
          { id: 'q2', question: 'Seconda domanda', status: 'running', startedAt: 2000, draft: 'mezza', timeline: [{ id: 's1', kind: 'tool', tone: 'neutral', title: 'Cerco gare', pending: true }] },
        ],
      }),
    );
    render(<Page />);
    expect(screen.getByText('Risposta salvata.')).toBeInTheDocument();
    const interrupted = screen.getByRole('article', { name: /Risposta a: Seconda domanda/ });
    expect(within(interrupted).getByText(/la pagina è stata ricaricata/)).toBeInTheDocument();
    expect(screen.queryByText(/Bozza in scrittura/)).not.toBeInTheDocument();
  });

  it('i numeri di pubblicazione nella risposta aprono il dettaglio della gara', async () => {
    server.use(http.get('/api/search', () => HttpResponse.json([{ id: 't07', publication_number: '588214-2026' }])));
    const user = await ask('Quali gare scadono?');
    const answer = await screen.findByRole('article', { name: /Risposta a: Quali gare scadono/ });
    const [inText, inTable] = await within(answer).findAllByRole('button', { name: '588214-2026' });
    expect(within(answer).getByRole('table')).toContainElement(inTable);
    expect(within(answer).getByRole('table')).not.toContainElement(inText);
    await user.click(inText);
    expect(await screen.findByText('Dettaglio della gara t07')).toBeInTheDocument();
  });

  it('i numeri di pubblicazione nella tabella aprono il dettaglio della gara', async () => {
    server.use(http.get('/api/search', () => HttpResponse.json([{ id: 't07', publication_number: '588214-2026' }])));
    const user = await ask('Quali gare scadono?');
    const answer = await screen.findByRole('article', { name: /Risposta a: Quali gare scadono/ });
    const table = await within(answer).findByRole('table');
    await user.click(within(table).getByRole('button', { name: '588214-2026' }));
    expect(await screen.findByText('Dettaglio della gara t07')).toBeInTheDocument();
  });

  it('con più domande il pulsante del ragionamento seleziona la risposta mostrata a destra', async () => {
    const user = await ask('Prima domanda');
    await screen.findByRole('article', { name: /Risposta a: Prima domanda/ });
    await screen.findByText('Contenuto generato con IA, da verificare sulle fonti');
    await user.type(screen.getByRole('textbox', { name: 'Domanda per l’assistente' }), 'Seconda domanda{Enter}');
    await waitFor(() => expect(screen.getAllByText('Contenuto generato con IA, da verificare sulle fonti')).toHaveLength(2));
    const first = screen.getByRole('article', { name: /Risposta a: Prima domanda/ });
    const panel = screen.getByRole('complementary', { name: 'Ragionamento dell’agente' });
    expect(within(panel).getByText(/Domanda 2 di 2/)).toBeInTheDocument();
    await user.click(within(first).getByRole('button', { name: 'Vedi il ragionamento' }));
    expect(within(panel).getByText(/Domanda 1 di 2/)).toBeInTheDocument();
    expect(within(first).getByRole('button', { name: 'Ragionamento a destra' })).toHaveAttribute('aria-pressed', 'true');
  });
});
