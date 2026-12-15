import type { ReactNode } from 'react';
import { parseMarkdown, safeHref } from '../../domain/markdown';
import styles from './Markdown.module.css';

const INLINE = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;
const PUBLICATION = /(\b\d{5,8}-20\d{2}\b)/g;

type TenderOpener = (publicationNumber: string) => void;

function withTenders(text: string, onTender: TenderOpener | undefined, key: string | number): ReactNode {
  if (!onTender) return text;
  const parts = text.split(PUBLICATION);
  if (parts.length === 1) return text;
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <button key={`${key}-${index}`} type="button" className={`${styles.tender} data`} onClick={() => onTender(part)} title={`Apri il dettaglio della gara ${part}`}>
        {part}
      </button>
    ) : (
      part
    ),
  );
}

function renderInline(text: string, onTender?: TenderOpener): ReactNode[] {
  return text.split(INLINE).map((part, index) => {
    if ((part.startsWith('**') && part.endsWith('**') && part.length > 4) || (part.startsWith('__') && part.endsWith('__') && part.length > 4)) {
      return <strong key={index}>{withTenders(part.slice(2, -2), onTender, index)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={index} className="data">
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const href = safeHref(link[2]);
      if (!href) return link[1];
      return (
        <a key={index} href={href} target="_blank" rel="noopener noreferrer">
          {link[1]}
          <span className="sr"> (si apre in una nuova scheda)</span>
        </a>
      );
    }
    return <span key={index}>{withTenders(part, onTender, index)}</span>;
  });
}

export function Markdown({ text, label, onTender }: { text: string; label: string; onTender?: TenderOpener }) {
  const blocks = parseMarkdown(text);
  return (
    <div className={styles.md}>
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading':
            return (
              <p key={index} className={styles.heading}>
                {renderInline(block.text, onTender)}
              </p>
            );
          case 'list': {
            const List = block.ordered ? 'ol' : 'ul';
            return (
              <List key={index}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{renderInline(item, onTender)}</li>
                ))}
              </List>
            );
          }
          case 'table':
            return (
              <div key={index} className={styles.tableWrap} role="region" aria-label={`${label}: tabella ${index + 1}`} tabIndex={0}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      {block.header.map((cell, cellIndex) => (
                        <th key={cellIndex} scope="col">
                          {renderInline(cell, onTender)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rowIndex) => (
                      <tr key={rowIndex}>
                        {row.map((cell, cellIndex) => (
                          <td key={cellIndex}>{renderInline(cell, onTender)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          default:
            return (
              <p key={index}>
                {block.lines.map((line, lineIndex) => (
                  <span key={lineIndex}>
                    {lineIndex > 0 && <br />}
                    {renderInline(line, onTender)}
                  </span>
                ))}
              </p>
            );
        }
      })}
    </div>
  );
}
