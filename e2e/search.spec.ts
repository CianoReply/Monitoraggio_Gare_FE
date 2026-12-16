import { expect, test } from '@playwright/test';

test.describe('Ricerca globale (§8.6)', () => {
  test('"cybersecurity Lombardia" mostra il messaggio di nessun risultato', async ({ page }) => {
    await page.goto('/tutte');
    await page.getByRole('searchbox', { name: 'Cerca gare' }).fill('cybersecurity Lombardia');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Risultati per “cybersecurity Lombardia”');
    await expect(page.getByText('Nessuna gara trovata per ‘cybersecurity Lombardia’. Prova a rimuovere un filtro.')).toBeVisible();
    await expect(page.getByText('Puoi cercare per parole del titolo, nome dell’ente, codice CPV (es. 72200000) o numero di pubblicazione TED.')).toBeVisible();
    await expect(page.getByText('0 gare trovate')).toBeVisible();
    await page.getByRole('button', { name: 'Torna alla sezione' }).click();
    await expect(page).toHaveURL(/\/tutte$/);
    await expect(page.getByRole('searchbox', { name: 'Cerca gare' })).toHaveValue('');
  });

  for (const [q, title] of [
    ['SOC', 'Servizi di cybersecurity e SOC'],
    ['72200000', 'Servizi di sviluppo e manutenzione applicativa per il sistema informativo regionale'],
    ['612408', 'Servizi di sviluppo e manutenzione applicativa per il sistema informativo regionale'],
  ]) {
    test(`"${q}" trova la gara attesa`, async ({ page }) => {
      await page.goto('/storico');
      await page.getByRole('searchbox', { name: 'Cerca gare' }).fill(q);
      await expect(page.getByText('1 gara trovata')).toBeVisible();
      await expect(page.locator('article h2')).toHaveText([title]);
      await expect(page.locator('article')).toContainText('Aperta');
      // i tab restano visibili; resta attivo quello di partenza
      await expect(page.getByRole('link', { name: /Storico decisioni/ })).toHaveAttribute('aria-current', 'page');
    });
  }

  test('indicazione della sezione e senza distinzione di accenti', async ({ page }) => {
    await page.goto('/cerca?q=regione%20valdora');
    // t01, t04 (Agenzia Acquisti Regione Valdora), t12
    await expect(page.getByText('3 gare trovate')).toBeVisible();
    await expect(page.locator('article').filter({ hasText: 'portale regionale' })).toContainText('Storico · Monitorata');
    await page.goto('/cerca?q=INTEROPERABILITA');
    await expect(page.locator('article')).toContainText('In osservazione');
    await page.goto('/cerca?q=Ripafonda');
    await expect(page.locator('article')).toContainText('Storico · Scartata');
  });

  test('dettaglio dai risultati e "Chiudi ricerca"', async ({ page }) => {
    await page.goto('/osservazione');
    await page.getByRole('searchbox', { name: 'Cerca gare' }).fill('SOC');
    await page.locator('article').getByRole('button', { name: 'Apri dettaglio' }).click();
    await expect(page).toHaveURL(/\/cerca\/gara\/t03\?q=SOC$/);
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/cerca\?q=SOC$/);
    await page.getByRole('button', { name: 'Chiudi ricerca' }).click();
    await expect(page).toHaveURL(/\/osservazione$/);
  });

  test('"Tieni d’occhio" dai risultati', async ({ page }) => {
    await page.goto('/cerca?q=SOC');
    await page.getByRole('button', { name: 'Tieni d’occhio' }).click();
    await expect(page.getByRole('button', { name: 'In osservazione' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('article')).toContainText('In osservazione');
    await expect(page.getByRole('link', { name: 'In osservazione 5' })).toBeVisible();
  });
});
