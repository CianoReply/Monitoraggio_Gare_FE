// Esegue un'espressione JavaScript nella pagina e ne stampa il risultato (controlli manuali).
// Uso: node scripts/probe.mjs <url> "<espressione>"
import { chromium } from '@playwright/test';

const [url, expr] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url, { waitUntil: 'load' });
await page.waitForTimeout(Number(process.env.WAIT ?? 1600));
const result = await page.evaluate(`(async () => (${expr}))()`);
console.log(JSON.stringify({ result, errors }, null, 1));
await browser.close();
