import { describe, expect, it } from 'vitest';
import type { AgentStep } from '../api/agent';
import { agentChatReducer, applyStep, describeArguments, describeSpeed, describeStep, INITIAL_CHAT, isRunning, MSG_EXPIRED, MSG_STOPPED, PHASE_DRAFT, PHASE_START, selectedTurn, tableTitle, type AgentChatState, type AgentChatAction } from './agentSteps';

const step = (fields: Partial<AgentStep> & { event: string }, seq = 1): AgentStep => ({ seq, ts: '2026-10-13T09:00:00Z', ...fields });

function asked(question = 'Quali gare?'): AgentChatState {
  return agentChatReducer(INITIAL_CHAT, { type: 'ask', id: 'q1', question, now: 1000 });
}

describe('passi dell’agente in italiano', () => {
  it('descrive gli strumenti con argomenti leggibili', () => {
    expect(describeStep(step({ event: 'tool_call', call_id: 'c1', name: 'search_tenders', arguments: { text: 'cloud', min_score: 4, mode: 'hybrid', page: 1, include_discarded: false } }))).toMatchObject({
      id: 'call-c1',
      title: 'Cerco gare',
      detail: 'testo: “cloud” · punteggio minimo: 4',
      pending: true,
    });
    expect(describeArguments({ section: 'watchlist', sort: 'deadline', include_discarded: true })).toBe('sezione: In osservazione · ordine: scadenza · anche scartate');
    expect(describeStep(step({ event: 'tool_call', call_id: 'c2', name: 'strumento_nuovo' }))?.title).toBe('Strumento strumento_nuovo');
  });

  it('unisce chiamata e risultato nello stesso passo', () => {
    let timeline = applyStep([], step({ event: 'tool_call', call_id: 'c1', name: 'search_tenders', arguments: { text: 'cloud' } }));
    timeline = applyStep(timeline, step({ event: 'tool_result', call_id: 'c1', name: 'search_tenders', executed: true, is_error: false, count: 3, search_mode: 'hybrid', elapsed_ms: 120 }, 2));
    expect(timeline).toHaveLength(1);
    expect(timeline[0]).toMatchObject({ tone: 'ok', pending: false, meta: '3 risultati · ricerca per parole e significato · 0,1 s' });
  });

  it('mostra gli errori degli strumenti e le chiamate non eseguite', () => {
    let timeline = applyStep([], step({ event: 'tool_call', call_id: 'c1', name: 'get_tender' }));
    timeline = applyStep(timeline, step({ event: 'tool_result', call_id: 'c1', name: 'get_tender', executed: true, is_error: true, error: 'La gara non esiste.' }, 2));
    expect(timeline[0]).toMatchObject({ tone: 'error', meta: 'errore: La gara non esiste.' });
    const skipped = applyStep([], step({ event: 'tool_result', call_id: 'c9', name: 'get_tender', executed: false, is_error: true }));
    expect(skipped[0]).toMatchObject({ title: 'Leggo la gara', tone: 'error', meta: 'non eseguita' });
  });

  it('controllo delle fonti, controlli automatici e fine', () => {
    expect(describeStep(step({ event: 'grounding_check', passed: true }))).toMatchObject({ tone: 'ok', title: 'Controllo delle fonti: superato' });
    expect(describeStep(step({ event: 'grounding_check', passed: false, unknown: { publication_numbers: ['999999-2026'], tender_ids: [] } }))).toMatchObject({
      tone: 'warn',
      detail: 'Non trovati: 999999-2026',
    });
    expect(describeStep(step({ event: 'guard', kind: 'grounding_retry' }))?.tone).toBe('warn');
    expect(describeStep(step({ event: 'guard', kind: 'ungrounded' }))?.tone).toBe('error');
    expect(describeStep(step({ event: 'run_finished', outcome: 'answer', elapsed_ms: 64700 }))).toMatchObject({ tone: 'ok', title: 'Risposta pronta', meta: '64,7 s' });
    expect(describeStep(step({ event: 'run_finished', outcome: 'timeout', elapsed_ms: 1 }))?.title).toBe('Conclusa: tempo scaduto');
  });

  it('il ragionamento del modello è un passo a sé; i passi tecnici non utili sono omessi', () => {
    expect(describeStep(step({ event: 'model_thinking', thinking: 'Devo cercare per periodo.' }))).toMatchObject({ kind: 'thinking', detail: 'Devo cercare per periodo.' });
    expect(describeStep(step({ event: 'model_response', stop: 'tool_calls', text: 'Cerco.', elapsed_ms: 1500 }))).toMatchObject({ detail: 'Cerco.', meta: '1,5 s' });
    expect(describeStep(step({ event: 'model_request', round: 1 }))).toBeNull();
    expect(describeStep(step({ event: 'feedback' }))).toBeNull();
    expect(describeStep(step({ event: 'evento_futuro' }))).toBeNull();
  });

  it('non duplica un passo ricevuto due volte', () => {
    const once = applyStep([], step({ event: 'grounding_check', passed: true }, 5));
    expect(applyStep(once, step({ event: 'grounding_check', passed: true }, 5))).toHaveLength(1);
  });
});

describe('stato della conversazione', () => {
  it('domanda, passi, risposta e fine', () => {
    let state = asked();
    expect(isRunning(state)).toBe(true);
    state = agentChatReducer(state, { type: 'event', id: 'q1', event: { type: 'start', data: { conversation_id: 'c1', expired: false } } });
    state = agentChatReducer(state, { type: 'event', id: 'q1', event: { type: 'step', data: step({ event: 'run_started', model: 'm', prompt_version: 'v3' }) } });
    state = agentChatReducer(state, { type: 'event', id: 'q1', event: { type: 'answer', data: { text: 'Ecco.', outcome: 'answer' } } });
    state = agentChatReducer(state, {
      type: 'event',
      id: 'q1',
      event: { type: 'done', data: { trace_id: 't', conversation_id: 'c1', outcome: 'answer', model: 'm', prompt_version: 'v3', elapsed_ms: 10 } },
    });
    const turn = selectedTurn(state)!;
    expect(state.conversationId).toBe('c1');
    expect(turn).toMatchObject({ status: 'done', answer: 'Ecco.', outcome: 'answer' });
    expect(turn.timeline[0]).toMatchObject({ title: 'Domanda ricevuta', meta: 'm · prompt v3' });
    expect(isRunning(state)).toBe(false);
  });

  it('conversazione scaduta: avviso', () => {
    const state = agentChatReducer(asked(), { type: 'event', id: 'q1', event: { type: 'start', data: { conversation_id: 'c2', expired: true } } });
    expect(state.notice).toBe(MSG_EXPIRED);
  });

  it('errore del servizio e interruzione', () => {
    const failed = agentChatReducer(asked(), { type: 'event', id: 'q1', event: { type: 'error', data: { code: 'busy', message: 'Occupato' } } });
    expect(selectedTurn(failed)).toMatchObject({ status: 'failed', error: 'Occupato' });
    let stopped = agentChatReducer(asked(), { type: 'event', id: 'q1', event: { type: 'step', data: step({ event: 'tool_call', call_id: 'c1', name: 'get_overview' }) } });
    stopped = agentChatReducer(stopped, { type: 'stop', id: 'q1' });
    const turn = selectedTurn(stopped)!;
    expect(turn).toMatchObject({ status: 'stopped', error: MSG_STOPPED });
    expect(turn.timeline.every((item) => !item.pending)).toBe(true);
    expect(turn.timeline[turn.timeline.length - 1].title).toBe('Domanda interrotta');
    const late = agentChatReducer(stopped, { type: 'event', id: 'q1', event: { type: 'answer', data: { text: 'tardi', outcome: 'answer' } } });
    expect(selectedTurn(late)?.answer).toBeUndefined();
  });

  it('selezione del passo da mostrare e nuova conversazione', () => {
    let state = asked('Prima');
    state = agentChatReducer(state, { type: 'fail', id: 'q1', message: 'x' });
    state = agentChatReducer(state, { type: 'ask', id: 'q2', question: 'Seconda', now: 2000 });
    expect(selectedTurn(state)?.question).toBe('Seconda');
    state = agentChatReducer(state, { type: 'select', id: 'q1' });
    expect(selectedTurn(state)?.question).toBe('Prima');
    expect(agentChatReducer(state, { type: 'select', id: 'nessuno' })).toBe(state);
    expect(agentChatReducer(state, { type: 'reset' })).toEqual(INITIAL_CHAT);
  });

  it('la bozza cresce con i delta, si azzera a ogni passaggio e lascia il posto alla risposta', () => {
    const event = (e: Extract<AgentChatAction, { type: 'event' }>['event']): AgentChatAction => ({ type: 'event', id: 'q1', event: e });
    let state = asked();
    expect(selectedTurn(state)?.phase).toBe(PHASE_START);
    state = agentChatReducer(state, event({ type: 'step', data: step({ event: 'model_request', round: 1 }) }));
    expect(selectedTurn(state)?.phase).toBe('Il modello legge la domanda');
    state = agentChatReducer(state, event({ type: 'delta', data: { text: 'Cerco ' } }));
    expect(selectedTurn(state)).toMatchObject({ draft: 'Cerco ', phase: PHASE_DRAFT });
    state = agentChatReducer(state, event({ type: 'step', data: step({ event: 'model_response', round: 1, stop: 'tool_calls' }, 2) }));
    expect(selectedTurn(state)?.draft).toBeUndefined();
    state = agentChatReducer(state, event({ type: 'step', data: step({ event: 'tool_call', call_id: 'c1', name: 'search_tenders' }, 3) }));
    expect(selectedTurn(state)?.phase).toBe('Consulto i dati di Radar Gare IT');
    state = agentChatReducer(state, event({ type: 'step', data: step({ event: 'model_request', round: 2 }, 4) }));
    expect(selectedTurn(state)?.phase).toBe('Il modello legge i dati trovati');
    state = agentChatReducer(state, event({ type: 'delta', data: { text: 'La gara ' } }));
    state = agentChatReducer(state, event({ type: 'delta', data: { text: '612408-2026.' } }));
    expect(selectedTurn(state)?.draft).toBe('La gara 612408-2026.');
    state = agentChatReducer(state, event({ type: 'step', data: step({ event: 'grounding_check', round: 2, passed: true }, 5) }));
    expect(selectedTurn(state)).toMatchObject({ draft: 'La gara 612408-2026.', phase: 'Controllo le fonti' });
    state = agentChatReducer(state, event({ type: 'answer', data: { text: 'Risposta controllata.', outcome: 'answer' } }));
    expect(selectedTurn(state)).toMatchObject({ answer: 'Risposta controllata.', draft: undefined });
  });

  it('descrive la velocità del modello locale', () => {
    expect(describeSpeed({ prompt_tokens: 3380, prompt_ms: 900, output_tokens: 212, output_ms: 1500, load_ms: 4200 })).toBe('letti 3.380 token (3.756/s) · scritti 212 (141/s) · caricamento modello 4,2 s');
    expect(describeSpeed({ output_tokens: 12, output_ms: 1600 })).toBe('scritti 12 (7,5/s)');
    expect(describeSpeed({ load_ms: 200 })).toBeUndefined();
    expect(describeSpeed(undefined)).toBeUndefined();
    expect(describeStep(step({ event: 'model_response', stop: 'answer', elapsed_ms: 2400, metrics: { prompt_tokens: 1000, prompt_ms: 4000 } }))?.meta).toBe('2,4 s · letti 1.000 token (250/s)');
  });
});

describe('tabelle dei risultati', () => {
  it('i passi delle pagine e delle tabelle hanno un titolo chiaro', () => {
    expect(describeStep(step({ event: 'table_page', page: 2, rows: 20, is_error: false, elapsed_ms: 300 }))).toMatchObject({
      title: 'Leggo altre gare per la tabella',
      tone: 'ok',
      meta: 'pagina 2 · 20 gare · 0,3 s',
    });
    expect(describeStep(step({ event: 'table_page', page: 3, rows: 0, is_error: true }))).toMatchObject({
      title: 'Pagina 3 dei risultati non letta',
      tone: 'error',
    });
    expect(describeStep(step({ event: 'result_tables', tables: [{ call_id: 'a', tool: 'search_tenders', total: 45, rows: 45 }] }))).toMatchObject({
      title: 'Tabella preparata dai risultati',
      meta: '45 gare',
    });
    expect(
      describeStep(
        step({
          event: 'result_tables',
          tables: [
            { call_id: 'a', tool: 'search_tenders', total: 1, rows: 1 },
            { call_id: 'b', tool: 'search_tenders', total: 2, rows: 2 },
          ],
        }),
      ),
    ).toMatchObject({ title: '2 tabelle preparate dai risultati', meta: '3 gare' });
  });

  it('il titolo della tabella dice cosa è stato cercato', () => {
    expect(tableTitle({ tool: 'search_tenders', arguments: { min_value: 250000 }, total: 0, rows: [] })).toBe('Gare trovate · importo minimo: € 250.000');
    expect(tableTitle({ tool: 'search_tenders', arguments: {}, total: 0, rows: [] })).toBe('Gare trovate');
    expect(tableTitle({ tool: 'list_section', arguments: { section: 'watchlist' }, total: 0, rows: [] })).toBe('Sezione In osservazione');
    expect(tableTitle({ tool: 'list_deadlines', arguments: { date_from: '2026-11-01' }, total: 0, rows: [] })).toMatch(/^Scadenze · /);
  });

  it('la risposta porta con sé le tabelle lette in modo sicuro', () => {
    let state = agentChatReducer(INITIAL_CHAT, { type: 'ask', id: 'q1', question: 'Gare sopra 250 mila?', now: 0 });
    state = agentChatReducer(state, {
      type: 'event',
      id: 'q1',
      event: { type: 'answer', data: { text: 'Ci sono 2 gare.', outcome: 'answer', tables: [{ tool: 'search_tenders', arguments: {}, total: 2, rows: [{ id: 1, publication_number: '1-2026' }, { id: 'x' }] }] } },
    });
    const [turn] = state.turns;
    expect(turn.tables?.[0].rows.map((r) => r.id)).toEqual([1]);
    state = agentChatReducer(state, { type: 'event', id: 'q1', event: { type: 'answer', data: { text: 'Ciao.', outcome: 'answer' } } });
    expect(state.turns[0].tables).toEqual([]);
  });
});
