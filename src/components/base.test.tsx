import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { REPORT_STATUS_META } from '../domain/report';
import { urgency } from '../domain/urgency';
import { FilterChips } from './FilterChips/FilterChips';
import { RelevanceScore } from './RelevanceScore/RelevanceScore';
import { SkeletonCard } from './SkeletonCard/SkeletonCard';
import { StateMessage } from './StateMessage/StateMessage';
import { StatusBadge } from './StatusBadge/StatusBadge';
import { ToastProvider } from './Toast/Toast';
import { useToast } from './Toast/toastContext';
import { ViewToggle } from './ViewToggle/ViewToggle';

describe('StatusBadge', () => {
  it('mostra sempre l’etichetta testuale, con classi di tono e forma', () => {
    render(<StatusBadge status={urgency(2)} />);
    const el = screen.getByText('Scade tra 2 giorni');
    expect(el.className).toMatch(/badge/);
    expect(el.className).toMatch(/red/);
    expect(el.className).toMatch(/iWarn/);
  });

  it('report assente: grigio, cerchio tratteggiato', () => {
    render(<StatusBadge status={REPORT_STATUS_META.absent} />);
    const el = screen.getByText('Report assente');
    expect(el.className).toMatch(/gray/);
    expect(el.className).toMatch(/iNone/);
  });
});

describe('RelevanceScore', () => {
  it('ha aria-label, 5 barrette e N/5', () => {
    const { container } = render(<RelevanceScore score={4} />);
    expect(screen.getByRole('img', { name: 'Rilevanza 4 su 5' })).toBeInTheDocument();
    expect(screen.getByText('4/5')).toHaveClass('data');
    expect(container.querySelectorAll('[class*="pip"]:not([class*="pips"])')).toHaveLength(5);
    expect(container.querySelectorAll('[class*="on"]')).toHaveLength(4);
  });
});

describe('FilterChips', () => {
  it('espone aria-pressed e il conteggio, e notifica il click', async () => {
    const onToggle = vi.fn();
    render(
      <FilterChips
        items={[
          { id: 'all', label: 'Tutte', count: 6, pressed: true },
          { id: 'relevant', label: 'Rilevanti', count: 3, pressed: false },
        ]}
        onToggle={onToggle}
      />,
    );
    expect(screen.getByRole('group', { name: 'Filtri rapidi' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tutte 6' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Rilevanti 3' }));
    expect(onToggle).toHaveBeenCalledWith('relevant');
  });
});

describe('ViewToggle', () => {
  it('segna l’opzione attiva con aria-pressed', async () => {
    const onChange = vi.fn();
    render(
      <ViewToggle
        ariaLabel="Vista"
        value="pipeline"
        onChange={onChange}
        options={[
          { id: 'pipeline', label: 'Pipeline' },
          { id: 'calendar', label: 'Calendario scadenze' },
        ]}
      />,
    );
    expect(screen.getByRole('button', { name: 'Pipeline' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Calendario scadenze' })).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Calendario scadenze' }));
    expect(onChange).toHaveBeenCalledWith('calendar');
  });
});

describe('StateMessage', () => {
  it('errore: role="alert" e bottone primario', async () => {
    const onClick = vi.fn();
    render(<StateMessage variant="error" title="Impossibile caricare lo storico decisioni." description="Riprova tra qualche istante." action={{ label: 'Riprova', onClick, primary: true }} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Impossibile caricare lo storico decisioni.');
    const btn = screen.getByRole('button', { name: 'Riprova' });
    expect(btn).toHaveClass('btn', 'btn-primary');
    await userEvent.click(btn);
    expect(onClick).toHaveBeenCalled();
  });

  it('vuoto: nessun alert', () => {
    render(<StateMessage title="Nessuna decisione registrata" />);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('SkeletonCard', () => {
  it('renderizza le varianti senza testo', () => {
    const { container } = render(
      <>
        <SkeletonCard />
        <SkeletonCard variant="lane-long" />
        <SkeletonCard variant="history" />
      </>,
    );
    expect(container.textContent).toBe('');
  });
});

describe('Toast', () => {
  afterEach(() => vi.useRealTimers());

  it('mostra il messaggio con role="status" e lo chiude dopo 2,6 s', () => {
    vi.useFakeTimers();
    function Trigger() {
      const show = useToast();
      return <button onClick={() => show('Correzione salvata')}>mostra</button>;
    }
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    act(() => screen.getByRole('button').click());
    expect(screen.getByRole('status')).toHaveTextContent('Correzione salvata');
    act(() => vi.advanceTimersByTime(2599));
    expect(screen.queryByRole('status')).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole('status')).toBeNull();
  });
});
