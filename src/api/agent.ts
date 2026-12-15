export const AGENT_BASE_URL: string = (import.meta.env.VITE_AGENT_BASE_URL ?? '/agent').replace(/\/$/, '');

export const MAX_QUESTION_CHARS = 4000;

export interface AgentMetrics {
  prompt_tokens?: number;
  prompt_ms?: number;
  output_tokens?: number;
  output_ms?: number;
  load_ms?: number;
}

export interface AgentStep {
  seq: number;
  ts: string;
  event: string;
  round?: number;
  model?: string;
  prompt_version?: string;
  thinking?: string;
  stop?: string;
  text?: string;
  tool_calls?: string[];
  call_id?: string;
  name?: string;
  arguments?: Record<string, unknown>;
  executed?: boolean;
  is_error?: boolean;
  error?: string;
  count?: number;
  search_mode?: string;
  publication_number?: string;
  passed?: boolean;
  unknown?: Record<string, unknown>;
  kind?: string;
  notices?: string[];
  outcome?: string;
  elapsed_ms?: number;
  message?: string;
  metrics?: AgentMetrics;
  page?: number;
  rows?: number;
  tables?: { call_id: string; tool: string; total: number; rows: number }[];
}

export interface AgentStart {
  conversation_id: string;
  expired: boolean;
}

export interface AgentDelta {
  text: string;
}

export interface AgentTenderRow {
  id: number;
  publication_number: string;
  title: string;
  buyer: string;
  estimated_value: number | null;
  currency: string;
  submission_deadline: string;
}

export interface AgentResultTable {
  tool: string;
  arguments: Record<string, unknown>;
  total: number;
  rows: AgentTenderRow[];
}

export interface AgentAnswer {
  text: string;
  outcome: string;
  tables?: unknown;
}

export interface AgentDone {
  trace_id: string;
  conversation_id: string;
  outcome: string;
  model: string;
  prompt_version: string;
  rounds?: number;
  tools?: string[];
  input_tokens?: number;
  output_tokens?: number;
  cost_usd?: number | null;
  elapsed_ms: number;
}

export interface AgentFailure {
  code: string;
  message: string;
}

export type AgentEvent =
  | { type: 'start'; data: AgentStart }
  | { type: 'step'; data: AgentStep }
  | { type: 'delta'; data: AgentDelta }
  | { type: 'answer'; data: AgentAnswer }
  | { type: 'done'; data: AgentDone }
  | { type: 'error'; data: AgentFailure };

const EVENT_TYPES = new Set(['start', 'step', 'delta', 'answer', 'done', 'error']);

export class AgentRequestError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'AgentRequestError';
    this.status = status;
  }
}

export const MSG_UNREACHABLE = "L'assistente non è raggiungibile. Verifica che il servizio sia avviato e riprova.";
export const MSG_INTERRUPTED = 'La connessione con l’assistente si è interrotta prima della risposta. Riprova.';

export function createSseParser(onEvent: (event: AgentEvent) => void) {
  let buffer = '';
  let name = '';
  let data: string[] = [];

  const dispatch = () => {
    const type = name;
    const payload = data.join('\n');
    const ready = type !== '' && EVENT_TYPES.has(type) && data.length > 0;
    name = '';
    data = [];
    if (!ready) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(payload);
    } catch {
      return;
    }
    onEvent({ type, data: parsed } as AgentEvent);
  };

  const line = (raw: string) => {
    if (raw === '') {
      dispatch();
      return;
    }
    if (raw.startsWith(':')) return;
    const colon = raw.indexOf(':');
    const field = colon === -1 ? raw : raw.slice(0, colon);
    let value = colon === -1 ? '' : raw.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (field === 'event') name = value;
    else if (field === 'data') data.push(value);
  };

  return {
    push(chunk: string) {
      buffer += chunk;
      let index = buffer.search(/\r\n|\r|\n/);
      while (index !== -1) {
        const size = buffer.startsWith('\r\n', index) ? 2 : 1;
        if (buffer[index] === '\r' && index === buffer.length - 1) break;
        line(buffer.slice(0, index));
        buffer = buffer.slice(index + size);
        index = buffer.search(/\r\n|\r|\n/);
      }
    },
    end() {
      if (buffer) line(buffer);
      buffer = '';
      dispatch();
    },
  };
}

async function failureMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { message?: unknown };
    if (typeof body.message === 'string' && body.message) return body.message;
  } catch {
    return MSG_UNREACHABLE;
  }
  return MSG_UNREACHABLE;
}

export interface AskOptions {
  signal?: AbortSignal;
  onEvent: (event: AgentEvent) => void;
}

export async function askAgent(question: string, conversationId: string | null, { signal, onEvent }: AskOptions): Promise<void> {
  const body: { question: string; conversation_id?: string } = { question };
  if (conversationId) body.conversation_id = conversationId;
  let res: Response;
  try {
    res = await fetch(`${AGENT_BASE_URL}/ask`, {
      method: 'POST',
      headers: { Accept: 'text/event-stream', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
      cache: 'no-store',
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new AgentRequestError(0, MSG_UNREACHABLE);
  }
  if (!res.ok) throw new AgentRequestError(res.status, await failureMessage(res));
  if (!res.body) throw new AgentRequestError(res.status, MSG_UNREACHABLE);

  let finished = false;
  const parser = createSseParser((event) => {
    if (event.type === 'done' || event.type === 'error') finished = true;
    onEvent(event);
  });
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      parser.push(decoder.decode(value, { stream: true }));
    }
    parser.push(decoder.decode());
    parser.end();
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new AgentRequestError(0, MSG_INTERRUPTED);
  } finally {
    reader.releaseLock();
  }
  if (!finished) throw new AgentRequestError(0, MSG_INTERRUPTED);
}

export type WarmUpState = 'off' | 'running' | 'ready' | 'failed';

export interface AgentHealth {
  status: string;
  busy: boolean;
  model: string;
  prompt_version: string;
  warm_up?: WarmUpState;
}

export async function fetchAgentHealth(signal?: AbortSignal): Promise<AgentHealth | null> {
  try {
    const res = await fetch(`${AGENT_BASE_URL}/health`, { signal, cache: 'no-store', headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const body = (await res.json()) as Partial<AgentHealth>;
    if (typeof body.model !== 'string') return null;
    return {
      status: String(body.status ?? ''),
      busy: body.busy === true,
      model: body.model,
      prompt_version: String(body.prompt_version ?? ''),
      warm_up: body.warm_up,
    };
  } catch {
    return null;
  }
}
