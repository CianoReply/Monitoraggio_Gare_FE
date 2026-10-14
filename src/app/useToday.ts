import { todayIso } from '../domain/dates';

/** Data di oggi (ISO) usata da tutte le regole di dominio: nell'app reale è la data corrente. */
export function useToday(): string {
  return todayIso();
}
