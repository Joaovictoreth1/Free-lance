import { expect, test } from '@playwright/test';
import { offlineVersion } from '../../assets/cache.js';

async function controlled(page) {
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
}

test('an installed shell supports offline service navigation, prefill and local review', async ({ page, context }) => {
  await page.goto('./');
  await controlled(page);
  await context.setExtraHTTPHeaders({ 'x-tecsafe-offline': 'true' });
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('link', { name: 'Planejar CFTV' }).click();
  await page.getByRole('link', { name: 'Planejar orçamento de CFTV' }).click();
  await expect(page.getByRole('checkbox', { name: 'CFTV' })).toBeChecked();
  await page.getByRole('button', { name: 'Preparar mensagem' }).click();
  await expect(page.getByLabel('Mensagem preparada')).toHaveValue(/- CFTV/);
});

test('a nested uncached path displays the offline fallback without breaking its links', async ({ page, context }) => {
  await page.goto('./');
  await controlled(page);
  await context.setExtraHTTPHeaders({ 'x-tecsafe-offline': 'true' });
  await context.setOffline(true);
  const response = await page.goto('uncached/nested/route');
  expect(response.status()).toBe(503);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Você está offline.');
  await expect(page.getByRole('link', { name: 'Abrir planejador' })).toBeVisible();
  await page.getByRole('link', { name: 'Abrir planejador' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Prepare seu pedido.');
});

test('offline camera activation falls back without hiding the original art', async ({ page, context }) => {
  await page.goto('./');
  await controlled(page);
  await context.setOffline(true);
  await page.locator('.camera-button').click();
  await expect(page.locator('[data-camera] img')).toBeVisible();
  await expect(page.locator('[data-camera-status]')).toContainText('A câmera em 3D não está disponível.');
  await expect(page.locator('[data-camera] canvas')).toHaveCount(0);
});

test.describe('when a version changes', () => {
  test.use({ baseURL: 'http://localhost:4181/Free-lance/' });

  test('activation waits for confirmation, then reloads and removes only the obsolete shell', async ({ page, request }) => {
    await request.get('__test-update?enabled=false');
    try {
      await page.goto('./');
      await controlled(page);
      await page.evaluate(() => caches.open('unrelated-project'));
      await request.get('__test-update?enabled=true');
      await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
      const notice = page.locator('[data-update]');
      await expect(notice).toBeVisible();
      expect(await page.evaluate(() => caches.keys())).toEqual(expect.arrayContaining([
        'tecsafe:http://localhost:4181/Free-lance/:' + offlineVersion,
        'tecsafe:http://localhost:4181/Free-lance/:test-version',
        'unrelated-project',
      ]));
      await Promise.all([
        page.waitForEvent('framenavigated'),
        notice.getByRole('button', { name: 'Atualizar site' }).click(),
      ]);
      await expect(notice).toBeHidden();
      expect(await page.evaluate(() => caches.keys())).toEqual(expect.arrayContaining([
        'tecsafe:http://localhost:4181/Free-lance/:test-version',
        'unrelated-project',
      ]));
      expect(await page.evaluate(() => caches.keys())).not.toContain('tecsafe:http://localhost:4181/Free-lance/:' + offlineVersion);
    } finally {
      await request.get('__test-update?enabled=false');
    }
  });
});
