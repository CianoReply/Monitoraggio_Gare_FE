import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { DecisionStatus } from '../../api/types';
import { DECISION_META, DECISION_ORDER } from '../../domain/history';
import { IconChevronDown } from '../icons';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import styles from './DecisionMenu.module.css';

interface DecisionMenuProps {
  current: DecisionStatus | null;
  onPick: (status: DecisionStatus) => void;
}

/** "Contrassegna decisione ▾": 4 esiti con badge e descrizione; la voce attuale è evidenziata. */
export function DecisionMenu({ current, onPick }: DecisionMenuProps) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  // Chiusura con click fuori dal menu.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // All'apertura il focus va alla voce attuale (o alla prima).
  useEffect(() => {
    if (!open) return;
    const items = menu.current?.querySelectorAll<HTMLButtonElement>('button');
    const active = menu.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    (active ?? items?.[0])?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation(); // Esc chiude prima il menu, poi il pannello
      close();
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const items = [...(menu.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
      const i = items.indexOf(document.activeElement as HTMLButtonElement);
      const next = (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    }
  };

  return (
    <div ref={wrap} className={styles.wrap} onKeyDown={open ? onKeyDown : undefined}>
      <button
        ref={trigger}
        type="button"
        className="btn btn-primary"
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls={open ? 'decision-menu' : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        Contrassegna decisione
        <IconChevronDown />
      </button>
      {open && (
        <div ref={menu} id="decision-menu" className={styles.menu} role="group" aria-label="Decisione">
          {DECISION_ORDER.map((s) => (
            <button
              key={s}
              type="button"
              className={styles.item}
              aria-pressed={current === s}
              onClick={() => {
                onPick(s);
                close();
              }}
            >
              <StatusBadge status={DECISION_META[s]} />
              <span className={styles.desc}>{DECISION_META[s].description}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
