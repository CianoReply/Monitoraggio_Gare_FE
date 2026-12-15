import { useEffect, useRef } from 'react';
import { hasThinking, OUTCOME_LABELS, seconds, type ChatTurn } from '../../domain/agentSteps';
import styles from './AgentTimeline.module.css';

interface AgentTimelineProps {
  turn: ChatTurn | undefined;
  now: number;
}

function cost(value: number | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  if (value === 0) return 'costo 0';
  return `costo stimato $${value.toFixed(4)}`;
}

export function AgentTimeline({ turn, now }: AgentTimelineProps) {
  const end = useRef<HTMLLIElement | null>(null);
  const count = turn?.timeline.length ?? 0;

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [count]);

  if (!turn) {
    return <p className={styles.empty}>Quando fai una domanda, qui vedi in tempo reale i passi dell’agente: quali dati consulta, cosa trova e i controlli prima della risposta.</p>;
  }

  const running = turn.status === 'running';
  const done = turn.done;

  return (
    <div className={styles.wrap}>
      <p className={styles.question}>
        <span className="sr">Domanda: </span>
        {turn.question}
      </p>
      <ol className={styles.list}>
        {turn.timeline.map((item) => (
          <li key={item.id} className={`${styles.item} ${styles[item.tone]} ${item.kind === 'thinking' ? styles.thinking : ''}`}>
            <span className={`${styles.dot}${item.pending && running ? ` ${styles.pulse}` : ''}`} aria-hidden="true" />
            <div className={styles.body}>
              <p className={styles.title}>
                {item.title}
                {item.pending && running && <span className={styles.wait}> · in corso</span>}
              </p>
              {item.detail && <p className={styles.detail}>{item.detail}</p>}
              {item.meta && <p className={`${styles.meta} data`}>{item.meta}</p>}
            </div>
          </li>
        ))}
        {running && (
          <li className={`${styles.item} ${styles.neutral}`} ref={end}>
            <span className={`${styles.dot} ${styles.pulse}`} aria-hidden="true" />
            <div className={styles.body}>
              <p className={styles.title}>
                {turn.phase ?? 'Elaborazione in corso'} <span className="data">{Math.max(0, Math.floor((now - turn.startedAt) / 1000))} s</span>
              </p>
            </div>
          </li>
        )}
        {!running && <li ref={end} className={styles.anchor} aria-hidden="true" />}
      </ol>
      {!running && !hasThinking(turn) && turn.status === 'done' && (
        <p className={styles.note}>Il modello in uso non espone il proprio ragionamento: qui vedi i passi dell’agente registrati nella traccia.</p>
      )}
      {done && (
        <dl className={`${styles.summary} data`}>
          <div>
            <dt>Esito</dt>
            <dd>{OUTCOME_LABELS[done.outcome] ?? done.outcome}</dd>
          </div>
          <div>
            <dt>Modello</dt>
            <dd>{done.model}</dd>
          </div>
          <div>
            <dt>Tempo</dt>
            <dd>{seconds(done.elapsed_ms)}</dd>
          </div>
          <div>
            <dt>Token</dt>
            <dd>
              {done.input_tokens ?? 0} in · {done.output_tokens ?? 0} out{cost(done.cost_usd) ? ` · ${cost(done.cost_usd)}` : ''}
            </dd>
          </div>
          <div>
            <dt>Traccia</dt>
            <dd className={styles.trace}>{done.trace_id}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}
