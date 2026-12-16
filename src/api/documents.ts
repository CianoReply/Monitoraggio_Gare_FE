// File degli allegati scaricati: `file_url` arriva dal backend come percorso ("/api/tenders/…/file")
// e va risolto sull'origine di VITE_API_BASE_URL, non su quella del frontend.
import { API_BASE_URL } from './client';

export type DocumentFile = { ok: true; blob: Blob; name: string } | { ok: false; message: string };

export function documentFileUrl(fileUrl: string, apiBase: string = API_BASE_URL): string {
  const base = /^https?:\/\//i.test(apiBase) ? apiBase : globalThis.location?.href ?? 'http://localhost/';
  return new URL(fileUrl, base).toString();
}

export function fileNameFromDisposition(header: string | null): string | null {
  if (!header) return null;
  const star = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(header);
  if (star) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ''));
    } catch {
      return null;
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/.exec(header);
  return plain ? plain[1].trim() : null;
}

const NOT_DOWNLOADED = 'Il documento non è ancora stato scaricato: usa "Scarica allegati".';
const FAILED = 'Non è stato possibile aprire il documento. Riprova tra poco.';

/** Scarica il file di un allegato; con 409 restituisce il messaggio del backend. */
export async function fetchDocumentFile(fileUrl: string, fallbackName: string): Promise<DocumentFile> {
  let res: Response;
  try {
    res = await fetch(documentFileUrl(fileUrl));
  } catch {
    return { ok: false, message: FAILED };
  }
  if (res.status === 409) {
    const body = (await res.json().catch(() => null)) as { message?: unknown } | null;
    return { ok: false, message: typeof body?.message === 'string' && body.message ? body.message : NOT_DOWNLOADED };
  }
  if (!res.ok) return { ok: false, message: FAILED };
  const name = fileNameFromDisposition(res.headers.get('Content-Disposition')) ?? fallbackName;
  return { ok: true, blob: await res.blob(), name };
}

/** Salva il file con il suo nome originale. */
export function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
