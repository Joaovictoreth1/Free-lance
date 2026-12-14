import { expect, test } from '@playwright/test';

test('printing shows the complete reviewed text and never prints a stale summary', async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { window.printRequested = true; }; });
  await page.goto('orcamento.html?servico=cftv');
  const note = page.getByLabel('Contexto (opcional)');
  const prepare = page.getByRole('button', { name: 'Preparar mensagem' });
  const print = page.getByRole('button', { name: 'Imprimir resumo' });
  const summary = page.locator('[data-print-summary]');
  await expect(print).toBeHidden();
  await note.fill('Interesse em modernização.');
  await prepare.click();
  const reviewed = await page.getByLabel('Mensagem preparada').inputValue();
  await expect(summary).toBeHidden();
  await print.click();
  expect(await page.evaluate(() => window.printRequested)).toBe(true);
  await page.emulateMedia({ media: 'print' });
  await expect(summary).toBeVisible();
  expect(await summary.locator('[data-print-message]').textContent()).toBe(reviewed);
  await expect(page.locator('.quote-form')).toBeHidden();
  await expect(page.locator('.site-footer')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await note.fill('Novo contexto.');
  await page.emulateMedia({ media: 'print' });
  await expect(summary).toBeHidden();
});

test('review and explicit activation are required before WhatsApp opens', async ({ page, context }) => {
  const external = [];
  context.on('request', (request) => {
    if (request.url().startsWith('https://')) external.push(request.url());
  });
  await context.route('https://wa.me/**', (route) => route.fulfill({ body: 'Abertura simulada' }));
  await page.goto('orcamento.html?servico=cftv');
  await page.getByRole('checkbox', { name: 'Alarmes' }).check();
  await page.getByLabel('Tipo de imóvel').selectOption('condominio');
  await page.getByLabel('Etapa do projeto').selectOption('modernizacao');
  await page.getByLabel('Contexto (opcional)').fill('Entrada principal & área comum.');
  await page.getByRole('button', { name: 'Preparar mensagem' }).click();
  const message = page.getByLabel('Mensagem preparada');
  await expect(message).toBeFocused();
  const text = await message.inputValue();
  expect(text).toContain('- CFTV\n- Alarmes');
  expect(text).toContain('Tipo de imóvel: Condomínio\nEtapa: Modernização');
  expect(text).toContain('Contexto: Entrada principal & área comum.');
  const share = page.getByRole('link', { name: 'Abrir WhatsApp' });
  const url = new URL(await share.getAttribute('href'));
  expect(url.origin + url.pathname).toBe('https://wa.me/5511981846322');
  expect(url.searchParams.get('text')).toBe(text);
  expect(external).toEqual([]);
  const [popup] = await Promise.all([page.waitForEvent('popup'), share.click()]);
  await expect(popup.getByText('Abertura simulada')).toBeVisible();
  expect(external).toEqual([url.href]);
  await popup.close();
  await page.getByLabel('Contexto (opcional)').fill('Nova descrição');
  await expect(share).toBeHidden();
  await expect(message).toBeHidden();
  await expect(page.getByRole('status').first()).toContainText('Prepare a mensagem novamente.');
});

test('missing service is announced and reset returns to an empty form', async ({ page }) => {
  await page.goto('orcamento.html');
  const prepare = page.getByRole('button', { name: 'Preparar mensagem' });
  await prepare.click();
  await expect(page.getByRole('alert')).toHaveText('Selecione pelo menos um serviço.');
  await expect(page.getByRole('checkbox', { name: 'CFTV' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('alert')).toBeEmpty();
  await page.getByLabel('Contexto (opcional)').fill('Já existe uma instalação.');
  await prepare.click();
  await page.getByRole('button', { name: 'Limpar campos' }).click();
  await expect(page.getByLabel('Contexto (opcional)')).toHaveValue('');
  await expect(page.locator('[name="service"]:checked')).toHaveCount(0);
  await expect(page.getByLabel('Mensagem preparada')).toBeHidden();
  await expect(page.getByRole('status').first()).toContainText('A mensagem aparece aqui');
});

test('oversized messages remain intact when the browser denies clipboard access', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async () => { throw new Error('Permission denied'); } },
    });
  });
  await page.goto('orcamento.html?servico=acesso');
  const note = 'ç'.repeat(360);
  await page.getByLabel('Contexto (opcional)').fill(note);
  await page.getByRole('button', { name: 'Preparar mensagem' }).click();
  await expect(page.getByRole('link', { name: 'Abrir WhatsApp' })).toHaveAttribute('href', 'https://wa.me/5511981846322');
  await expect(page.getByRole('status').first()).toContainText('A mensagem é longa.');
  await page.getByRole('button', { name: 'Copiar mensagem' }).click();
  const preview = page.getByLabel('Mensagem preparada');
  await expect(preview).toBeFocused();
  const selected = await preview.evaluate((field) => field.value.slice(field.selectionStart, field.selectionEnd));
  expect(selected).toContain(note);
  expect(selected).toBe(await preview.inputValue());
});

test('context remains literal text and does not persist across visits', async ({ page }) => {
  await page.goto('orcamento.html?servico=interfonia');
  const value = '<button id="untrusted">Entrada</button>';
  await page.getByLabel('Contexto (opcional)').fill(value);
  await page.getByRole('button', { name: 'Preparar mensagem' }).click();
  expect(await page.getByLabel('Mensagem preparada').inputValue()).toContain(value);
  await expect(page.locator('#untrusted')).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel('Mensagem preparada')).toBeHidden();
  await expect(page.getByLabel('Contexto (opcional)')).toHaveValue('');
});
