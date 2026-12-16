import { useToday } from '../../app/useToday';
import { formatLongDate } from '../../domain/format';

/** Data estesa · "Tutte le gare" · sottotitolo. */
export function AllTendersHeader() {
  const today = useToday();
  return (
    <header className="page-head">
      <div>
        <p className="eyebrow data">{formatLongDate(today)}</p>
        <h1 className="title">Tutte le gare</h1>
        <p className="sub">Gare TED con ambito IT ancora aperte, dalla più pertinente</p>
      </div>
    </header>
  );
}
