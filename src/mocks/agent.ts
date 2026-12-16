import { delay, http, HttpResponse, type HttpHandler } from 'msw';
import { AGENT_BASE_URL, MAX_QUESTION_CHARS, type AgentResultTable } from '../api/agent';
import type { Tender } from '../api/types';
import { compareDeadlines, todayIso } from '../domain/dates';
import { parseDemo, type DemoState } from './db';
import { buildTenders } from './fixtures/tenders';

export interface AgentHandlerOptions {
  latency?: boolean;
  demo?: () => DemoState;
  tenders?: () => Tender[];
}

export const MOCK_MODEL = 'simulatore:demo';
export const MOCK_ERROR = 'Si è verificato un errore interno dell’assistente. Riprova.';

function newId(): string {
  return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

const MIN_SCORE = 3;

function relevant(tenders: Tender[]): Tender[] {
  return tenders
    .filter((t) => t.relevance_score >= MIN_SCORE)
    .sort((a, b) => b.relevance_score - a.relevance_score || compareDeadlines(a.submission_deadline, b.submission_deadline));
}

function tableFor(found: Tender[], args: Record<string, unknown>): AgentResultTable {
  return {
    tool: 'search_tenders',
    arguments: args,
    total: found.length,
    rows: found.map((t, index) => ({
      id: Number(t.id.replace(/\D/g, '')) || index + 1,
      publication_number: t.publication_number,
      title: t.title,
      buyer: t.buyer_name,
      estimated_value: t.estimated_value,
      currency: 'EUR',
      submission_deadline: t.submission_deadline ? t.submission_deadline.slice(0, 16).replace('T', ' ') : '',
    })),
  };
}

function answerFor(table: AgentResultTable): string {
  const top = table.rows[0];
  if (!top) return 'Non ho trovato gare che corrispondono.';
  return [
    `Ho trovato ${table.total} gare con punteggio almeno ${MIN_SCORE}. La più pertinente è la gara ${top.publication_number} (id ${top.id}), ${top.title}.`,
    '',
    'Risposta di prova del simulatore: i dati vengono dalle gare di esempio del frontend.',
  ].join('\n');
}

export function chunks(text: string): string[] {
  return text.match(/\S+\s*/g) ?? [];
}

function encode(event: string, data: unknown): Uint8Array {
  return new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export function createAgentHandlers(options: AgentHandlerOptions = {}): HttpHandler[] {
  const latency = options.latency ?? true;
  const demo = options.demo ?? (() => parseDemo(globalThis.location?.search ?? ''));
  const tenders = options.tenders ?? (() => buildTenders(todayIso()));
  const base = AGENT_BASE_URL;
  let busy = false;

  return [
    http.get(`${base}/health`, () => HttpResponse.json({ status: 'ok', busy, model: MOCK_MODEL, prompt_version: 'v4', warm_up: 'ready' })),

    http.post(`${base}/ask`, async ({ request }) => {
      let body: { question?: unknown; conversation_id?: unknown };
      try {
        body = (await request.json()) as typeof body;
      } catch {
        return HttpResponse.json({ error: 'validation_error', message: 'Richiesta non valida.' }, { status: 422 });
      }
      const question = typeof body.question === 'string' ? body.question.trim() : '';
      if (!question || question.length > MAX_QUESTION_CHARS) {
        return HttpResponse.json({ error: 'validation_error', message: `Scrivi una domanda di al massimo ${MAX_QUESTION_CHARS} caratteri.` }, { status: 422 });
      }
      const conversationId = typeof body.conversation_id === 'string' ? body.conversation_id : newId();
      const traceId = newId();
      const state = demo();
      const args = { text: question.slice(0, 40), min_score: MIN_SCORE };
      const table = tableFor(relevant(tenders()), args);
      const found = table.total;
      const text = answerFor(table);
      const started = Date.now();
      let seq = 0;
      const step = (event: string, fields: Record<string, unknown> = {}) => ({ seq: ++seq, ts: new Date().toISOString(), event, ...fields });

      let closed = false;
      const stream = new ReadableStream<Uint8Array>({
        cancel() {
          closed = true;
        },
        async start(controller) {
          const pause = async (min = 350) => {
            if (latency) await delay(min + Math.round(Math.random() * 350));
          };
          const send = (event: string, data: unknown) => {
            if (closed || request.signal.aborted) return;
            try {
              controller.enqueue(encode(event, data));
            } catch {
              closed = true;
            }
          };
          const finish = () => {
            if (closed) return;
            closed = true;
            try {
              controller.close();
            } catch {
              return;
            }
          };
          if (busy) {
            send('error', { code: 'busy', message: 'L’assistente sta già rispondendo a un’altra domanda. Riprova tra poco.' });
            finish();
            return;
          }
          busy = true;
          try {
            send('start', { conversation_id: conversationId, expired: false });
            send('step', step('run_started', { model: MOCK_MODEL, prompt_version: 'v4' }));
            if (state === 'errore') {
              await pause();
              send('error', { code: 'internal', message: MOCK_ERROR });
              return;
            }
            send('step', step('model_request', { round: 1 }));
            await pause(700);
            send('step', step('model_response', {
              round: 1,
              stop: 'tool_calls',
              text: 'Cerco le gare pertinenti alla domanda.',
              tool_calls: ['search_tenders'],
              elapsed_ms: 1800,
              metrics: { prompt_tokens: 2140, prompt_ms: 1500, output_tokens: 38, output_ms: 300 },
            }));
            send('step', step('tool_call', { round: 1, call_id: 'call_1_0', name: 'search_tenders', arguments: args }));
            await pause();
            send('step', step('tool_result', { round: 1, call_id: 'call_1_0', name: 'search_tenders', executed: true, is_error: false, elapsed_ms: 120, count: found, search_mode: 'hybrid' }));
            send('step', step('model_request', { round: 2 }));
            await pause(700);
            for (const piece of chunks(text)) {
              if (closed || request.signal.aborted) return;
              send('delta', { text: piece });
              if (latency) await delay(35);
            }
            send('step', step('model_response', {
              round: 2,
              stop: 'answer',
              text: '',
              tool_calls: [],
              elapsed_ms: 2400,
              metrics: { prompt_tokens: 3380, prompt_ms: 900, output_tokens: 212, output_ms: 1500 },
            }));
            send('step', step('grounding_check', { round: 2, passed: true, unknown: {} }));
            send('step', step('result_tables', { round: 2, tables: [{ call_id: 'call_1_0', tool: 'search_tenders', total: found, rows: table.rows.length }] }));
            const elapsed = Date.now() - started;
            send('step', step('run_finished', { outcome: 'answer', elapsed_ms: elapsed }));
            send('answer', { text, outcome: 'answer', tables: [table] });
            send('done', {
              trace_id: traceId,
              conversation_id: conversationId,
              outcome: 'answer',
              model: MOCK_MODEL,
              prompt_version: 'v4',
              rounds: 2,
              tools: ['search_tenders'],
              input_tokens: 0,
              output_tokens: 0,
              cost_usd: 0,
              elapsed_ms: elapsed,
            });
          } finally {
            busy = false;
            finish();
          }
        },
      });

      return new HttpResponse(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' } });
    }),
  ];
}

export const agentHandlers: HttpHandler[] = createAgentHandlers();
