import { expect, test } from '@playwright/test';
import { storageKey } from '../../assets/preparacao-model.js';

test('the maintenance checklist remains interactive offline and restores progress', async ({ page, context }) => {
  await page.goto('manutencao.html');
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setExtraHTTPHeaders({ 'x-tecsafe-offline': 'true' });
  await context.setOffline(true);
  await page.getByRole('link', { name: 'Abrir checklist de preparação' }).click();
  const scope = page.getByRole('checkbox', { name: 'Defina o objetivo' });
  await scope.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('[data-prep-status]')).toHaveText('1 de 6 etapas marcadas.');
  await page.reload();
  await expect(scope).toBeChecked();
  expect(await page.evaluate((key) => localStorage.getItem(key), storageKey)).toBe('["scope"]');
  await page.getByRole('link', { name: 'Planejar pedido de manutenção' }).click();
  await expect(page.getByRole('checkbox', { name: 'Instalação e manutenção' })).toBeChecked();
});

test('a second tab reflects confirmed reset without moving focus', async ({ page, context }) => {
  await page.goto('preparacao.html');
  const other = await context.newPage();
  await other.goto('preparacao.html');
  const scope = page.getByRole('checkbox', { name: 'Defina o objetivo' });
  const remoteScope = other.getByRole('checkbox', { name: 'Defina o objetivo' });
  await scope.check();
  await expect(remoteScope).toBeChecked();
  await remoteScope.focus();
  const reset = page.getByText('Limpar marcações', { exact: true });
  await reset.click();
  await expect(scope).toBeChecked();
  await page.getByRole('button', { name: 'Confirmar limpeza' }).click();
  await expect(reset).toBeFocused();
  await expect(remoteScope).not.toBeChecked();
  await expect(remoteScope).toBeFocused();
});

test('storage refusal does not block the checklist in the current page', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage denied'); } });
  });
  await page.goto('preparacao.html');
  await page.getByRole('checkbox', { name: 'Defina o objetivo' }).check();
  await expect(page.locator('[data-prep-status]')).toHaveText('1 de 6 etapas marcadas.');
  await expect(page.locator('[data-prep-storage]')).toBeVisible();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the checklist still exposes all preparation guidance and next steps', async ({ page }) => {
    await page.goto('preparacao.html');
    await expect(page.getByRole('listitem')).toHaveCount(6);
    await expect(page.getByRole('heading', { name: 'Localize a documentação' })).toBeVisible();
    await expect(page.locator('[data-prep-controls]')).toBeHidden();
    await expect(page.getByRole('link', { name: 'Planejar pedido de manutenção' })).toBeVisible();
  });
});
