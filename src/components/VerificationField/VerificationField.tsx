import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { ReportField } from '../../api/types';
import { fieldSource, isDataField, reviewLine, VERIFICATION_META } from '../../domain/report';
import { IconCheck, IconDoc, IconPencil } from '../icons';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import styles from './VerificationField.module.css';

interface VerificationFieldProps {
  field: ReportField;
  /** Prefisso per id univoci (più gare possono avere un campo "f01"). */
  idPrefix: string;
  onConfirm: () => void;
  onCorrect: (value: string) => void;
  /** In futuro dipenderà dai permessi; per ora sempre true. */
  canReview?: boolean;
}

/** Campo del report da verificare: valore, fonte, revisione e azioni "Conferma campo" / "Correggi". */
export function VerificationField({ field, idPrefix, onConfirm, onCorrect, canReview = true }: VerificationFieldProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(field.value);
  const input = useRef<HTMLInputElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const verified = field.verification_status === 'verified';
  const review = reviewLine(field);
  const inputId = `vf-${idPrefix}-${field.id}`;

  useEffect(() => {
    if (editing) input.current?.focus();
  }, [editing]);

  const startEdit = () => {
    setDraft(field.value);
    setEditing(true);
  };

  const stopEdit = () => {
    setEditing(false);
    requestAnimationFrame(() => editButton.current?.focus());
  };

  const save = () => {
    onCorrect(draft);
    stopEdit();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') save();
    if (e.key === 'Escape') {
      e.stopPropagation(); // Esc annulla la correzione senza chiudere il pannello
      stopEdit();
    }
  };

  return (
    <div className={`${styles.vf}${verified ? '' : ` ${styles.todo}`}`}>
      <div className={styles.top}>
        <span className={styles.label}>{field.label}</span>
        <StatusBadge status={VERIFICATION_META[field.verification_status]} />
      </div>

      {editing ? (
        <div className={styles.edit}>
          <label className="sr" htmlFor={inputId}>
            Valore corretto per {field.label}
          </label>
          <input ref={input} id={inputId} className={styles.input} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown} />
          <div className={styles.editActions}>
            <button type="button" className="btn-s btn-s-primary" onClick={save}>
              Salva correzione
            </button>
            <button type="button" className="btn-s" onClick={stopEdit}>
              Annulla
            </button>
          </div>
        </div>
      ) : (
        <p className={`${styles.value}${isDataField(field) ? ' data' : ''}`}>{field.value}</p>
      )}

      <p className={`${styles.src} data`}>
        <IconDoc size={13} />
        {fieldSource(field)}
      </p>
      {review && <p className={styles.rev}>{review}</p>}

      {canReview && !editing && (
        <div className={styles.actions}>
          {!verified && (
            <button type="button" className="btn-s btn-s-ok" onClick={onConfirm}>
              <IconCheck size={14} />
              Conferma campo
            </button>
          )}
          <button ref={editButton} type="button" className="btn-s" onClick={startEdit}>
            <IconPencil />
            Correggi
          </button>
        </div>
      )}
    </div>
  );
}

/** Riquadro con un dato dell'avviso TED, senza azioni di verifica (gara senza report). */
export function TedFact({ label, value, source }: { label: string; value: string; source: string }) {
  return (
    <div className={styles.ted}>
      <p className={styles.label}>{label}</p>
      <p className={`${styles.value} data`}>{value}</p>
      <p className={styles.src}>{source}</p>
    </div>
  );
}
