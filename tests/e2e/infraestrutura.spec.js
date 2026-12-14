import { expect, test } from '@playwright/test';

test('guide topics can be filtered and opened from the contents without stranding the reader', async ({ page }) => {
  await page.goto('./#infra');
  await page.getByRole('link', { name: 'Explorar guia de infraestrutura' }).click();
  const search = page.getByRole('searchbox', { name: 'Filtrar tópicos' });
  const contents = page.getByRole('navigation', { name: 'Tópicos do guia' });
  await search.fill('PROTECAO, surtos');
  await expect(page.locator('[data-guide-count]')).toHaveText('1 tópico encontrado.');
  await expect(page.locator('#rede')).toBeHidden();
  const network = contents.getByRole('link', { name: 'Identificação e documentação de rede' });
  await network.press('Enter');
  await expect(page).toHaveURL(/#rede$/);
  await expect(search).toHaveValue('');
  await expect(network).toHaveAttribute('aria-current', 'location');
  await expect(page.locator('#rede')).toBeFocused();
  await page.locator('#rede summary').press('Enter');
  await expect(page.getByText('Já existe documentação que a equipe do local possa consultar?')).toBeVisible();
  await search.fill('xyz');
  await expect(page.locator('[data-guide-count]')).toContainText('Nenhum tópico');
  await page.getByRole('button', { name: 'Limpar filtro' }).click();
  await expect(search).toBeFocused();
  await expect(page.locator('.guide-topic:visible')).toHaveCount(3);
});

test('direct links and topic questions work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: 'http://127.0.0.1:4181/Free-lance/' });
  try {
    const page = await context.newPage();
    await page.goto('infraestrutura.html#racks');
    await expect(page.locator('#racks')).toBeVisible();
    await expect(page.locator('.guide-search')).toBeHidden();
    await page.locator('#racks summary').press('Enter');
    await expect(page.getByRole('link', { name: 'Preparar uma conversa sobre manutenção' })).toBeVisible();
  } finally {
    await context.close();
  }
});

test('the guide is available from the offline home and its cross-links still work', async ({ page, context }) => {
  await page.goto('./');
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.getByRole('link', { name: 'Explorar guia de infraestrutura' }).click();
  await expect(page.getByRole('heading', { name: 'Por trás da instalação.' })).toBeVisible();
  await page.getByRole('link', { name: 'Preparar uma conversa sobre manutenção' }).click();
  await expect(page.getByRole('heading', { name: 'Prepare a conversa.' })).toBeVisible();
});
