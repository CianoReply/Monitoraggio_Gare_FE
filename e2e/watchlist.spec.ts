import { expect, test, type Page } from '@playwright/test';

const lane = (page: Page, name: string) => page.getByRole('region', { name });
const laneTitles = (page: Page, name: string) => lane(page, name).getByRole('heading', { level: 3 });

test.describe('In osservazione: pipeline (§8.2)', () => {
  test('3 lane con le gare giuste, ordinate per scadenza', async ({ page }) => {
    await page.goto('/osservazione');
    await expect(laneTitles(page, 'Scadenza imminente')).toHaveText([
      'Migrazione in cloud dei servizi applicativi e gestione dell’infrastruttura',
      'Piattaforma di interoperabilità e API gateway per i servizi al cittadino',
    ]);
    await expect(laneTitles(page, 'Da approfondire')).toHaveText(['Servizi di data management e business intelligence per il controllo di gestione']);
    await expect(laneTitles(page, 'In attesa di verifica')).toHaveText(['Fornitura e manutenzione di software gestionale per il protocollo informatico']);
    await expect(lane(page, 'Scadenza imminente').getByLabel('2 gare')).toBeVisible();
  });

  test('"Tieni d’occhio" da Oggi porta la gara nella lane corretta con la data di oggi', async ({ page }) => {
    await page.goto('/oggi');
    const today = (await page.locator('.eyebrow').textContent())!; // es. "Mercoledì 14 ottobre 2026"
    await page.locator('article').filter({ hasText: 'Servizi di cybersecurity e SOC' }).getByRole('button', { name: 'Tieni d’occhio' }).click();
    await expect(page.getByRole('link', { name: 'In osservazione 5' })).toBeVisible();
    await page.getByRole('link', { name: /In osservazione/ }).click();
    const card = lane(page, 'Da approfondire').locator('article').filter({ hasText: 'Servizi di cybersecurity e SOC' });
    await expect(card).toBeVisible();
    const [, d, monthLong, y] = today.match(/(\d+) (\w+) (\d{4})/)!;
    await expect(card).toContainText(`In osservazione dal ${d} ${monthLong.slice(0, 3)} ${y}`);
  });

  test('i contrassegni funzionano come toggle', async ({ page }) => {
    await page.goto('/osservazione');
    const card = page.locator('article').filter({ hasText: 'Fornitura e manutenzione di software gestionale' });
    const cand = card.getByRole('button', { name: 'Candidata' });
    await expect(cand).toHaveAttribute('aria-pressed', 'false');
    await cand.click();
    await expect(cand).toHaveAttribute('aria-pressed', 'true');
    await card.getByRole('button', { name: 'Da scartare' }).click();
    await expect(cand).toHaveAttribute('aria-pressed', 'false');
    await expect(card.getByRole('button', { name: 'Da scartare' })).toHaveAttribute('aria-pressed', 'true');
    await card.getByRole('button', { name: 'Da scartare' }).click();
    await expect(card.getByRole('group', { name: 'Contrassegna gara' }).locator('[aria-pressed="true"]')).toHaveCount(0);
    // dopo il riallineamento con il server lo stato resta quello scelto
    await page.waitForTimeout(900);
    await expect(card.getByRole('group', { name: 'Contrassegna gara' }).locator('[aria-pressed="true"]')).toHaveCount(0);
  });

  test('"Rimuovi dall’osservazione" toglie la card e aggiorna il conteggio', async ({ page }) => {
    await page.goto('/osservazione');
    await page.locator('article').filter({ hasText: 'Piattaforma di interoperabilità' }).getByRole('button', { name: 'Rimuovi dall’osservazione' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Rimossa da “In osservazione”' })).toBeVisible();
    await expect(laneTitles(page, 'Scadenza imminente')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'In osservazione 3' })).toBeVisible();
  });

  test('filtri in AND e messaggio di lane vuota con filtri', async ({ page }) => {
    await page.goto('/osservazione');
    await page.getByRole('button', { name: 'Punteggio 4–5 3' }).click();
    await page.getByRole('button', { name: 'Importo oltre € 1 M 2' }).click();
    await expect(page.locator('article')).toHaveCount(2);
    await expect(lane(page, 'In attesa di verifica')).toContainText('Nessuna gara con i filtri attivi.');
    await page.getByRole('button', { name: 'Report da verificare 2' }).click();
    await expect(page.locator('article')).toHaveCount(0);
  });
});

test.describe('Calendario scadenze (§8.3)', () => {
  test('vista mese: eventi colorati per urgenza; click apre il dettaglio', async ({ page }) => {
    await page.goto('/osservazione');
    await page.getByRole('button', { name: 'Calendario scadenze' }).click();
    await expect(page).toHaveURL(/\/osservazione\/calendario$/);
    const ev = page.getByRole('button', { name: /^Migrazione in cloud dei servizi applicativi e gestione dell’infrastruttura, Provincia di Serravento, scadenza/ });
    await expect(ev).toBeVisible();
    await expect(ev).toHaveCSS('background-color', 'rgb(251, 232, 229)');
    const amber = page.getByRole('button', { name: /^Piattaforma di interoperabilità/ });
    await expect(amber).toHaveCSS('background-color', 'rgb(251, 240, 218)');
    await ev.click();
    await expect(page).toHaveURL(/\/osservazione\/calendario\/gara\/t07/);
  });

  test('navigazione mese e lista settimanale', async ({ page }) => {
    await page.goto('/osservazione/calendario?mese=2026-10');
    await expect(page.getByRole('heading', { name: 'Ottobre 2026' })).toBeVisible();
    await page.getByRole('button', { name: 'Periodo successivo' }).click();
    await expect(page.getByRole('heading', { name: 'Novembre 2026' })).toBeVisible();
    await expect(page).toHaveURL(/mese=2026-11/);
    await page.getByRole('button', { name: 'Periodo precedente' }).click();
    await page.getByRole('button', { name: 'Periodo precedente' }).click();
    await expect(page.getByRole('heading', { name: 'Settembre 2026' })).toBeVisible();
    await page.getByRole('button', { name: 'Lista settimanale' }).click();
    await expect(page.getByRole('heading', { name: 'Prossime scadenze' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 3, name: /^Questa settimana · / })).toBeVisible();
    const rows = page.getByRole('region', { name: 'Calendario scadenze' }).getByRole('button', { name: /ore \d\d:\d\d$/ });
    await expect(rows).toHaveCount(4);
    await rows.first().click();
    await expect(page).toHaveURL(/\/gara\/t07/);
  });
});

test.describe('In osservazione: stati (§9)', () => {
  test('caricamento, vuoto, errore + Riprova', async ({ page }) => {
    await page.goto('/osservazione?demo=caricamento');
    await expect(page.getByLabel('Caricamento gare in osservazione')).toHaveAttribute('aria-busy', 'true');
    await page.goto('/osservazione?demo=vuoto');
    await expect(page.getByText('Nessuna gara in osservazione')).toBeVisible();
    await page.getByRole('button', { name: 'Vai al resoconto di oggi' }).click();
    await expect(page).toHaveURL(/\/oggi$/);
    await page.goto('/osservazione?demo=errore');
    await expect(page.getByRole('alert')).toContainText('Impossibile caricare le gare in osservazione.');
    await page.getByRole('button', { name: 'Riprova' }).click();
    await expect(page.locator('article')).toHaveCount(4);
  });
});
