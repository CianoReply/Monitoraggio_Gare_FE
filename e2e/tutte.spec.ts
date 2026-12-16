import { expect, test } from '@playwright/test';

test.describe('Tutte (§8.1, D70)', () => {
  test('frase di riepilogo, 5 filtri e 10 card in 3 colonne a 1440px', async ({ page }) => {
    await page.goto('/tutte');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tutte le gare');
    await expect(page.locator('p').filter({ hasText: 'Ci sono' })).toHaveText('Ci sono 10 gare aperte, di cui 6 rilevanti e 4 in scadenza entro 7 giorni.');
    const chips = page.getByRole('group', { name: 'Filtri rapidi' }).getByRole('button');
    await expect(chips).toHaveText(['Tutte 10', 'Rilevanti 6', 'Pubblicate oggi 6', 'In scadenza 4', 'Da verificare 4']);
    const cards = page.locator('article');
    await expect(cards).toHaveCount(10);
    const cols = await cards.first().evaluate((el) => getComputedStyle(el.parentElement!).gridTemplateColumns.split(' ').length);
    expect(cols).toBe(3);
  });

  test('solo gare non scadute, dalla più pertinente', async ({ page }) => {
    await page.goto('/tutte');
    const titles = page.locator('article h2');
    await expect(titles).toHaveCount(10);
    await expect(titles.first()).toHaveText('Migrazione in cloud dei servizi applicativi e gestione dell’infrastruttura');
    await expect(page.locator('article').filter({ hasText: 'Licenze e servizi di manutenzione per sistemi ERP' })).toHaveCount(0);
    await expect(page.locator('article').filter({ hasText: 'Servizi di help desk' })).toHaveCount(0);
  });

  test('la card non mostra CPV né numero TED', async ({ page }) => {
    await page.goto('/tutte');
    const card = page.locator('article').first();
    await expect(card).toContainText('Provincia di Serravento');
    await expect(card).not.toContainText('588214');
    await expect(card).not.toContainText('72500000');
    await expect(card.getByRole('img', { name: 'Rilevanza 5 su 5' })).toBeVisible();
  });

  test('la frase e i chip filtrano', async ({ page }) => {
    await page.goto('/tutte');
    await page.getByRole('button', { name: '4 in scadenza entro 7 giorni' }).click();
    await expect(page.getByRole('button', { name: 'In scadenza 4' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('article')).toHaveCount(4);
    await page.getByRole('button', { name: 'Rilevanti 6' }).click();
    await expect(page.locator('article')).toHaveCount(6);
    await page.getByRole('button', { name: 'Pubblicate oggi 6' }).click();
    await expect(page.locator('article')).toHaveCount(6);
    await expect(page.locator('article').filter({ hasText: 'Migrazione in cloud' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Tutte 10' }).click();
    await expect(page.locator('article')).toHaveCount(10);
  });

  test('"Tieni d’occhio" diventa "In osservazione", mostra il Toast e aggiorna il conteggio del tab', async ({ page }) => {
    await page.goto('/tutte');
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

  test('"Apri dettaglio" apre /tutte/gara/:id lasciando la lista sotto', async ({ page }) => {
    await page.goto('/tutte');
    await page.locator('article').filter({ hasText: 'Regione Valdora' }).first().getByRole('button', { name: 'Apri dettaglio' }).click();
    await expect(page).toHaveURL(/\/tutte\/gara\/t01$/);
    await expect(page.locator('article')).toHaveCount(10);
  });

  test('i vecchi indirizzi /oggi portano a /tutte', async ({ page }) => {
    await page.goto('/oggi');
    await expect(page).toHaveURL(/\/tutte$/);
    await page.goto('/oggi/gara/t03');
    await expect(page).toHaveURL(/\/tutte\/gara\/t03$/);
    await expect(page.getByRole('dialog', { name: /Servizi di cybersecurity e SOC/ })).toBeVisible();
  });
});

test.describe('Tutte: stati (§9)', () => {
  test('caricamento: skeleton con aria-busy e conteggi "–"', async ({ page }) => {
    await page.goto('/tutte?demo=caricamento');
    await expect(page.locator('[aria-busy="true"]')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Tutte –' })).toBeVisible();
  });

  test('vuoto', async ({ page }) => {
    await page.goto('/tutte?demo=vuoto');
    await expect(page.getByText('Nessuna gara aperta.')).toBeVisible();
    await expect(page.getByText(/Il prossimo monitoraggio è previsto alle 06:00\./)).toBeVisible();
    await page.getByRole('button', { name: 'Vai a In osservazione' }).click();
    await expect(page).toHaveURL(/\/osservazione/);
  });

  test('errore e "Riprova" che ricarica i dati', async ({ page }) => {
    await page.goto('/tutte?demo=errore');
    const alert = page.getByRole('alert');
    await expect(alert).toContainText('Non è stato possibile caricare le gare.');
    await alert.getByRole('button', { name: 'Riprova' }).click();
    await expect(page).toHaveURL(/\/tutte$/);
    await expect(page.locator('article')).toHaveCount(10);
    await expect(page.getByText('Ultimo aggiornamento: oggi alle 06:12')).toBeVisible();
  });
});
