// Client HTTP unico. Per collegare il backend reale basta impostare
// VITE_API_BASE_URL e VITE_USE_MOCKS=false: nessun componente va toccato.
import { CURRENT_USER } from '../app/useCurrentUser';

export const API_BASE_URL: string = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');
export const USE_MOCKS: boolean = import.meta.env.VITE_USE_MOCKS !== 'false';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type Method = 'GET' | 'PUT' | 'POST' | 'PATCH';

export async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      // Autore di decisioni e revisioni per il backend (non è un'identità verificata).
      'X-User-Name': CURRENT_USER.name,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    throw new ApiError(res.status, `${method} ${path} → ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
