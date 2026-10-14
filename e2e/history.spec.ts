import { expect, test } from '@playwright/test';

const titles = (page: import('@playwright/test').Page) => page.locator('main section > ol > li h2');

test.describe('Storico decisioni (§8.4)', () => {
  test('voci ordinate per data di decisione, con motivazione tra virgolette', async ({ page }) => {
    await page.goto('/storico');
    await expect(titles(page)).toHaveText([
      'Servizi di data management e business intelligence per il controllo di gestione',
      'Servizi di help desk e assistenza utenti di secondo livello',
      'Sviluppo del portale regionale dei servizi turistici',
      'Licenze e servizi di manutenzione per sistemi ERP',
    ]);
    await expect(page.getByText('“Ambito BI coerente con la nostra offerta; da valutare la capacità di staffing su progetti sanitari.”')).toBeVisible();
    await expect(page.locator('main section > ol > li').first()).toContainText(/Decisa il \d+ \w+ \d{4} da A\. Rinaldi/);
  });

  test('i 6 filtri si combinano e finiscono nella query string', async ({ page }) => {
    await page.goto('/storico');
    await page.getByLabel('CPV').selectOption('72');
    await page.getByLabel('Importo').selectOption('gt');
    await expect(titles(page)).toHaveCount(2);
    await page.getByLabel('Punteggio').selectOption('4');
    await page.getByLabel('Esito').selectOption('candidate');
    await expect(titles(page)).toHaveText(['Licenze e servizi di manutenzione per sistemi ERP']);
    await page.getByLabel('Ente').selectOption('Autorità Portuale del Mar di Levante');
    await page.getByLabel('Periodo').selectOption('90');
    await expect(titles(page)).toHaveCount(1);
    await expect(page).toHaveURL(/esito=candidate/);
    await expect(page).toHaveURL(/cpv=72/);
    // ricaricando la pagina i filtri restano
    await page.reload();
    await expect(page.getByLabel('Esito')).toHaveValue('candidate');
    await expect(titles(page)).toHaveCount(1);
  });

  test('nessun risultato e "Azzera filtri"', async ({ page }) => {
    await page.goto('/storico?esito=candidate&punteggio=2');
    await expect(page.getByText('Nessuna decisione con questi filtri')).toBeVisible();
    await expect(page.getByText('Prova ad ampliare il periodo o a rimuovere un filtro.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Azzera filtri' })).toHaveCount(2);
    await page.getByRole('button', { name: 'Azzera filtri' }).last().click();
    await expect(titles(page)).toHaveCount(4);
    await expect(page.getByRole('button', { name: 'Azzera filtri' })).toHaveCount(0);
    await expect(page).toHaveURL(/\/storico$/);
  });

  test('timeline a 4 passi, una aperta alla volta', async ({ page }) => {
    await page.goto('/storico');
    const first = page.locator('main section > ol > li').nth(0);
    const second = page.locator('main section > ol > li').nth(1);
    await first.getByRole('button', { name: 'Timeline' }).click();
    await expect(first.getByRole('button', { name: 'Chiudi timeline' })).toHaveAttribute('aria-expanded', 'true');
    const tl = first.getByRole('list', { name: 'Timeline della gara' });
    await expect(tl.getByRole('listitem')).toHaveCount(4);
    await expect(tl.getByRole('listitem').nth(0)).toContainText('Pubblicazione su TED');
    await expect(tl.getByRole('listitem').nth(3)).toContainText('Decisione: Approfondita');
    await second.getByRole('button', { name: 'Timeline' }).click();
    await expect(first.getByRole('list', { name: 'Timeline della gara' })).toHaveCount(0);
    const tl2 = second.getByRole('list', { name: 'Timeline della gara' });
    await expect(tl2).toContainText('Non aggiunta in osservazione');
    await expect(tl2).toContainText('Decisione presa dal resoconto giornaliero');
    await expect(tl2).toContainText('Report non disponibile');
  });

  test('"Dettaglio storico" apre il pannello mantenendo i filtri', async ({ page }) => {
    await page.goto('/storico?cpv=48');
    await page.getByRole('button', { name: 'Dettaglio storico' }).first().click();
    await expect(page).toHaveURL(/\/storico\/gara\/t09\?cpv=48$/);
  });

  test('stati: caricamento, vuoto, errore + Riprova', async ({ page }) => {
    await page.goto('/storico?demo=caricamento');
    await expect(page.getByLabel('Caricamento storico')).toHaveAttribute('aria-busy', 'true');
    await page.goto('/storico?demo=vuoto');
    await expect(page.getByText('Nessuna decisione registrata')).toBeVisible();
    await page.goto('/storico?demo=errore');
    await expect(page.getByRole('alert')).toContainText('Impossibile caricare lo storico decisioni.');
    await page.getByRole('button', { name: 'Riprova' }).click();
    await expect(titles(page)).toHaveCount(4);
  });
});
