import { expect, test } from '@playwright/test';

test('multiple services can be selected together without losing the original service links', async ({ page }) => {
  await page.goto('./#solucoes');
  const comparison = page.locator('#service-comparison');
  const submit = comparison.getByRole('button', { name: 'Planejar serviços selecionados' });
  const camera = comparison.getByRole('checkbox', { name: 'CFTV' });
  await submit.click();
  await expect(camera).toBeFocused();
  await expect(comparison.getByRole('status')).toHaveText('Selecione pelo menos um serviço para continuar.');
  await camera.press('Space');
  await comparison.getByRole('checkbox', { name: 'Alarmes' }).check();
  await expect(comparison.getByRole('status')).toHaveText('2 serviços selecionados.');
  await expect(page.getByRole('link', { name: 'Planejar CFTV' })).toHaveAttribute('href', 'cftv.html');
  await submit.click();
  await expect(page).toHaveURL(/orcamento\.html\?servico=cftv&servico=alarmes$/);
  await expect(page.getByRole('checkbox', { name: 'CFTV' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Alarmes' })).toBeChecked();
  await expect(page.locator('[name="service"]:checked')).toHaveCount(2);
});

test('mobile navigation closes and focuses the linked home section', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const menu = page.locator('.mobile-menu');
  const toggle = menu.locator('summary');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  await expect(menu).not.toHaveAttribute('open', '');
  await expect(toggle).toBeFocused();
  await toggle.press('Enter');
  await menu.getByRole('link', { name: 'Soluções' }).click();
  await expect(page).toHaveURL(/#solucoes$/);
  await expect(page.locator('#solucoes')).toBeFocused();
  await expect(menu).not.toHaveAttribute('open', '');
  await toggle.press('Enter');
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(menu).not.toHaveAttribute('open', '');
  await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toBeVisible();
});

test('legacy bookmark still opens the new home', async ({ page }) => {
  await page.goto('tecsafe_ultra_premium%20%283%29.html');
  await expect(page).toHaveURL(/index\.html$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Segurança que conecta.');
});

test('nested 404 keeps working links and a visible keyboard skip link', async ({ page }) => {
  const response = await page.goto('missing/nested/page.html');
  expect(response.status()).toBe(404);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Pular para o conteúdo' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.getByRole('link', { name: 'Voltar ao início' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Segurança que conecta.');
});

test('case disclosures work by keyboard and point to the corresponding service', async ({ page }) => {
  await page.goto('cases.html');
  const story = page.getByRole('article').filter({ hasText: 'Modernização de interfonia.' });
  const summary = story.locator('summary');
  await expect(story.getByText(/Conte se o imóvel/)).toBeHidden();
  await summary.press('Enter');
  await expect(story.getByText(/Conte se o imóvel/)).toBeVisible();
  await story.getByRole('link', { name: 'Conhecer interfonia e portões' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Interfonia e portões');
});

for (const [id, label] of [
  ['cftv', 'CFTV'],
  ['alarmes', 'Alarmes'],
  ['acesso', 'Controle de acesso'],
  ['interfonia', 'Interfonia e portões'],
  ['manutencao', 'Instalação e manutenção'],
]) {
  test(`the ${label} detail prefills only its own service`, async ({ page }) => {
    await page.goto(id + '.html');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(label);
    await page.getByRole('link', { name: `Planejar orçamento de ${label}` }).click();
    await expect(page.getByRole('checkbox', { name: label, exact: true })).toBeChecked();
    await expect(page.locator('[name="service"]:checked')).toHaveCount(1);
    await expect(page.getByLabel('Mensagem preparada')).toBeHidden();
  });
}
