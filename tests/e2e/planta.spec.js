import { expect, test } from '@playwright/test';

const add = (page) => page.getByRole('button', { name: 'Adicionar à planta' });

test('places from the SVG and keyboard, rejects overlap, and rotates the illustrative cone', async ({ page }) => {
  await page.goto('infraestrutura.html');
  await page.getByRole('link', { name: 'Abrir planejador de cobertura' }).click();
  const map = page.getByRole('img', { name: 'Planta fictícia com equipamentos numerados' });
  await map.locator('[data-cell="B2"]').click();
  await expect(page.getByLabel('Célula', { exact: true })).toHaveValue('1,1');
  await add(page).press('Enter');
  await expect(map.locator('[data-marker="1"]')).toHaveCount(1);
  const firstPath = await map.locator('.plan-sector').getAttribute('d');
  await add(page).press('Enter');
  await expect(page.locator('[data-plan-status]')).toHaveText('Já existe um equipamento nessa célula.');
  await map.locator('[data-marker="1"]').click();
  await expect(page.getByLabel('Nova célula')).toBeFocused();
  await page.getByLabel('Nova direção').selectOption('90');
  await page.getByRole('button', { name: 'Aplicar posição' }).press('Enter');
  await expect(map.locator('.plan-sector')).not.toHaveAttribute('d', firstPath);
  await expect(page.locator('[data-plan-list]')).toContainText('Câmera 1 · B2 · Entrada · Baixo');
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(map.locator('.plan-sector')).toHaveAttribute('d', firstPath);
  await page.getByRole('button', { name: 'Refazer' }).click();
  await expect(map.locator('.plan-sector')).not.toHaveAttribute('d', firstPath);
});

test('intercoms have no cone, and clear has confirmation and can be undone', async ({ page }) => {
  await page.goto('planta.html');
  await page.getByLabel('Planta fictícia', { exact: true }).selectOption('corredor');
  await page.getByLabel('Equipamento', { exact: true }).selectOption('interfone');
  await expect(page.getByLabel('Direção', { exact: true })).toBeDisabled();
  await add(page).click();
  await expect(page.locator('.plan-marker')).toHaveCount(1);
  await expect(page.locator('.plan-sector')).toHaveCount(0);
  await expect(page.locator('[data-plan-list]')).toContainText('Interfone 1 · A1 · Recepção');
  await page.getByText('Limpar exemplo', { exact: true }).click();
  await expect(page.locator('.plan-marker')).toHaveCount(1);
  await page.getByRole('button', { name: 'Confirmar limpeza da planta' }).click();
  await expect(page.locator('.plan-marker')).toHaveCount(0);
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.locator('.plan-marker')).toHaveCount(1);
  await page.getByRole('button', { name: /^Interfone 1/ }).press('Enter');
  await page.getByRole('button', { name: 'Remover equipamento' }).click();
  await expect(page.getByLabel('Célula', { exact: true })).toBeFocused();
  await expect(page.locator('.plan-marker')).toHaveCount(0);
});

test('external sharing is explicit and omits sketch coordinates; print includes them', async ({ page, context }) => {
  const external = [];
  await context.route('https://wa.me/**', async (route) => {
    external.push(route.request().url());
    await route.fulfill({ body: 'WhatsApp interceptado' });
  });
  await page.addInitScript(() => { window.print = () => { window.printedPlan = true; }; });
  await page.goto('planta.html');
  await page.getByLabel('Célula', { exact: true }).selectOption('4,3');
  await add(page).click();
  await page.getByLabel('Equipamento', { exact: true }).selectOption('sensor');
  await page.getByLabel('Célula', { exact: true }).selectOption('2,1');
  await add(page).click();
  expect(external).toEqual([]);
  await page.getByText('Revisar texto do WhatsApp').click();
  await expect(page.getByLabel('Mensagem sem posições')).toHaveValue(/Sensor: 1/);
  const sharing = page.locator('[data-plan-whatsapp]');
  const href = new URL(await sharing.getAttribute('href'));
  expect(href.pathname).toBe('/5511981846322');
  expect(href.searchParams.get('text')).not.toMatch(/E4|C2|Área interna/);
  const [popup] = await Promise.all([page.waitForEvent('popup'), sharing.click()]);
  await popup.waitForLoadState();
  expect(external).toEqual([href.href]);
  await popup.close();
  await page.getByRole('button', { name: 'Imprimir planta e resumo' }).click();
  expect(await page.evaluate(() => window.printedPlan)).toBe(true);
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('heading', { name: 'Posições no exemplo' })).toBeVisible();
  await expect(page.locator('[data-plan-print-list]')).toContainText('Câmera 1 · E4 · Área interna');
  await expect(page.locator('[data-plan-print-list]')).toContainText('Sensor 2 · C2 · Área interna');
  await expect(page.locator('.plan-drawing')).toBeVisible();
  await expect(page.locator('.plan-controls')).toBeHidden();
  await expect(page.locator('.site-footer')).toBeHidden();
});

test('the planner works offline and never stores placements across reloads', async ({ page, context }) => {
  await page.goto('infraestrutura.html');
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.getByRole('link', { name: 'Abrir planejador de cobertura' }).click();
  await add(page).click();
  await expect(page.locator('[data-plan-list] li')).toHaveCount(1);
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  await page.reload();
  await expect(page.locator('[data-plan-list] li')).toHaveCount(0);
  await expect(page.locator('[data-plan-whatsapp]')).toBeHidden();
});

test('the summary stays ready for manual copying when clipboard access is denied', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async () => { throw new Error('Clipboard denied'); } },
    });
  });
  await page.goto('planta.html');
  await add(page).click();
  await page.getByText('Revisar texto do WhatsApp').click();
  await page.getByRole('button', { name: 'Copiar resumo' }).click();
  const field = page.getByLabel('Mensagem sem posições');
  await expect(field).toBeFocused();
  await expect(page.locator('[data-plan-copy-status]')).toContainText('O resumo ficou selecionado.');
  expect(await field.evaluate((node) => node.selectionStart === 0 && node.selectionEnd === node.value.length)).toBe(true);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('retains the disclaimer and direct quote route', async ({ page }) => {
    await page.goto('planta.html');
    await expect(page.getByRole('heading', { name: 'Ilustração, não projeto técnico' })).toBeVisible();
    await expect(page.locator('[data-plan]')).toBeHidden();
    await expect(page.locator('noscript a[href="orcamento.html"]')).toBeVisible();
  });
});
