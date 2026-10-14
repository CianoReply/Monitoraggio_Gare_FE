import { useToday } from '../../app/useToday';
import { formatLongDate } from '../../domain/format';

/** Data estesa · "Resoconto di oggi" · sottotitolo. */
export function DailyDigestHeader() {
  const today = useToday();
  return (
    <header className="page-head">
      <div>
        <p className="eyebrow data">{formatLongDate(today)}</p>
        <h1 className="title">Resoconto di oggi</h1>
        <p className="sub">Nuove gare TED pubblicate oggi con ambito IT</p>
      </div>
    </header>
  );
}
