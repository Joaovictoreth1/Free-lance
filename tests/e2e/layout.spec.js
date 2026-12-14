import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';

const require = createRequire(import.meta.url);
const axe = require.resolve('axe-core/axe.min.js');
const publicPages = [
  './', 'cftv.html', 'alarmes.html', 'acesso.html', 'interfonia.html', 'manutencao.html',
  'cases.html', 'orcamento.html', 'acessibilidade.html', '404.html', 'offline.html',
  'preparacao.html', 'infraestrutura.html', 'planta.html',
];

async function enlargeText(page) {
  await page.evaluate(() => {
    const textNodes = [...document.querySelectorAll('body *')].filter((node) => node instanceof HTMLElement);
    const sizes = textNodes.map((node) => Number.parseFloat(getComputedStyle(node).fontSize));
    textNodes.forEach((node, index) => { node.style.fontSize = `${2 * sizes[index]}px`; });
  });
}

async function expectNoOverflow(page) {
  const { width, content, offenders } = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const content = document.documentElement.scrollWidth;
    const offenders = [...document.querySelectorAll('body *')].filter((node) => {
      if (node.closest('.sr-only, .skip, [hidden], details:not([open]) > :not(summary)')) return false;
      const rect = node.getBoundingClientRect();
      return rect.width > 0 && (rect.right > width + 1 || rect.left < -1);
    }).map((node) => node.outerHTML.slice(0, 100));
    return { width, content, offenders };
  });
  expect(content).toBe(width);
  expect(offenders).toEqual([]);
}

for (const width of [360, 390, 414, 540, 768, 1024, 1280, 1440, 1920]) {
  test(`home has no overflow at ${width}px, including 200% text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await expectNoOverflow(page);
    await enlargeText(page);
    await expectNoOverflow(page);
    const wordsFit = await page.locator('#hero-title').evaluate((title) => {
      const bounds = title.getBoundingClientRect();
      return [...title.querySelectorAll('span:first-child b, em')].every((word) => {
        const range = document.createRange();
        range.selectNodeContents(word);
        const rects = range.getClientRects();
        return rects.length === 1 && rects[0].left >= bounds.left && rects[0].right <= bounds.right;
      });
    });
    expect(wordsFit).toBe(true);
    const menu = page.locator('.mobile-menu');
    if (await menu.isVisible()) {
      await menu.locator('summary').click();
      await expectNoOverflow(page);
    }
  });
}

for (const path of publicPages) {
  test(`${path} passes axe WCAG A/AA and fits 360px with 200% text`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    if (path === 'planta.html') {
      await page.getByRole('button', { name: 'Adicionar à planta' }).click();
      await page.getByText('Revisar texto do WhatsApp').click();
    }
    await page.addScriptTag({ path: axe });
    const violations = await page.evaluate(async () => (await window.axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    })).violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) })));
    expect(violations).toEqual([]);
    if (path === 'orcamento.html') {
      await page.getByRole('checkbox', { name: 'Instalação e manutenção' }).check();
      await page.getByLabel('Contexto (opcional)').fill('ç'.repeat(360));
      await page.getByRole('button', { name: 'Preparar mensagem' }).click();
      await expect(page.getByLabel('Mensagem preparada')).toBeVisible();
    }
    await enlargeText(page);
    await expectNoOverflow(page);
  });
}

test('opening all public pages makes local requests only and emits no console errors', async ({ page, baseURL }) => {
  const external = [];
  const errors = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(baseURL)) external.push(request.url());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  for (const path of publicPages) {
    await page.goto(path);
    await expect(page.getByRole('main')).toBeVisible();
  }
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});
