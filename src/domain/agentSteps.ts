import type { AgentDone, AgentEvent, AgentMetrics, AgentResultTable, AgentStep } from '../api/agent';
import { readTables } from './agentTables';
import { formatEuro } from './format';

export type StepTone = 'neutral' | 'ok' | 'warn' | 'error';
export type StepKind = 'info' | 'thinking' | 'model' | 'tool' | 'check' | 'end';

export interface TimelineItem {
  id: string;
  kind: StepKind;
  tone: StepTone;
  title: string;
  detail?: string;
  meta?: string;
  pending?: boolean;
}

export type TurnStatus = 'running' | 'done' | 'failed' | 'stopped';

export interface ChatTurn {
  id: string;
  question: string;
  status: TurnStatus;
  startedAt: number;
  answer?: string;
  draft?: string;
  phase?: string;
  tables?: AgentResultTable[];
  outcome?: string;
  error?: string;
  timeline: TimelineItem[];
  done?: AgentDone;
}

export interface AgentChatState {
  conversationId: string | null;
  turns: ChatTurn[];
  selectedId: string | null;
  notice: string | null;
}

export type AgentChatAction =
  | { type: 'ask'; id: string; question: string; now: number }
  | { type: 'event'; id: string; event: AgentEvent }
  | { type: 'fail'; id: string; message: string }
  | { type: 'stop'; id: string }
  | { type: 'select'; id: string }
  | { type: 'reset' };

export const INITIAL_CHAT: AgentChatState = { conversationId: null, turns: [], selectedId: null, notice: null };

export const EXAMPLE_QUESTIONS = [
  'Quali gare scadono nei prossimi 7 giorni?',
  'Ci sono gare di sicurezza informatica aperte?',
  'Riassumimi la situazione di oggi.',
  'Quali gare sono in osservazione e a che punto sono?',
];

export const MSG_EXPIRED = 'La conversazione precedente era scaduta: l’assistente riparte senza ricordare le domande di prima.';
export const MSG_STOPPED = 'Hai interrotto la domanda.';

const TOOL_LABELS: Record<string, string> = {
  search_tenders: 'Cerco gare',
  get_tender: 'Leggo la gara',
  list_deadlines: 'Controllo le scadenze',
  list_section: 'Apro una sezione',
  get_overview: 'Guardo il quadro generale',
};

const ARGUMENT_LABELS: Record<string, string> = {
  text: 'testo',
  tender_id: 'gara',
  date_from: 'dal',
  date_to: 'al',
  section: 'sezione',
  cpv_prefix: 'CPV',
  min_score: 'punteggio minimo',
  min_value: 'importo minimo',
  max_value: 'importo massimo',
  deadline_from: 'scadenza dal',
  deadline_to: 'scadenza al',
  report_status: 'report',
  sort: 'ordine',
  page: 'pagina',
};

const SORT_LABELS: Record<string, string> = {
  relevance: 'pertinenza',
  deadline: 'scadenza',
  published: 'pubblicazione',
};

export const SECTION_LABELS: Record<string, string> = {
  today: 'Oggi',
  watchlist: 'In osservazione',
  decisions: 'Storico decisioni',
};

const GUARD_LABELS: Record<string, [string, StepTone]> = {
  grounding_retry: ['La bozza cita dati non trovati: chiedo al modello di correggerla', 'warn'],
  no_tools_nudge: ['Risposta senza consultare i dati: chiedo al modello di verificare', 'warn'],
  ungrounded: ['Risposta bloccata: citava dati non verificabili', 'error'],
  timeout: ['Tempo massimo superato', 'error'],
  limit_rounds: ['Raggiunto il numero massimo di passaggi', 'error'],
  limit_tokens: ['Raggiunto il limite di dati per una domanda', 'error'],
  too_many_calls: ['Troppe chiamate in un passaggio: alcune non sono state eseguite', 'warn'],
  unknown_tool: ['Il modello ha chiesto uno strumento che non esiste: bloccato', 'warn'],
  invalid_question: ['Domanda non valida', 'error'],
  refusal: ['Il modello non ha risposto per motivi di sicurezza', 'error'],
  max_tokens: ['Risposta interrotta perché troppo lunga', 'error'],
};

export const OUTCOME_LABELS: Record<string, string> = {
  answer: 'risposta pronta',
  refusal: 'il modello non ha risposto',
  max_tokens: 'risposta troppo lunga',
  limit_rounds: 'troppi passaggi',
  limit_tokens: 'troppi dati',
  timeout: 'tempo scaduto',
  model_error: 'errore del modello',
  invalid_question: 'domanda non valida',
  ungrounded: 'risposta non verificabile',
};

export function toolLabel(name: string | undefined): string {
  return (name && TOOL_LABELS[name]) || `Strumento ${name ?? ''}`.trim();
}

function group(value: number, digits = 0): string {
  const [whole, fraction] = value.toFixed(digits).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return fraction && /[1-9]/.test(fraction) ? `${grouped},${fraction}` : grouped;
}

export const PHASE_START = 'Leggo la domanda';
export const PHASE_DRAFT = 'Scrivo la risposta';

export function phaseOf(step: AgentStep, current: string | undefined): string | undefined {
  switch (step.event) {
    case 'run_started':
      return PHASE_START;
    case 'model_request':
      return (step.round ?? 1) > 1 ? 'Il modello legge i dati trovati' : 'Il modello legge la domanda';
    case 'tool_call':
      return 'Consulto i dati di Radar Gare IT';
    case 'grounding_check':
    case 'model_response':
      return step.event === 'model_response' && step.stop === 'tool_calls' ? 'Consulto i dati di Radar Gare IT' : 'Controllo le fonti';
    case 'feedback':
      return 'Il modello corregge la bozza';
    default:
      return current;
  }
}

function rate(tokens: number | undefined, ms: number | undefined): string | null {
  if (!tokens || !ms) return null;
  const value = (tokens * 1000) / ms;
  return group(value, value >= 100 ? 0 : 1);
}

export function describeSpeed(metrics: AgentMetrics | undefined): string | undefined {
  if (!metrics) return undefined;
  const parts: string[] = [];
  if (metrics.prompt_tokens) {
    const read = rate(metrics.prompt_tokens, metrics.prompt_ms);
    parts.push(`letti ${group(metrics.prompt_tokens)} token${read ? ` (${read}/s)` : ''}`);
  }
  if (metrics.output_tokens) {
    const written = rate(metrics.output_tokens, metrics.output_ms);
    parts.push(`scritti ${group(metrics.output_tokens)}${written ? ` (${written}/s)` : ''}`);
  }
  if (metrics.load_ms && metrics.load_ms >= 1000) parts.push(`caricamento modello ${seconds(metrics.load_ms)}`);
  return parts.length ? parts.join(' · ') : undefined;
}

export function seconds(ms: number | undefined): string {
  const value = (ms ?? 0) / 1000;
  return `${value.toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
}

function argumentValue(key: string, value: unknown): string {
  if (key === 'section' && typeof value === 'string') return SECTION_LABELS[value] ?? value;
  if (key === 'sort' && typeof value === 'string') return SORT_LABELS[value] ?? value;
  if ((key === 'min_value' || key === 'max_value') && typeof value === 'number') return formatEuro(value);
  if (typeof value === 'boolean') return value ? 'sì' : 'no';
  if (typeof value === 'string') return `“${value}”`;
  if (typeof value === 'number') return String(value);
  return JSON.stringify(value);
}

export function describeArguments(args: Record<string, unknown> | undefined): string | undefined {
  if (!args) return undefined;
  const parts = Object.entries(args)
    .filter(([key, value]) => value !== null && value !== undefined && value !== '' && key !== 'mode' && !(key === 'page' && value === 1))
    .map(([key, value]) => {
      if (key === 'include_discarded') return value ? 'anche scartate' : null;
      return `${ARGUMENT_LABELS[key] ?? key}: ${argumentValue(key, value)}`;
    })
    .filter((part): part is string => part !== null);
  return parts.length ? parts.join(' · ') : undefined;
}

function unknownValues(unknown: Record<string, unknown> | undefined): string | undefined {
  if (!unknown) return undefined;
  const values = Object.values(unknown).flatMap((v) => (Array.isArray(v) ? v : []));
  return values.length ? `Non trovati: ${values.join(', ')}` : undefined;
}

function resultText(step: AgentStep): string {
  if (step.executed === false) return 'non eseguita';
  if (step.is_error) return step.error ? `errore: ${step.error}` : 'errore';
  const parts: string[] = [];
  if (step.publication_number) parts.push(`gara ${step.publication_number} letta`);
  if (typeof step.count === 'number') parts.push(step.count === 1 ? '1 risultato' : `${step.count} risultati`);
  if (step.search_mode === 'text') parts.push('ricerca solo per parole');
  if (step.search_mode === 'hybrid') parts.push('ricerca per parole e significato');
  return parts.length ? parts.join(' · ') : 'fatto';
}

const TABLE_TITLES: Record<string, string> = {
  search_tenders: 'Gare trovate',
  list_deadlines: 'Scadenze',
  list_section: 'Sezione',
};

export function tableTitle(table: AgentResultTable): string {
  const { section, ...rest } = table.arguments;
  const base = TABLE_TITLES[table.tool] ?? 'Gare';
  const head = table.tool === 'list_section' && typeof section === 'string' ? `${base} ${SECTION_LABELS[section] ?? section}` : base;
  const filters = describeArguments(table.tool === 'list_section' ? rest : table.arguments);
  return filters ? `${head} · ${filters}` : head;
}

export function gareCount(n: number): string {
  return n === 1 ? '1 gara' : `${n} gare`;
}

export function describeStep(step: AgentStep): TimelineItem | null {
  const id = `s${step.seq}`;
  switch (step.event) {
    case 'run_started':
      return {
        id,
        kind: 'info',
        tone: 'neutral',
        title: 'Domanda ricevuta',
        meta: [step.model, step.prompt_version && `prompt ${step.prompt_version}`].filter(Boolean).join(' · ') || undefined,
      };
    case 'model_thinking':
      return { id, kind: 'thinking', tone: 'neutral', title: 'Ragionamento del modello', detail: step.thinking };
    case 'model_response': {
      const meta = [seconds(step.elapsed_ms), describeSpeed(step.metrics)].filter(Boolean).join(' · ');
      if (step.stop === 'tool_calls') {
        return { id, kind: 'model', tone: 'neutral', title: 'Il modello decide quali dati consultare', detail: step.text || undefined, meta };
      }
      if (step.stop === 'max_tokens' || step.stop === 'refusal') return null;
      return { id, kind: 'model', tone: 'neutral', title: 'Il modello scrive una bozza di risposta', meta };
    }
    case 'model_error':
      return { id, kind: 'model', tone: 'error', title: 'Errore del modello', detail: step.message };
    case 'tool_call':
      return {
        id: `call-${step.call_id ?? step.seq}`,
        kind: 'tool',
        tone: 'neutral',
        title: toolLabel(step.name),
        detail: describeArguments(step.arguments),
        pending: true,
      };
    case 'grounding_check':
      return step.passed
        ? { id, kind: 'check', tone: 'ok', title: 'Controllo delle fonti: superato' }
        : { id, kind: 'check', tone: 'warn', title: 'Controllo delle fonti: dati non trovati', detail: unknownValues(step.unknown) };
    case 'guard': {
      const [title, tone] = GUARD_LABELS[step.kind ?? ''] ?? [`Controllo automatico: ${step.kind ?? ''}`, 'warn'];
      return { id, kind: 'check', tone, title };
    }
    case 'nudge_confirmed':
      return { id, kind: 'check', tone: 'ok', title: 'Risposta confermata: non servivano dati' };
    case 'user_notice':
      return { id, kind: 'check', tone: 'warn', title: 'Avviso aggiunto alla risposta', detail: step.notices?.join('\n') };
    case 'run_finished': {
      const ok = step.outcome === 'answer';
      return {
        id,
        kind: 'end',
        tone: ok ? 'ok' : 'warn',
        title: ok ? 'Risposta pronta' : `Conclusa: ${OUTCOME_LABELS[step.outcome ?? ''] ?? step.outcome}`,
        meta: seconds(step.elapsed_ms),
      };
    }
    case 'run_cancelled':
      return { id, kind: 'end', tone: 'warn', title: 'Domanda interrotta' };
    case 'table_page':
      return step.is_error
        ? { id, kind: 'tool', tone: 'error', title: step.page ? `Pagina ${step.page} dei risultati non letta` : 'Pagina dei risultati non letta', detail: 'La tabella mostra le gare lette fino a qui.' }
        : {
            id,
            kind: 'tool',
            tone: 'ok',
            title: 'Leggo altre gare per la tabella',
            meta: [step.page ? `pagina ${step.page}` : null, gareCount(step.rows ?? 0), seconds(step.elapsed_ms)].filter(Boolean).join(' · '),
          };
    case 'result_tables': {
      const tables = step.tables ?? [];
      const rows = tables.reduce((sum, t) => sum + t.rows, 0);
      return {
        id,
        kind: 'check',
        tone: 'ok',
        title: tables.length > 1 ? `${tables.length} tabelle preparate dai risultati` : 'Tabella preparata dai risultati',
        meta: gareCount(rows),
      };
    }
    default:
      return null;
  }
}

export function applyStep(timeline: TimelineItem[], step: AgentStep): TimelineItem[] {
  if (step.event === 'tool_result') {
    const target = `call-${step.call_id ?? ''}`;
    const tone: StepTone = step.is_error || step.executed === false ? 'error' : 'ok';
    const found = timeline.some((item) => item.id === target);
    const update = { tone, pending: false, meta: [resultText(step), step.elapsed_ms !== undefined ? seconds(step.elapsed_ms) : null].filter(Boolean).join(' · ') };
    if (found) return timeline.map((item) => (item.id === target ? { ...item, ...update } : item));
    return [...timeline, { id: target || `s${step.seq}`, kind: 'tool', title: toolLabel(step.name), ...update }];
  }
  const item = describeStep(step);
  if (!item || timeline.some((existing) => existing.id === item.id)) return timeline;
  return [...timeline, item];
}

function updateTurn(state: AgentChatState, id: string, change: (turn: ChatTurn) => ChatTurn): AgentChatState {
  return { ...state, turns: state.turns.map((turn) => (turn.id === id ? change(turn) : turn)) };
}

export function agentChatReducer(state: AgentChatState, action: AgentChatAction): AgentChatState {
  switch (action.type) {
    case 'ask':
      return {
        ...state,
        notice: null,
        selectedId: action.id,
        turns: [...state.turns, { id: action.id, question: action.question, status: 'running', startedAt: action.now, phase: PHASE_START, timeline: [] }],
      };
    case 'event': {
      const { event } = action;
      if (event.type === 'start') {
        return {
          ...state,
          conversationId: event.data.conversation_id,
          notice: event.data.expired ? MSG_EXPIRED : state.notice,
        };
      }
      return updateTurn(state, action.id, (turn) => {
        if (turn.status !== 'running') return turn;
        switch (event.type) {
          case 'step': {
            const step = event.data;
            const reset = step.event === 'model_request' || (step.event === 'model_response' && step.stop === 'tool_calls');
            return {
              ...turn,
              timeline: applyStep(turn.timeline, step),
              phase: phaseOf(step, turn.phase),
              draft: reset ? undefined : turn.draft,
            };
          }
          case 'delta':
            return typeof event.data.text === 'string' && event.data.text
              ? { ...turn, draft: (turn.draft ?? '') + event.data.text, phase: PHASE_DRAFT }
              : turn;
          case 'answer':
            return { ...turn, answer: event.data.text, tables: readTables(event.data.tables), outcome: event.data.outcome, draft: undefined };
          case 'done':
            return { ...turn, status: 'done', done: event.data, outcome: event.data.outcome };
          case 'error':
            return { ...turn, status: 'failed', draft: undefined, error: event.data.message };
          default:
            return turn;
        }
      });
    }
    case 'fail':
      return updateTurn(state, action.id, (turn) => (turn.status === 'running' ? { ...turn, status: 'failed', draft: undefined, error: action.message } : turn));
    case 'stop':
      return updateTurn(state, action.id, (turn) =>
        turn.status === 'running'
          ? {
              ...turn,
              status: 'stopped',
              draft: undefined,
              error: MSG_STOPPED,
              timeline: [...turn.timeline.map((item) => ({ ...item, pending: false })), { id: 'stopped', kind: 'end', tone: 'warn', title: 'Domanda interrotta' }],
            }
          : turn,
      );
    case 'select':
      return state.turns.some((turn) => turn.id === action.id) ? { ...state, selectedId: action.id } : state;
    case 'reset':
      return INITIAL_CHAT;
    default:
      return state;
  }
}

export function selectedTurn(state: AgentChatState): ChatTurn | undefined {
  return state.turns.find((turn) => turn.id === state.selectedId) ?? state.turns[state.turns.length - 1];
}

export function isRunning(state: AgentChatState): boolean {
  return state.turns.some((turn) => turn.status === 'running');
}

export function hasThinking(turn: ChatTurn): boolean {
  return turn.timeline.some((item) => item.kind === 'thinking');
}
