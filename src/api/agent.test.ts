import { afterEach, describe, expect, it, vi } from 'vitest';
import { AgentRequestError, askAgent, createSseParser, MSG_INTERRUPTED, MSG_UNREACHABLE, type AgentEvent } from './agent';

function collect() {
  const events: AgentEvent[] = [];
  const parser = createSseParser((event) => events.push(event));
  return { events, parser };
}

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)));
      controller.close();
    },
  });
}

function respond(status: number, body: BodyInit | null, type = 'text/event-stream') {
  const fetchMock = vi.fn(async () => new Response(body, { status, headers: { 'Content-Type': type } }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('lettore dello stream SSE', () => {
  it('riconosce gli eventi anche spezzati a metà riga e con CRLF', () => {
    const { events, parser } = collect();
    parser.push('event: st');
    parser.push('art\r\ndata: {"conversation_id":"a","exp');
    parser.push('ired":false}\r\n\r\nevent: step\ndata: {"seq":1,"ts":"t","event":"run_started"}\n\n');
    parser.end();
    expect(events).toEqual([
      { type: 'start', data: { conversation_id: 'a', expired: false } },
      { type: 'step', data: { seq: 1, ts: 't', event: 'run_started' } },
    ]);
  });

  it('ignora commenti di keep-alive, eventi sconosciuti e dati non JSON', () => {
    const { events, parser } = collect();
    parser.push(': ping\n\nevent: altro\ndata: {}\n\nevent: answer\ndata: non json\n\nevent: answer\ndata: {"text":"ok","outcome":"answer"}\n\n');
    parser.end();
    expect(events).toEqual([{ type: 'answer', data: { text: 'ok', outcome: 'answer' } }]);
  });

  it('unisce più righe data e chiude l’ultimo evento a fine stream', () => {
    const { events, parser } = collect();
    parser.push('event: answer\ndata: {"text":\ndata: "due righe","outcome":"answer"}');
    parser.end();
    expect(events).toEqual([{ type: 'answer', data: { text: 'due righe', outcome: 'answer' } }]);
  });
});

describe('askAgent', () => {
  it('invia la domanda in JSON con la conversazione e consegna gli eventi', async () => {
    const fetchMock = respond(
      200,
      streamOf(['event: start\ndata: {"conversation_id":"c1","expired":false}\n\n', 'event: done\ndata: {"trace_id":"t","conversation_id":"c1","outcome":"answer","model":"m","prompt_version":"v3","elapsed_ms":5}\n\n']),
    );
    const events: AgentEvent[] = [];
    await askAgent('Quali gare?', 'c1', { onEvent: (e) => events.push(e) });
    expect(events.map((e) => e.type)).toEqual(['start', 'done']);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/agent/ask');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json');
    expect(JSON.parse(String(init.body))).toEqual({ question: 'Quali gare?', conversation_id: 'c1' });
  });

  it('senza conversazione non manda il campo', async () => {
    const fetchMock = respond(200, streamOf(['event: error\ndata: {"code":"busy","message":"Occupato"}\n\n']));
    await askAgent('Ciao', null, { onEvent: () => undefined });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({ question: 'Ciao' });
  });

  it('riporta il messaggio del server quando la richiesta viene rifiutata', async () => {
    respond(422, JSON.stringify({ error: 'validation_error', message: 'Scrivi una domanda.' }), 'application/json');
    await expect(askAgent('x', null, { onEvent: () => undefined })).rejects.toEqual(new AgentRequestError(422, 'Scrivi una domanda.'));
  });

  it('servizio spento: messaggio comprensibile', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))));
    await expect(askAgent('x', null, { onEvent: () => undefined })).rejects.toMatchObject({ message: MSG_UNREACHABLE });
  });

  it('stream chiuso prima della fine: errore di interruzione', async () => {
    respond(200, streamOf(['event: start\ndata: {"conversation_id":"c1","expired":false}\n\n']));
    await expect(askAgent('x', null, { onEvent: () => undefined })).rejects.toMatchObject({ message: MSG_INTERRUPTED });
  });
});
