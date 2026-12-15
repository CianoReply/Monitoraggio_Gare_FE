import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { MAX_QUESTION_CHARS } from '../../api/agent';
import styles from './AgentComposer.module.css';

interface AgentComposerProps {
  running: boolean;
  onAsk: (question: string) => void;
  onStop: () => void;
}

const MAX_HEIGHT = 220;

export function AgentComposer({ running, onAsk, onStop }: AgentComposerProps) {
  const [value, setValue] = useState('');
  const field = useRef<HTMLTextAreaElement | null>(null);

  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
  }, [value]);

  const wasRunning = useRef(running);
  useEffect(() => {
    if (wasRunning.current && !running) field.current?.focus({ preventScroll: true });
    wasRunning.current = running;
  }, [running]);

  const canSend = !running && value.trim().length > 0;

  const submit = () => {
    if (!canSend) return;
    onAsk(value);
    setValue('');
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  const left = MAX_QUESTION_CHARS - value.length;

  return (
    <form className={styles.composer} onSubmit={onSubmit}>
      <label htmlFor="agent-question" className="sr">
        Domanda per l’assistente
      </label>
      <textarea
        id="agent-question"
        ref={field}
        className={styles.field}
        value={value}
        rows={1}
        maxLength={MAX_QUESTION_CHARS}
        placeholder="Chiedi qualcosa sulle gare, per esempio: quali scadono questa settimana?"
        aria-describedby="agent-question-hint"
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <div className={styles.bar}>
        <p id="agent-question-hint" className={styles.hint}>
          Invio per inviare, Maiusc+Invio per andare a capo.
          {left < 500 && <span className="data"> Restano {left} caratteri.</span>}
        </p>
        {running ? (
          <button type="button" className="btn btn-ghost" onClick={onStop}>
            Interrompi
          </button>
        ) : (
          <button type="submit" className="btn btn-primary" disabled={!canSend}>
            Invia
          </button>
        )}
      </div>
    </form>
  );
}
