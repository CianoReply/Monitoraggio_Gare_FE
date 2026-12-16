import { afterEach, describe, expect, it, vi } from 'vitest';
import { documentFileUrl, fetchDocumentFile, fileNameFromDisposition } from './documents';

afterEach(() => vi.unstubAllGlobals());

describe('file degli allegati', () => {
  it('risolve file_url sull’origine del backend', () => {
    expect(documentFileUrl('/api/tenders/54/documents/3/file', 'http://localhost:8000/api')).toBe(
      'http://localhost:8000/api/tenders/54/documents/3/file',
    );
    expect(documentFileUrl('/api/tenders/54/documents/3/file', '/api')).toMatch(/^https?:\/\/[^/]+\/api\/tenders\/54\/documents\/3\/file$/);
  });

  it('legge il nome originale da Content-Disposition', () => {
    expect(fileNameFromDisposition("attachment; filename*=UTF-8''Disciplinare%20di%20gara.pdf")).toBe('Disciplinare di gara.pdf');
    expect(fileNameFromDisposition('attachment; filename="Capitolato.pdf"')).toBe('Capitolato.pdf');
    expect(fileNameFromDisposition(null)).toBeNull();
  });

  it('con 409 restituisce il messaggio del backend', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ error: 'document_not_downloaded', message: 'Allegato non ancora scaricato.' }), { status: 409 })),
    );
    expect(await fetchDocumentFile('/api/tenders/1/documents/1/file', 'a.pdf')).toEqual({ ok: false, message: 'Allegato non ancora scaricato.' });
  });

  it('senza Content-Disposition usa il nome del documento', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('pdf', { status: 200 })));
    const file = await fetchDocumentFile('/api/tenders/1/documents/1/file', 'Bando.pdf');
    expect(file.ok && file.name).toBe('Bando.pdf');
  });

  it('con errori di rete dà un messaggio leggibile', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))));
    const file = await fetchDocumentFile('/api/tenders/1/documents/1/file', 'Bando.pdf');
    expect(file.ok).toBe(false);
  });
});
