import { expect, test } from '@playwright/test';

test.describe('AppHeader e routing (§5)', () => {
  test('/ porta a /tutte con il tab Tutte attivo e i conteggi', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/tutte$/);
    const nav = page.getByRole('navigation', { name: 'Sezioni principali' });
    await expect(nav.getByRole('link', { name: 'Tutte 10' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link', { name: 'In osservazione 4' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Storico decisioni 4' })).toBeVisible();
    await expect(page.getByRole('status').first()).toHaveText(/Ultimo aggiornamento: oggi alle 06:12/);
  });

  test('i tab navigano e spostano l’indicatore', async ({ page }) => {
    await page.goto('/tutte');
    await page.getByRole('link', { name: /Storico decisioni/ }).click();
    await expect(page).toHaveURL(/\/storico$/);
    await expect(page.getByRole('link', { name: /Storico decisioni/ })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('link', { name: /^Tutte/ })).not.toHaveAttribute('aria-current', 'page');
  });

  test('la ricerca sostituisce la sezione; un tab la chiude e svuota la query', async ({ page }) => {
    await page.goto('/osservazione');
    const input = page.getByRole('searchbox', { name: 'Cerca gare' });
    await input.fill('SOC');
    await expect(page).toHaveURL(/\/cerca\?q=SOC$/);
    // durante la ricerca resta attivo il tab di partenza
    await expect(page.getByRole('link', { name: /In osservazione/ })).toHaveAttribute('aria-current', 'page');
    await page.getByRole('link', { name: /^Tutte/ }).click();
    await expect(page).toHaveURL(/\/tutte$/);
    await expect(input).toHaveValue('');
  });

  test('il bottone × svuota la ricerca e torna alla sezione', async ({ page }) => {
    await page.goto('/storico');
    await page.getByRole('searchbox', { name: 'Cerca gare' }).fill('72200000');
    await expect(page).toHaveURL(/\/cerca\?q=72200000$/);
    await page.getByRole('button', { name: 'Cancella ricerca' }).click();
    await expect(page).toHaveURL(/\/storico$/);
    await expect(page.getByRole('button', { name: 'Cancella ricerca' })).toHaveCount(0);
  });

  test('stato del monitoraggio con ?demo=', async ({ page }) => {
    await page.goto('/tutte?demo=errore');
    await expect(page.getByText('Monitoraggio fallito alle 06:00', { exact: true })).toBeVisible();
    await page.goto('/tutte?demo=caricamento');
    await expect(page.getByText('Aggiornamento in corso…')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Tutte –' })).toBeVisible();
  });

  test('un URL di dettaglio diretto apre la sezione indicata', async ({ page }) => {
    await page.goto('/storico/gara/t11');
    await expect(page.getByRole('link', { name: /Storico decisioni/ })).toHaveAttribute('aria-current', 'page');
  });
});
