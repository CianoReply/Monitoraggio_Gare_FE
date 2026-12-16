import { describe, expect, it } from 'vitest';
import { makeTender, TODAY } from '../test/factories';
import { eventAriaLabel, monthCells, weekGroups } from './calendar';
import { compareDeadlines, daysLeft } from './dates';
import { formatDeadline, formatDeadlineDateTime } from './format';
import { sectionLabel } from './search';
import { filterToday, todayFilterCounts } from './today';
import { deadlineUrgency } from './urgency';
import { isActiveWatch } from './watchlist';

const open = makeTender({ id: 'n', submission_deadline: null, relevance_score: 4 });
const soon = makeTender({ id: 's', submission_deadline: '2026-10-15T12:00', relevance_score: 4 });

describe('gare senza scadenza (submission_deadline null)', () => {
  it('non scadono mai e vanno in fondo all’ordine per scadenza', () => {
    expect(daysLeft(null, TODAY)).toBe(Number.POSITIVE_INFINITY);
    expect(['2026-10-20T12:00', null, '2026-10-15T12:00'].sort(compareDeadlines)).toEqual(['2026-10-15T12:00', '2026-10-20T12:00', null]);
  });

  it('badge e testi dicono "non indicata"', () => {
    expect(deadlineUrgency(null, TODAY)).toEqual({ label: 'Scadenza non indicata', tone: 'gray', shape: 'none' });
    expect(formatDeadline(null)).toBe('Non indicata');
    expect(formatDeadlineDateTime(null)).toBe('Non indicata');
    expect(eventAriaLabel(open)).toMatch(/scadenza Non indicata$/);
  });

  it('nei filtri di Tutte non è "in scadenza" e resta aperta', () => {
    expect(filterToday([open, soon], 'deadline', TODAY).map((t) => t.id)).toEqual(['s']);
    expect(todayFilterCounts([open, soon], TODAY).all).toBe(2);
    expect(sectionLabel(open, TODAY)).toBe('Aperta');
  });

  it('resta seguibile ma non compare nel calendario', () => {
    expect(isActiveWatch({ ...open, watch_status: 'watching' }, TODAY)).toBe(true);
    expect(weekGroups([open, soon], TODAY).flatMap((g) => g.items.map((i) => i.tender.id))).toEqual(['s']);
    const events = monthCells({ year: 2026, month0: 9 }, [open, soon], TODAY).flatMap((c) => c.events.map((t) => t.id));
    expect(events).toEqual(['s']);
  });
});
