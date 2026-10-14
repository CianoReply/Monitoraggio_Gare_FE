import { expect, test } from '@playwright/test';

test.describe('Oggi (§8.1)', () => {
  test('frase di riepilogo, 5 filtri e 6 card in 3 colonne a 1440px', async ({ page }) => {
    await page.goto('/oggi');
    await expect(page.locator('p').filter({ hasText: 'Oggi sono uscite' })).toHaveText('Oggi sono uscite 6 nuove gare, di cui 3 rilevanti e 2 in scadenza entro 7 giorni.');
    const chips = page.getByRole('group', { name: 'Filtri rapidi' }).getByRole('button');
    await expect(chips).toHaveText(['Tutte 6', 'Rilevanti 3', 'Nuove oggi 6', 'In scadenza 2', 'Da verificare 2']);
    const cards = page.locator('article');
    await expect(cards).toHaveCount(6);
    const cols = await cards.first().evaluate((el) => getComputedStyle(el.parentElement!).gridTemplateColumns.split(' ').length);
    expect(cols).toBe(3);
  });

  test('la card non mostra CPV né numero TED', async ({ page }) => {
    await page.goto('/oggi');
    const card = page.locator('article').first();
    await expect(card).toContainText('Regione Valdora');
    await expect(card).not.toContainText('612408');
    await expect(card).not.toContainText('72200000');
    await expect(card.getByRole('img', { name: 'Rilevanza 5 su 5' })).toBeVisible();
  });

  test('la frase e i chip filtrano; filtro vuoto con "Mostra tutte"', async ({ page }) => {
    await page.goto('/oggi');
    await page.getByRole('button', { name: '2 in scadenza entro 7 giorni' }).click();
    await expect(page.getByRole('button', { name: 'In scadenza 2' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('article')).toHaveCount(2);
    await page.getByRole('button', { name: 'Rilevanti 3' }).click();
    await expect(page.locator('article')).toHaveCount(3);
    // tutte le gare di oggi vengono seguite → "Nuove oggi" resta vuoto
    await page.getByRole('button', { name: 'Tutte 6' }).click();
    const watchButtons = page.getByRole('button', { name: 'Tieni d’occhio' });
    for (let left = 6; left > 0; left--) {
      await watchButtons.first().click();
      await expect(watchButtons).toHaveCount(left - 1);
    }
    await page.getByRole('button', { name: /^Nuove oggi/ }).click();
    await expect(page.getByText('Nessuna gara corrisponde a questo filtro')).toBeVisible();
    await expect(page.getByText('Tra le gare di oggi nessuna rientra in “Nuove oggi”.')).toBeVisible();
    await page.getByRole('button', { name: 'Mostra tutte' }).click();
    await expect(page.locator('article')).toHaveCount(6);
  });

  test('"Tieni d’occhio" diventa "In osservazione", mostra il Toast e aggiorna il conteggio del tab', async ({ page }) => {
    await page.goto('/oggi');
    await expect(page.getByRole('link', { name: 'In osservazione 4' })).toBeVisible();
    const card = page.locator('article').filter({ hasText: 'Servizi di cybersecurity e SOC' });
    await card.getByRole('button', { name: 'Tieni d’occhio' }).click();
    await expect(card.getByRole('button', { name: 'In osservazione' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('status').filter({ hasText: 'Aggiunta a “In osservazione”' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'In osservazione 5' })).toBeVisible();
    await card.getByRole('button', { name: 'In osservazione' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Rimossa da “In osservazione”' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'In osservazione 4' })).toBeVisible();
  });

  test('"Apri dettaglio" apre /oggi/gara/:id lasciando la lista sotto', async ({ page }) => {
    await page.goto('/oggi');
    await page.locator('article').first().getByRole('button', { name: 'Apri dettaglio' }).click();
    await expect(page).toHaveURL(/\/oggi\/gara\/t01$/);
    await expect(page.locator('article')).toHaveCount(6);
  });
});

test.describe('Oggi: stati (§9)', () => {
  test('caricamento: skeleton con aria-busy e conteggi "–"', async ({ page }) => {
    await page.goto('/oggi?demo=caricamento');
    await expect(page.locator('[aria-busy="true"]')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Oggi –' })).toBeVisible();
  });

  test('vuoto', async ({ page }) => {
    await page.goto('/oggi?demo=vuoto');
    await expect(page.getByText('Nessuna nuova gara pubblicata oggi.')).toBeVisible();
    await expect(page.getByText(/Il prossimo monitoraggio è previsto alle 06:00\./)).toBeVisible();
    await page.getByRole('button', { name: 'Vai a In osservazione' }).click();
    await expect(page).toHaveURL(/\/osservazione/);
  });

  test('errore e "Riprova" che ricarica i dati', async ({ page }) => {
    await page.goto('/oggi?demo=errore');
    const alert = page.getByRole('alert');
    await expect(alert).toContainText('Monitoraggio fallito alle 06:00.');
    await alert.getByRole('button', { name: 'Riprova' }).click();
    await expect(page).toHaveURL(/\/oggi$/);
    await expect(page.locator('article')).toHaveCount(6);
    await expect(page.getByText('Ultimo aggiornamento: oggi alle 06:12')).toBeVisible();
  });
});
