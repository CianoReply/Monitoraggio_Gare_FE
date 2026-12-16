import { expect, test } from '@playwright/test';

test.describe('Dettaglio gara (§8.5)', () => {
  test('si apre come pannello sopra la lista con URL condivisibile; Esc chiude e il focus torna al bottone', async ({ page }) => {
    await page.goto('/tutte');
    const openBtn = page.locator('article').first().getByRole('button', { name: 'Apri dettaglio' });
    await openBtn.click();
    await expect(page).toHaveURL(/\/tutte\/gara\/t07$/);
    const dialog = page.getByRole('dialog', { name: /Migrazione in cloud dei servizi applicativi/ });
    await expect(dialog).toBeVisible();
    await expect(dialog).toBeFocused();
    await expect(page.locator('article')).toHaveCount(10); // la lista resta sotto
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/tutte$/);
    await expect(openBtn).toBeFocused();
  });

  test('il focus resta intrappolato nel pannello', async ({ page }) => {
    await page.goto('/tutte');
    await page.locator('article').nth(1).getByRole('button', { name: 'Apri dettaglio' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeFocused();
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Shift+Tab');
      expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
  });

  test('velo e bottone × chiudono', async ({ page }) => {
    await page.goto('/tutte/gara/t03');
    await page.getByRole('dialog').getByRole('button', { name: 'Chiudi dettaglio' }).click();
    await expect(page).toHaveURL(/\/tutte$/);
    await page.goto('/storico/gara/t11');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.mouse.click(50, 500); // sul velo
    await expect(page).toHaveURL(/\/storico$/);
  });

  test('URL diretto: il pannello si apre sopra la sezione indicata', async ({ page }) => {
    await page.goto('/osservazione/gara/t09');
    await expect(page.getByRole('dialog')).toContainText('Servizi di data management');
    await expect(page.getByRole('heading', { name: 'Gare in osservazione' })).toBeAttached();
    await expect(page.getByRole('dialog')).toContainText('Decisa il');
    await expect(page.getByRole('dialog')).toContainText('— Ambito BI coerente');
  });

  test('metadati, link TED, documenti e conteggi', async ({ page }) => {
    await page.goto('/tutte/gara/t01');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('N. TED 612408-2026');
    await expect(dialog).toContainText('CPV 72200000, 72260000');
    await expect(dialog.getByRole('link', { name: /Apri su TED/ })).toHaveAttribute('href', 'https://ted.europa.eu/it/notice/-/detail/612408-2026');
    await expect(dialog.getByRole('link', { name: /Apri su TED/ })).toHaveAttribute('target', '_blank');
    await expect(dialog).toContainText('2/6 verificati');
    await expect(dialog).toContainText('0/5 verificati');
    await expect(dialog).toContainText('3/4 scaricati');
    await expect(dialog.getByRole('link', { name: /Piattaforma dell’ente/ })).toHaveAttribute('href', 'https://piattaforma-ente.example.it/gare');
    await expect(dialog.locator('footer')).toHaveText(/Contenuto generato con IA — revisionato da L\. Gatti, .* · 2 di 11 campi verificati/);
  });

  test('confermando o correggendo tutti i campi il report diventa verificato ovunque', async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto('/tutte');
    await page.locator('article').filter({ hasText: 'Servizi di connettività' }).getByRole('button', { name: 'Apri dettaglio' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Report da verificare')).toBeVisible();
    // una correzione…
    await dialog.getByRole('button', { name: 'Correggi' }).nth(2).click();
    const input = dialog.getByLabel('Valore corretto per Sopralluogo');
    await expect(input).toBeFocused();
    await input.fill('Obbligatorio, su appuntamento');
    await dialog.getByRole('button', { name: 'Salva correzione' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Correzione salvata' })).toBeVisible();
    await expect(dialog).toContainText('Obbligatorio, su appuntamento');
    await expect(dialog).toContainText(/Corretto da F\. Ciano · /);
    // …e tutte le conferme
    const confirmBtns = dialog.getByRole('button', { name: 'Conferma campo' });
    while ((await confirmBtns.count()) > 0) await confirmBtns.first().click();
    await expect(dialog.getByText('Report verificato')).toBeVisible();
    await expect(dialog).toContainText('6/6 verificati');
    await expect(dialog).toContainText('5/5 verificati');
    // tutti verificati: revisore e data della revisione più recente, senza "· N di 11" (a parità di data vince il primo, come nel prototipo)
    await expect(dialog.locator('footer')).toHaveText(/^Contenuto generato con IA — revisionato da [A-Z]\. \w+, \d+ \w+ \d{4}$/);
    await page.keyboard.press('Escape');
    await expect(page.locator('article').filter({ hasText: 'Servizi di connettività' })).toContainText('Report verificato');
    await expect(page.getByRole('button', { name: 'Da verificare 3' })).toBeVisible();
  });

  test('Esc durante una correzione annulla solo la modifica', async ({ page }) => {
    await page.goto('/tutte/gara/t01');
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Correggi' }).first().click();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Salva correzione' })).toHaveCount(0);
  });

  test('una decisione dal dettaglio compare subito in Storico', async ({ page }) => {
    await page.goto('/tutte/gara/t03');
    const dialog = page.getByRole('dialog');
    const trigger = dialog.getByRole('button', { name: 'Contrassegna decisione' });
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const menu = dialog.getByRole('group', { name: 'Decisione' });
    await expect(menu.getByRole('button')).toHaveCount(4);
    await expect(menu).toContainText('Prepariamo l’offerta');
    await menu.getByRole('button', { name: /Candidata/ }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Decisione registrata: Candidata · visibile in Storico decisioni' })).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toBeFocused();
    await expect(dialog).toContainText('Decisa il');
    await trigger.click();
    await expect(menu.getByRole('button', { name: /Candidata/ })).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape'); // chiude il menu, non il pannello
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: /Storico decisioni/ }).click();
    await expect(page.getByRole('link', { name: 'Storico decisioni 5' })).toBeVisible();
    const first = page.locator('main section > ol > li').first();
    await expect(first).toContainText('Servizi di cybersecurity e SOC');
    await expect(first).toContainText('Candidata');
    await expect(first).toContainText('Nessuna motivazione registrata');
  });

  test('"Tieni d’occhio" e "Condividi"', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/tutte/gara/t05');
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Tieni d’occhio' }).click();
    await expect(dialog.getByRole('button', { name: 'In osservazione' })).toHaveAttribute('aria-pressed', 'true');
    await dialog.getByRole('button', { name: 'Condividi' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Link alla gara copiato negli appunti' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('http://localhost:5173/tutte/gara/t05');
  });

  test('"Scarica allegati": spinner, esito del backend e file apribile', async ({ page }) => {
    await page.goto('/tutte/gara/t01');
    const dialog = page.getByRole('dialog');
    const section = dialog.locator('section', { has: page.getByRole('heading', { name: 'Documenti di gara' }) });
    await expect(section).toContainText('3/4 scaricati');
    await section.getByRole('button', { name: 'Scarica allegati' }).click();
    await expect(section.getByRole('button', { name: 'Download in corso…' })).toBeDisabled();
    await expect(section.getByText(/può richiedere qualche decina di secondi/)).toBeVisible();
    await expect(section.getByText('Scaricati 4 allegati su 4.')).toBeVisible({ timeout: 10_000 });
    await expect(section).toContainText('4/4 scaricati');
    const download = page.waitForEvent('download');
    await section.getByRole('button', { name: 'Apri Allegati tecnici e DGUE' }).click();
    expect((await download).suggestedFilename()).toBe('Allegati tecnici e DGUE.txt');
  });

  test('"Scarica allegati" quando la piattaforma non lo consente mostra il link', async ({ page }) => {
    await page.goto('/tutte/gara/t02');
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Scarica allegati' }).click();
    const msg = dialog.getByText(/non consente il download automatico/);
    await expect(msg).toBeVisible({ timeout: 10_000 });
    await expect(msg.getByRole('link')).toHaveAttribute('href', 'https://piattaforma-ente.example.it/gare');
  });
});

