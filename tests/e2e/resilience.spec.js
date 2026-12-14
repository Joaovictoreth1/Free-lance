import { expect, test } from '@playwright/test';

test('the camera renders only after an explicit click and can be dismissed', async ({ page }) => {
  const models = [];
  const errors = [];
  page.on('request', (request) => {
    if (/camera-model|three\.min/u.test(request.url())) models.push(request.url());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');
  const button = page.getByRole('button', { name: 'Explorar câmera em 3D' });
  await expect(button).toBeVisible();
  expect(models).toEqual([]);
  await button.press('Enter');
  const plate = page.locator('[data-camera]');
  await expect(plate).toHaveAttribute('data-scene-ready', '');
  const canvas = plate.locator('canvas');
  await expect(canvas).toBeVisible();
  await canvas.scrollIntoViewIfNeeded();
  const first = await canvas.screenshot();
  const rect = await canvas.boundingBox();
  await page.mouse.move(rect.x + rect.width * .75, rect.y + rect.height * .3);
  await expect.poll(async () => (await canvas.screenshot()).equals(first)).toBe(false);
  await button.press('Enter');
  await expect(canvas).toHaveCount(0);
  await expect(plate.locator('img')).toBeVisible();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await button.press('Enter');
  await expect(canvas).toBeVisible();
  expect(models).toHaveLength(2);
  expect(errors).toEqual([]);
});

test('a missing WebGL context keeps the illustration and does not request the model', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind.startsWith('webgl') ? null : getContext.call(this, kind, ...args);
    };
  });
  const models = [];
  page.on('request', (request) => {
    if (/camera-model|three\.min/u.test(request.url())) models.push(request.url());
  });
  await page.goto('./');
  const plate = page.locator('[data-camera]');
  await plate.getByRole('button').press('Enter');
  await expect(plate.getByRole('status')).toContainText('A câmera em 3D não está disponível.');
  await expect(plate).toBeFocused();
  await expect(plate.locator('img')).toBeVisible();
  await expect(plate.locator('canvas')).toHaveCount(0);
  expect(models).toEqual([]);
});

test('changing the system motion preference tears down an active scene', async ({ page }) => {
  await page.goto('./');
  const plate = page.locator('[data-camera]');
  await plate.getByRole('button').click();
  await expect(plate.locator('canvas')).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(plate.locator('canvas')).toHaveCount(0);
  await expect(plate.locator('button')).toBeHidden();
  await expect(plate.locator('img')).toBeVisible();
  expect(await page.locator('#hero-title b').first().evaluate((node) => getComputedStyle(node).animationName)).toBe('none');
});

test('preferences update a second tab and reset restores the defaults', async ({ page, context }) => {
  await page.goto('acessibilidade.html');
  const home = await context.newPage();
  await home.goto('./');
  await page.getByLabel('Aumentar o texto').check();
  await page.getByLabel('Reforçar o contraste').check();
  await page.getByLabel('Reduzir movimento').check();
  await expect(home.locator('html')).toHaveAttribute('data-text', 'large');
  await expect(home.locator('html')).toHaveAttribute('data-contrast', 'high');
  await expect(home.locator('html')).toHaveAttribute('data-motion', 'reduce');
  await expect(home.locator('.camera-button')).toBeHidden();
  await page.reload();
  await expect(page.getByLabel('Aumentar o texto')).toBeChecked();
  await page.getByRole('button', { name: 'Restaurar padrão' }).click();
  await expect(home.locator('html')).not.toHaveAttribute('data-contrast');
  await expect(home.locator('.camera-button')).toBeVisible();
});

test('layout preferences apply locally even when browser storage is denied', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage denied'); } });
  });
  await page.goto('acessibilidade.html');
  await page.getByLabel('Reforçar o contraste').check();
  await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
  await expect(page.getByRole('status').first()).toHaveText('Preferências aplicadas apenas nesta página.');
});

test.describe('with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  test('home, menu, service details and direct contact remain available', async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('[data-camera] img')).toBeVisible();
    await expect(page.locator('.camera-button')).toBeHidden();
    await page.locator('summary').press('Enter');
    await page.getByRole('link', { name: 'Soluções', exact: true }).click();
    await page.getByRole('link', { name: 'Planejar CFTV', exact: true }).click();
    await page.getByRole('link', { name: 'Planejar orçamento de CFTV' }).click();
    const fallbackContact = page.locator('noscript a');
    await expect(fallbackContact).toBeVisible();
    await expect(fallbackContact).toHaveAttribute('href', 'https://wa.me/5511981846322');
    await expect(page.locator('[data-quote]')).toBeHidden();
    await expect(page.locator('.direct-contact a')).toHaveAttribute('href', 'https://wa.me/5511981846322');
  });
});
