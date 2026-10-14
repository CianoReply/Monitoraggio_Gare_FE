import type { ReactNode } from 'react';
import styles from './StateMessage.module.css';

export interface StateAction {
  label: string;
  onClick: () => void;
  primary?: boolean;
  icon?: ReactNode;
}

interface StateMessageProps {
  variant?: 'empty' | 'error';
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: StateAction;
}

/** Stato vuoto o di errore di una sezione (§9). L'errore viene annunciato con role="alert". */
export function StateMessage({ variant = 'empty', icon, title, description, action }: StateMessageProps) {
  const isError = variant === 'error';
  return (
    <div className={`${styles.state}${isError ? ` ${styles.error}` : ''}`} role={isError ? 'alert' : undefined}>
      {icon && (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      <p className={styles.title}>{title}</p>
      {description && <p className={styles.description}>{description}</p>}
      {action && (
        <button type="button" className={`btn ${action.primary ? 'btn-primary' : 'btn-ghost'} ${styles.action}`} onClick={action.onClick}>
          {action.icon}
          {action.label}
        </button>
      )}
    </div>
  );
}
