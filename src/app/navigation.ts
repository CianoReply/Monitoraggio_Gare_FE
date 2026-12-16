// Sezioni principali e percorsi — HANDOFF.md §5.

export type SectionId = 'tutte' | 'watch' | 'storico' | 'assistente';

export interface Section {
  id: SectionId;
  path: string;
  label: string;
  counted: boolean;
}

export const SECTIONS: Section[] = [
  { id: 'tutte', path: '/tutte', label: 'Tutte', counted: true },
  { id: 'watch', path: '/osservazione', label: 'In osservazione', counted: true },
  { id: 'storico', path: '/storico', label: 'Storico decisioni', counted: true },
  { id: 'assistente', path: '/assistente', label: 'Assistente', counted: false },
];

/** Stato di navigazione: la sezione da cui è partita la ricerca. */
export interface NavState {
  from?: string;
}

/** Percorso della lista sotto il pannello: toglie l'eventuale "/gara/:id". */
export function listPath(pathname: string): string {
  return pathname.replace(/\/gara\/[^/]+\/?$/, '') || '/';
}

/** Id della gara aperta nel pannello, se c'è. */
export function detailIdOf(pathname: string): string | null {
  const m = pathname.match(/\/gara\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : null;
}

export function sectionOfPath(pathname: string): SectionId | 'cerca' | null {
  const base = listPath(pathname);
  if (base.startsWith('/cerca')) return 'cerca';
  if (base.startsWith('/tutte')) return 'tutte';
  if (base.startsWith('/osservazione')) return 'watch';
  if (base.startsWith('/storico')) return 'storico';
  if (base.startsWith('/assistente')) return 'assistente';
  return null;
}

/** Tab attivo: la sezione corrente, oppure, durante la ricerca, quella da cui si è partiti. */
export function activeSection(pathname: string, state: NavState | null | undefined): SectionId {
  const s = sectionOfPath(pathname);
  if (s && s !== 'cerca') return s;
  return (state?.from && sectionOfPath(state.from) !== 'cerca' && (sectionOfPath(state.from) as SectionId)) || 'tutte';
}

/** URL del dettaglio sopra la lista corrente: "/tutte/gara/t01", conservando la query string. */
export function detailUrl(pathname: string, search: string, id: string): string {
  const base = listPath(pathname);
  return `${base === '/' ? '' : base}/gara/${encodeURIComponent(id)}${search}`;
}

/** URL della lista sotto il pannello (chiusura del dettaglio). */
export function closeDetailUrl(pathname: string, search: string): string {
  return `${listPath(pathname)}${search}`;
}

export function searchUrl(q: string): string {
  return `/cerca?q=${encodeURIComponent(q)}`;
}
