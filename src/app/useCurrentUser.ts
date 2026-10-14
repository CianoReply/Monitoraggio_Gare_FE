// Utente corrente. Senza autenticazione (fuori scope, §13) è fisso:
// il nome serve come revisore dei campi e autore delle decisioni.
export interface CurrentUser {
  name: string;
}

export const CURRENT_USER: CurrentUser = { name: 'F. Ciano' };

export function useCurrentUser(): CurrentUser {
  return CURRENT_USER;
}
