// Verifica finale (§10, §11, §12, §15): axe, responsive, reduced-motion, stati ?demo=.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const SCREENS: [string, string][] = [
  ['Tutte', '/tutte'],
  ['In osservazione', '/osservazione'],
  ['Calendario', '/osservazione/calendario'],
  ['Lista settimanale', '/osservazione/calendario?vista=settimane'],
  ['Storico', '/storico'],
  ['Dettaglio con report', '/tutte/gara/t01'],
  ['Dettaglio senza report', '/storico/gara/t11'],
  ['Ricerca', '/cerca?q=servizi'],
  ['Ricerca senza risultati', '/cerca?q=cybersecurity%20Lombardia'],
];

const SECTIONS = ['/tutte', '/osservazione', '/storico'];
const DEMOS = ['caricamento', 'vuoto', 'errore'];

async function settle(page: Page) {
  await page.waitForLoadState('load');
  await page.waitForTimeout(1200);
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

test.describe('axe', () => {
  for (const [name, url] of SCREENS) {
    test(`nessuna violazione: ${name}`, async ({ page }) => {
      await page.goto(url);
      await settle(page);
      expect(await axe(page)).toEqual([]);
    });
  }

  for (const section of SECTIONS) {
    for (const demo of DEMOS) {
      test(`nessuna violazione: ${section}?demo=${demo}`, async ({ page }) => {
        await page.goto(`${section}?demo=${demo}`);
        await settle(page);
        expect(await axe(page)).toEqual([]);
      });
    }
  }

  test('nessuna violazione: timeline aperta, menu decisione aperto, correzione in corso', async ({ page }) => {
    await page.goto('/storico');
    await settle(page);
    await page.getByRole('button', { name: 'Timeline' }).first().click();
    expect(await axe(page)).toEqual([]);
    await page.goto('/tutte/gara/t01');
    await settle(page);
    await page.getByRole('button', { name: 'Contrassegna decisione' }).click();
    expect(await axe(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Correggi' }).first().click();
    expect(await axe(page)).toEqual([]);
  });
});

test.describe('responsive: nessuno scroll orizzontale', () => {
  for (const width of [1440, 768, 390]) {
    test(`${width}px`, async ({ page }) => {
      test.setTimeout(120_000); // 18 pagine in sequenza
      await page.setViewportSize({ width, height: 900 });
      const urls = [...SCREENS.map(([, u]) => u), ...SECTIONS.flatMap((s) => DEMOS.map((d) => `${s}?demo=${d}`))];
      const overflow: string[] = [];
      for (const url of urls) {
        await page.goto(url);
        await settle(page);
        const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        if (wide) overflow.push(url);
      }
      expect(overflow).toEqual([]);
    });
  }

  test('griglia: 3 colonne a 1440, 2 a 768, 1 a 390; lane affiancate solo su desktop', async ({ page }) => {
    const cols = async () => page.locator('article').first().evaluate((el) => getComputedStyle(el.parentElement!).gridTemplateColumns.split(' ').length);
    for (const [w, n] of [[1440, 3], [768, 2], [390, 1]] as const) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto('/tutte');
      await settle(page);
      expect(await cols()).toBe(n);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/osservazione');
    await settle(page);
    const tops = await page.getByRole('region').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
  });

  test('sotto 760px: conteggi dei tab nascosti, titolo 26px, celle calendario 76px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto('/osservazione/calendario');
    await settle(page);
    await expect(page.getByRole('navigation').locator('.data').first()).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-size', '26px');
    const h = await page.locator('main .data').filter({ hasText: /^14$|^1$/ }).first().evaluate((el) => getComputedStyle(el.parentElement!).minHeight);
    expect(h).toBe('76px');
  });
});

test.describe('reduced-motion (§10)', () => {
  test.use({ reducedMotion: 'reduce' });

  test('animazioni e transizioni a ~1ms; l’hover non sposta le card', async ({ page }) => {
    await page.goto('/tutte');
    await settle(page);
    const card = page.locator('article').first();
    const timing = await card.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { anim: cs.animationDuration, trans: cs.transitionDuration.split(',')[0].trim() };
    });
    expect(timing).toEqual({ anim: '0.001s', trans: '0.001s' });
    await card.hover();
    await page.waitForTimeout(50);
    expect(await card.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
    const indicator = await page.getByRole('navigation').locator('span[aria-hidden="true"]').first().evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(indicator).toBe('0.001s');
  });
});

test.describe('durate delle micro-animazioni (§10)', () => {
  test('valori nominali', async ({ page }) => {
    await page.goto('/tutte');
    await settle(page);
    const card = page.locator('article').first();
    expect(await card.evaluate((el) => getComputedStyle(el).animationDuration)).toBe('0.32s');
    expect(await card.evaluate((el) => getComputedStyle(el).animationFillMode)).toBe('backwards');
    expect(await page.locator('article').nth(2).evaluate((el) => getComputedStyle(el).animationDelay)).toBe('0.09s');
    const ind = page.getByRole('navigation').locator('span[aria-hidden="true"]').first();
    expect(await ind.evaluate((el) => getComputedStyle(el).transition)).toContain('0.23s cubic-bezier(0.2, 0.7, 0.2, 1)');
    expect(await page.locator('main section').first().evaluate((el) => getComputedStyle(el).animationDuration)).toBe('0.26s');
    await card.hover();
    await page.waitForTimeout(400);
    expect(await card.evaluate((el) => getComputedStyle(el).transform)).toBe('matrix(1, 0, 0, 1, 0, -2)');
  });
});
