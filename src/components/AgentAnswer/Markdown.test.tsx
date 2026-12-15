import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { parseMarkdown, safeHref } from '../../domain/markdown';
import { Markdown } from './Markdown';

const TABLE = ['Ecco le gare:', '', '| Id | Numero di pubblicazione | Titolo |', '|---|:---:|---|', '| 42 | 123456-2026 | **Servizi cloud** |', '| 43 | 123457-2026 |', '', 'Fine.'].join('\n');

describe('markdown delle risposte', () => {
  it('riconosce paragrafi, tabelle ed elenchi', () => {
    const blocks = parseMarkdown(`${TABLE}\n\n- uno\n- due\n\n1. primo\n2. secondo\n\n## Titolo`);
    expect(blocks.map((b) => b.type)).toEqual(['paragraph', 'table', 'paragraph', 'list', 'list', 'heading']);
    const table = blocks[1];
    expect(table.type === 'table' && table.rows).toEqual([
      ['42', '123456-2026', '**Servizi cloud**'],
      ['43', '123457-2026', ''],
    ]);
  });

  it('mostra la tabella con intestazioni e una regione scorrevole', () => {
    render(<Markdown text={TABLE} label="Risposta" />);
    const region = screen.getByRole('region', { name: 'Risposta: tabella 2' });
    expect(region).toHaveAttribute('tabindex', '0');
    const table = within(region).getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Id', 'Numero di pubblicazione', 'Titolo']);
    expect(within(table).getByText('Servizi cloud').tagName).toBe('STRONG');
  });

  it('non interpreta HTML e accetta solo link http e https', () => {
    const { container } = render(
      <Markdown text={'<img src=x onerror="alert(1)"> [TED](https://ted.europa.eu/it/notice/1) [male](javascript:alert(1))'} label="Risposta" />,
    );
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror="alert(1)">');
    const link = screen.getByRole('link', { name: /TED/ });
    expect(link).toHaveAttribute('href', 'https://ted.europa.eu/it/notice/1');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.queryByRole('link', { name: /male/ })).toBeNull();
    expect(safeHref('javascript:alert(1)')).toBeNull();
    expect(safeHref('data:text/html,x')).toBeNull();
  });
});
