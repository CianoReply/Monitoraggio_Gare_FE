import { Fragment, type ReactNode } from 'react';
import { IconExternal } from '../icons';

const URL_RE = /(https?:\/\/[^\s<>"]+)/g;

/** Testo del backend con i link resi cliccabili; nessun HTML interpretato. */
export function linkify(text: string): ReactNode[] {
  return text.split(URL_RE).map((part, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
    const trail = /[.,;:!?)\]]+$/.exec(part)?.[0] ?? '';
    const href = trail ? part.slice(0, -trail.length) : part;
    return (
      <Fragment key={i}>
        <a className="ext" href={href} target="_blank" rel="noopener noreferrer">
          {href}
          <IconExternal />
          <span className="sr"> (si apre in una nuova scheda)</span>
        </a>
        {trail}
      </Fragment>
    );
  });
}
