import { useEffect, useRef, useState } from 'react';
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

function status(turn: ChatTurn | undefined): string {
  if (!turn) return '';
  if (turn.status === 'running') return 'L’assistente sta elaborando la risposta.';
  if (turn.status === 'done') return !turn.outcome || turn.outcome === 'answer' ? 'Risposta pronta.' : `Domanda conclusa: ${OUTCOME_LABELS[turn.outcome] ?? turn.outcome}.`;
  return turn.error ?? '';
}

interface TurnViewProps {
  turn: ChatTurn;
  selected: boolean;
  onShowSteps: () => void;
}

function TurnView({ turn, selected, onShowSteps }: TurnViewProps) {
  const label = `Risposta a: ${turn.question.slice(0, 60)}`;
  return (
    <li className={styles.turn}>
      <div className={styles.question}>
        <span className="sr">Tu: </span>
        {turn.question}
      </div>
      <article className={styles.answer} aria-label={label}>
        {turn.status === 'running' && <p className={styles.pending}>Sto consultando i dati di Radar Gare IT…</p>}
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
                {turn.outcome && turn.outcome !== 'answer' ? `${OUTCOME_LABELS[turn.outcome] ?? turn.outcome} · ` : ''}
                {seconds(turn.done.elapsed_ms)}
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
  const { state, running } = chat;
  const turn = selectedTurn(state);
  const latest = state.turns[state.turns.length - 1];
  const now = useNow(running);
  const [panelOpen, setPanelOpen] = useState(false);
  const end = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [state.turns.length, latest?.answer, latest?.status]);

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
                <TurnView key={item.id} turn={item} selected={item.id === turn?.id} onShowSteps={() => showSteps(item.id)} />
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
