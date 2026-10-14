// Screenshot di controllo con Playwright.
// Uso: node scripts/screenshot.mjs <url> <larghezza> <file.png> [--reduced-motion] [--click=<selettore CSS>]
import { chromium } from '@playwright/test';

const [url = 'http://localhost:5173/oggi', width = '1440', out = 'screenshot.png'] = process.argv.slice(2);
const reducedMotion = process.argv.includes('--reduced-motion') ? 'reduce' : 'no-preference';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(width), height: 900 }, reducedMotion });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(url, { waitUntil: 'load' });
await page.waitForTimeout(Number(process.env.WAIT ?? 1600));
const click = process.argv.find((a) => a.startsWith('--click='));
if (click) {
  await page.locator(click.slice(8)).first().click();
  await page.waitForTimeout(500);
}
await page.screenshot({ path: out, fullPage: true });
const scrollX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
console.log(JSON.stringify({ url: page.url(), out, horizontalScroll: scrollX, errors }));
await browser.close();
