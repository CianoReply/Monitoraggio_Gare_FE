import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function settle(page: Page) {
  await page.waitForLoadState('load');
  await page.waitForTimeout(1200);
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

async function askExample(page: Page) {
  await page.getByRole('button', { name: 'Quali gare scadono nei prossimi 7 giorni?' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Risposta pronta.' })).toBeAttached({ timeout: 15_000 });
}

test.describe('tab Assistente', () => {
  test('il tab porta alla pagina e diventa attivo, senza conteggio', async ({ page }) => {
    await page.goto('/oggi');
    const nav = page.getByRole('navigation', { name: 'Sezioni principali' });
    await nav.getByRole('link', { name: 'Assistente', exact: true }).click();
    await expect(page).toHaveURL(/\/assistente$/);
    await expect(nav.getByRole('link', { name: 'Assistente', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { level: 1, name: 'Assistente' })).toBeVisible();
  });

  test('domanda d’esempio: passi in tempo reale e risposta con tabella', async ({ page }) => {
    await page.goto('/assistente');
    await page.getByRole('button', { name: 'Quali gare scadono nei prossimi 7 giorni?' }).click();
    const panel = page.getByRole('complementary', { name: 'Ragionamento dell’agente' });
    await expect(panel.getByText('Domanda ricevuta')).toBeVisible();
    await expect(panel.getByText(/Il modello legge|Consulto i dati|Scrivo la risposta/).first()).toBeVisible();
    await expect(panel.getByText('Controllo delle fonti: superato')).toBeVisible({ timeout: 15_000 });
    const answer = page.getByRole('article', { name: /Risposta a:/ });
    await expect(answer.getByRole('table')).toBeVisible();
    await expect(answer.getByText(/^Gare trovate · /)).toBeVisible();
    await expect(answer.getByText(/^\d+ gare$/)).toBeVisible();
    await expect(panel.getByText('Tabella preparata dai risultati')).toBeVisible();
    await expect(answer.getByText('Contenuto generato con IA, da verificare sulle fonti')).toBeVisible();
    await expect(panel.getByText(/Traccia/)).toBeVisible();
  });

  test('la bozza compare mentre il modello scrive e lascia il posto alla risposta controllata', async ({ page }) => {
    await page.goto('/assistente');
    await expect(page.getByText('simulatore:demo', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Quali gare scadono nei prossimi 7 giorni?' }).click();
    await expect(page.getByText(/Bozza in scrittura/)).toBeVisible({ timeout: 15_000 });
    const answer = page.getByRole('article', { name: /Risposta a:/ });
    await expect(answer.getByText('Contenuto generato con IA, da verificare sulle fonti')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Bozza in scrittura/)).toHaveCount(0);
    const panel = page.getByRole('complementary', { name: 'Ragionamento dell’agente' });
    await expect(panel.getByText(/letti 3\.380 token/)).toBeVisible();
  });

  test('la conversazione resta passando da un tab all’altro e i numeri di gara aprono il dettaglio', async ({ page }) => {
    await page.goto('/assistente');
    await askExample(page);
    const nav = page.getByRole('navigation', { name: 'Sezioni principali' });
    await nav.getByRole('link', { name: /^Oggi/ }).click();
    await expect(page).toHaveURL(/\/oggi$/);
    await nav.getByRole('link', { name: 'Assistente', exact: true }).click();
    const answer = page.getByRole('article', { name: /Risposta a: Quali gare scadono/ });
    await expect(answer.getByRole('table')).toBeVisible();
    await answer.getByRole('table').getByRole('button', { name: '588214-2026' }).click();
    await expect(page).toHaveURL(/\/assistente\/gara\/t07$/);
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('"Nuova conversazione" resta visibile scorrendo la chat', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto('/assistente');
    await askExample(page);
    const button = page.getByRole('button', { name: 'Nuova conversazione' });
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    await expect(button).toBeInViewport();
    const header = await page.locator('header').first().boundingBox();
    const box = await button.boundingBox();
    expect(box!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
    await button.click();
    await expect(page.getByText('Cosa vuoi sapere?')).toBeVisible();
  });

  test('errore del servizio con ?demo=errore', async ({ page }) => {
    await page.goto('/assistente?demo=errore');
    await page.getByRole('textbox', { name: 'Domanda per l’assistente' }).fill('Ciao');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('alert')).toContainText('errore interno');
  });

  test('nessuna violazione axe: vuota e dopo una risposta', async ({ page }) => {
    await page.goto('/assistente');
    await settle(page);
    expect(await axe(page)).toEqual([]);
    await askExample(page);
    await page.waitForTimeout(800);
    expect(await axe(page)).toEqual([]);
  });

  for (const width of [1440, 768, 390]) {
    test(`nessuno scroll orizzontale a ${width}px, anche con la tabella`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/assistente');
      await askExample(page);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(wide).toBe(false);
    });
  }

  test('a 390px la tabella scorre dentro il suo riquadro e si raggiunge con Tab', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/assistente');
    await askExample(page);
    const region = page.getByRole('region', { name: /tabella con \d+ gare/ });
    const sizes = await region.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
    expect(sizes.scroll).toBeGreaterThan(sizes.client);
    await region.focus();
    await expect(region).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  });

  test('sotto 960px il pannello si apre con il bottone', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    await page.goto('/assistente');
    const panel = page.getByRole('complementary', { name: 'Ragionamento dell’agente' });
    await expect(panel).toBeHidden();
    await settle(page);
    await page.getByRole('button', { name: 'Mostra il ragionamento' }).click();
    await expect(panel).toBeVisible();
    await page.waitForTimeout(400);
    expect(await axe(page)).toEqual([]);
  });

  test('su desktop il pannello è sempre visibile e il bottone nascosto', async ({ page }) => {
    await page.goto('/assistente');
    await expect(page.getByRole('complementary', { name: 'Ragionamento dell’agente' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Mostra il ragionamento' })).toBeHidden();
  });

  test('i quattro tab stanno su una riga a 1440px', async ({ page }) => {
    await page.goto('/assistente');
    const nav = page.getByRole('navigation', { name: 'Sezioni principali' });
    await expect(nav.getByRole('link')).toHaveCount(4);
    const tops = await nav
      .getByRole('link')
      .evaluateAll((links) => links.map((l) => Math.round(l.getBoundingClientRect().top)));
    expect(tops).toHaveLength(4);
    expect(new Set(tops).size).toBe(1);
    const header = await page.locator('header').first().evaluate((el) => el.getBoundingClientRect().height);
    expect(header).toBeLessThan(100);
  });
});
