import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAgentHandlers, MOCK_ERROR } from '../mocks/agent';
import type { DemoState } from '../mocks/db';
import { EXAMPLE_QUESTIONS } from '../domain/agentSteps';
import { AssistantPage } from './AssistantPage';

let demo: DemoState = 'normale';
const server = setupServer(...createAgentHandlers({ latency: false, demo: () => demo }));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  demo = 'normale';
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
  render(<AssistantPage />);
  await user.type(screen.getByRole('textbox', { name: 'Domanda per l’assistente' }), `${question}{Enter}`);
  return user;
}

describe('pagina Assistente', () => {
  it('stato iniziale: esempi e pannello vuoto', () => {
    render(<AssistantPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Assistente' })).toBeInTheDocument();
    for (const question of EXAMPLE_QUESTIONS) expect(screen.getByRole('button', { name: question })).toBeInTheDocument();
    const panel = screen.getByRole('complementary', { name: 'Ragionamento dell’agente' });
    expect(within(panel).getByText(/qui vedi in tempo reale i passi/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Invia' })).toBeDisabled();
  });

  it('domanda con Invio: risposta in tabella, etichetta IA e passi nel pannello', async () => {
    await ask('Quali gare di cloud ci sono?');
    const answer = await screen.findByRole('article', { name: /Risposta a: Quali gare di cloud/ });
    await within(answer).findByRole('table');
    expect(within(answer).getByText('Contenuto generato con IA, da verificare sulle fonti')).toBeInTheDocument();
    const panel = screen.getByRole('complementary', { name: 'Ragionamento dell’agente' });
    expect(within(panel).getByText('Domanda ricevuta')).toBeInTheDocument();
    expect(within(panel).getByText('Cerco gare')).toBeInTheDocument();
    expect(within(panel).getByText(/testo: “Quali gare di cloud ci sono\?”/)).toBeInTheDocument();
    expect(within(panel).getByText('Controllo delle fonti: superato')).toBeInTheDocument();
    expect(within(panel).getByText('Risposta pronta')).toBeInTheDocument();
    expect(within(panel).getByText(/non espone il proprio ragionamento/)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Risposta pronta.');
    expect(screen.getByRole('textbox', { name: 'Domanda per l’assistente' })).toHaveValue('');
  });

  it('Maiusc+Invio va a capo senza inviare', async () => {
    const user = userEvent.setup();
    render(<AssistantPage />);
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
    render(<AssistantPage />);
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
    render(<AssistantPage />);
    const toggle = screen.getByRole('button', { name: 'Mostra il ragionamento' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'agent-steps');
    await user.click(toggle);
    expect(screen.getByRole('button', { name: 'Nascondi il ragionamento' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('mostra il modello in uso e lo stato della preparazione', async () => {
    render(<AssistantPage />);
    expect(await screen.findByText('simulatore:demo')).toBeInTheDocument();
    expect(screen.getByText('Modello')).toBeInTheDocument();
  });

  it('servizio spento: lo dice accanto al titolo', async () => {
    server.use(http.get('/agent/health', () => HttpResponse.error()));
    render(<AssistantPage />);
    expect(await screen.findByText('Assistente non raggiungibile')).toBeInTheDocument();
  });

  it('modello in preparazione: stato in evidenza', async () => {
    server.use(http.get('/agent/health', () => HttpResponse.json({ status: 'ok', busy: false, model: 'ollama:qwen3.6:35b', prompt_version: 'v3', warm_up: 'running' })));
    render(<AssistantPage />);
    expect(await screen.findByText('Preparazione del modello')).toBeInTheDocument();
    expect(screen.getByText('qwen3.6:35b')).toBeInTheDocument();
  });
});
