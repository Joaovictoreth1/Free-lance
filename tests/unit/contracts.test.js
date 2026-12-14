import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import test from 'node:test';
import { parseHTML } from 'linkedom';
import { shell } from '../../assets/cache.js';
import { properties, services, stages, whatsapp } from '../../assets/quote-model.js';

const root = new URL('../../', import.meta.url);
const origin = new URL('https://example.test/Free-lance/');
const pages = (await readdir(root)).filter((file) => file.endsWith('.html'));
const documents = new Map();
for (const path of pages) {
  documents.set(path, parseHTML(await readFile(new URL(path, root), 'utf8')).document);
}

function resolve(path, source) {
  return new URL(path, new URL(source, origin));
}

function fileName(url) {
  return decodeURIComponent(url.pathname.slice(origin.pathname.length)) || 'index.html';
}

for (const [path, page] of documents) {
  test(`${path}: document metadata and landmarks are consistent`, () => {
    assert.equal(page.documentElement.lang, 'pt-BR');
    assert.ok(page.title.startsWith('Tecsafe |'));
    assert.equal(page.querySelectorAll('main').length, 1);
    assert.equal(page.querySelectorAll('h1').length, 1);
    const ids = [...page.querySelectorAll('[id]')].map(({ id }) => id);
    assert.equal(new Set(ids).size, ids.length);
    if (path.startsWith('tecsafe_')) return;
    assert.equal(page.querySelector('.skip').getAttribute('href'), '#conteudo');
    assert.equal(page.querySelector('main').getAttribute('tabindex'), '-1');
    assert.equal(page.querySelector('link[rel="manifest"]').getAttribute('href').split('/').at(-1), 'manifest.webmanifest');
    assert.ok(page.querySelector('footer address').textContent.includes('Antônio de Jaboatão, 346'));
  });

  test(`${path}: resources, fragments and contact destinations resolve`, async () => {
    for (const node of page.querySelectorAll('[src], [href]')) {
      const pathValue = node.getAttribute('src') ?? node.getAttribute('href');
      const url = resolve(pathValue, path);
      if (url.protocol === 'tel:') {
        assert.equal(url.href, 'tel:+5511981846322');
        continue;
      }
      if (url.origin !== origin.origin) {
        assert.equal(node.localName, 'a');
        assert.equal(url.href, whatsapp);
        assert.ok(node.getAttribute('rel').split(' ').includes('noopener'));
        continue;
      }
      assert.ok(url.pathname.startsWith(origin.pathname), pathValue);
      const file = fileName(url);
      assert.ok((await stat(new URL(file, root))).isFile(), file);
      if (url.hash) assert.ok(documents.get(file)?.getElementById(url.hash.slice(1)), pathValue);
    }
  });
}

test('every service page and planner option agrees with the service vocabulary', () => {
  const home = documents.get('index.html');
  const quote = documents.get('orcamento.html');
  const choices = [...quote.querySelectorAll('[name="service"]')];
  assert.deepEqual(choices.map((choice) => [choice.value, choice.parentNode.textContent.trim()]), Object.entries(services));
  const anchors = { interfonia: 'interfones' };
  for (const [id, title] of Object.entries(services)) {
    const service = documents.get(id + '.html');
    assert.equal(service.querySelector('h1').textContent, title);
    assert.ok(service.querySelector(`a[href="orcamento.html?servico=${id}"]`));
    assert.ok(home.querySelector(`#${anchors[id] ?? id} a[href="${id}.html"]`));
  }
  for (const [name, vocabulary] of [['property', properties], ['stage', stages]]) {
    const options = [...quote.querySelectorAll(`[name="${name}"] option`)].slice(1);
    assert.deepEqual(options.map((option) => [option.value, option.textContent]), Object.entries(vocabulary));
  }
});

test('the cases present only their existing descriptions and no missing video embeds', () => {
  const home = documents.get('index.html');
  const cases = documents.get('cases.html');
  const originals = [...home.querySelectorAll('#cases .case > p:not(.label)')].map((p) => p.textContent);
  const details = [...cases.querySelectorAll('article > p:not(.label)')].map((p) => p.textContent);
  assert.deepEqual(details, originals);
  assert.equal(cases.querySelector('video, iframe, embed'), null);
});

test('manifest and offline shell cover static resources without fetching 3D on installation', async () => {
  const manifest = JSON.parse(await readFile(new URL('manifest.webmanifest', root), 'utf8'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.display, 'standalone');
  assert.equal(new Set(shell).size, shell.length);
  for (const page of pages) assert.ok(shell.includes(page), page);
  for (const path of shell) assert.ok((await stat(new URL(path, root))).isFile(), path);
  assert.ok(!shell.some((path) => path.includes('camera-model') || path.includes('/vendor/')));
  for (const icon of manifest.icons) {
    const png = await readFile(new URL(icon.src, root));
    const size = Number(icon.sizes.split('x')[0]);
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
    assert.ok(shell.includes(icon.src));
  }
  for (const shortcut of manifest.shortcuts) {
    const url = new URL(shortcut.url, origin);
    assert.ok(shell.includes(fileName(url)));
    if (url.hash) assert.ok(documents.get(fileName(url)).getElementById(url.hash.slice(1)));
  }
});
