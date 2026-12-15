import { useEffect, useRef, useState } from 'react';
import { fetchAgentHealth, type AgentHealth } from '../api/agent';
import { useAgentChat } from '../app/useAgentChat';
import { AgentComposer } from '../components/AgentComposer/AgentComposer';
import { Markdown } from '../components/AgentAnswer/Markdown';
import { AgentTimeline } from '../components/AgentTimeline/AgentTimeline';
import { EXAMPLE_QUESTIONS, OUTCOME_LABELS, seconds, selectedTurn, type ChatTurn } from '../domain/agentSteps';
import styles from './AssistantPage.module.css';

function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}

function useAgentHealth(): AgentHealth | null | undefined {
  const [health, setHealth] = useState<AgentHealth | null | undefined>(undefined);
  useEffect(() => {
    const abort = new AbortController();
    let timer: number | undefined;
    const load = async () => {
      const next = await fetchAgentHealth(abort.signal);
      if (abort.signal.aborted) return;
      setHealth(next);
      if (next?.warm_up === 'running') timer = window.setTimeout(load, 2000);
    };
    void load();
    return () => {
      abort.abort();
      window.clearTimeout(timer);
    };
  }, []);
  return health;
}

function modelName(model: string): string {
  const name = model.replace(/^(ollama|anthropic):/, '').replace(/^hf\.co\//, '');
  return name.length > 48 ? `${name.slice(0, 47)}…` : name;
}

function AgentStatus({ health }: { health: AgentHealth | null | undefined }) {
  if (health === undefined) return null;
  if (health === null) {
    return (
      <p className={`${styles.status} ${styles.statusOff}`}>
        <span className={styles.statusDot} aria-hidden="true" />
        Assistente non raggiungibile
      </p>
    );
  }
  const local = health.model.startsWith('ollama:');
  const warming = health.warm_up === 'running';
  const label = warming ? 'Preparazione del modello' : local ? 'Modello locale' : 'Modello';
  return (
    <p className={`${styles.status} ${warming ? styles.statusWarm : styles.statusOn}`} title={health.model}>
      <span className={`${styles.statusDot}${warming ? ` ${styles.statusPulse}` : ''}`} aria-hidden="true" />
      {label}
      <span className={`${styles.statusModel} data`}>{modelName(health.model)}</span>
    </p>
  );
}

function Working({ turn, now }: { turn: ChatTurn; now: number }) {
  const elapsed = Math.max(0, Math.floor((now - turn.startedAt) / 1000));
  return (
    <div className={styles.working}>
      <span className={styles.dots} aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span className={styles.phase}>{turn.phase ?? 'Sto consultando i dati di Radar Gare IT'}…</span>
      <span className={`${styles.elapsed} data`}>{elapsed} s</span>
    </div>
  );
}

function status(turn: ChatTurn | undefined): string {
  if (!turn) return '';
  if (turn.status === 'running') return 'L’assistente sta elaborando la risposta.';
  if (turn.status === 'done') return !turn.outcome || turn.outcome === 'answer' ? 'Risposta pronta.' : `Domanda conclusa: ${OUTCOME_LABELS[turn.outcome] ?? turn.outcome}.`;
  return turn.error ?? '';
}

interface TurnViewProps {
  turn: ChatTurn;
  selected: boolean;
  now: number;
  onShowSteps: () => void;
}

function rounds(count: number | undefined): string | null {
  if (!count) return null;
  return count === 1 ? '1 passaggio' : `${count} passaggi`;
}

function TurnView({ turn, selected, now, onShowSteps }: TurnViewProps) {
  const label = `Risposta a: ${turn.question.slice(0, 60)}`;
  return (
    <li className={styles.turn}>
      <div className={styles.question}>
        <span className="sr">Tu: </span>
        {turn.question}
      </div>
      <article className={styles.answer} aria-label={label}>
        {turn.status === 'running' && !turn.draft && <Working turn={turn} now={now} />}
        {turn.status === 'running' && turn.draft && (
          <div className={styles.draft}>
            <p className={styles.draftLabel}>
              <span className={styles.draftDot} aria-hidden="true" />
              Bozza in scrittura · il controllo delle fonti decide la risposta finale
            </p>
            <div className={styles.draftText}>
              <Markdown text={turn.draft} label={`Bozza: ${turn.question.slice(0, 60)}`} />
            </div>
          </div>
        )}
        {turn.answer && <Markdown text={turn.answer} label={label} />}
        {!turn.answer && turn.status !== 'running' && turn.error && (
          <p className={turn.status === 'stopped' ? styles.stopped : styles.failed} role={turn.status === 'failed' ? 'alert' : undefined}>
            {turn.error}
          </p>
        )}
        {(turn.answer || turn.status !== 'running') && (
          <footer className={styles.answerFoot}>
            {turn.answer && <span className={styles.aiLabel}>Contenuto generato con IA, da verificare sulle fonti</span>}
            {turn.done && (
              <span className="data">
                {[
                  turn.outcome && turn.outcome !== 'answer' ? (OUTCOME_LABELS[turn.outcome] ?? turn.outcome) : null,
                  rounds(turn.done.rounds),
                  seconds(turn.done.elapsed_ms),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            )}
            <button type="button" className={`btn-quiet ${styles.steps}`} aria-pressed={selected} onClick={onShowSteps}>
              Vedi il ragionamento
            </button>
          </footer>
        )}
      </article>
    </li>
  );
}

export function AssistantPage() {
  const chat = useAgentChat();
  const health = useAgentHealth();
  const { state, running } = chat;
  const turn = selectedTurn(state);
  const latest = state.turns[state.turns.length - 1];
  const now = useNow(running);
  const [panelOpen, setPanelOpen] = useState(false);
  const end = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [state.turns.length, latest?.answer, latest?.status, latest?.draft]);

  const showSteps = (id: string) => {
    chat.select(id);
    setPanelOpen(true);
  };

  return (
    <section className={`sec ${styles.page}`}>
      <header className="page-head">
        <div>
          <h1 className="title">Assistente</h1>
          <p className="sub">Domande sulle gare in linguaggio naturale. Solo lettura: l’assistente non modifica dati né decisioni.</p>
          <AgentStatus health={health} />
        </div>
        {state.turns.length > 0 && (
          <button type="button" className="btn btn-quiet" onClick={chat.reset}>
            Nuova conversazione
          </button>
        )}
      </header>

      <div className={styles.layout}>
        <div className={styles.chat}>
          <button
            type="button"
            className={`btn btn-ghost ${styles.toggle}`}
            aria-expanded={panelOpen}
            aria-controls="agent-steps"
            onClick={() => setPanelOpen((open) => !open)}
          >
            {panelOpen ? 'Nascondi il ragionamento' : 'Mostra il ragionamento'}
          </button>
          {state.notice && <p className={styles.notice}>{state.notice}</p>}

          {state.turns.length === 0 ? (
            <div className={styles.intro}>
              <p className={styles.introTitle}>Cosa vuoi sapere?</p>
              <p className={styles.introText}>L’assistente cerca tra le gare raccolte da Radar Gare IT e risponde solo con dati che può verificare. Puoi partire da un esempio:</p>
              <ul className={styles.examples}>
                {EXAMPLE_QUESTIONS.map((question) => (
                  <li key={question}>
                    <button type="button" className={styles.example} onClick={() => chat.ask(question)}>
                      {question}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ol className={styles.turns} aria-label="Conversazione">
              {state.turns.map((item) => (
                <TurnView key={item.id} turn={item} selected={item.id === turn?.id} now={now} onShowSteps={() => showSteps(item.id)} />
              ))}
            </ol>
          )}
          <div ref={end} />

          <div className={styles.composerWrap}>
            <AgentComposer running={running} onAsk={chat.ask} onStop={chat.stop} />
          </div>
          <p className="sr" role="status">
            {status(latest)}
          </p>
        </div>

        <aside id="agent-steps" className={styles.panel} data-open={panelOpen} aria-labelledby="agent-steps-title">
          <div className={styles.panelHead}>
            <h2 id="agent-steps-title" className={styles.panelTitle}>
              Ragionamento dell’agente
            </h2>
            <p className={styles.panelSub}>Passi in tempo reale, dalla traccia della domanda</p>
          </div>
          <AgentTimeline turn={turn} now={now} />
        </aside>
      </div>
    </section>
  );
}
