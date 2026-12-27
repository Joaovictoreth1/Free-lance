import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCamera, cameraPose, disposeCamera } from '../../assets/camera-model.js';
import { cacheName, cachePrefix, obsoleteCaches, requestPlan } from '../../assets/cache.js';
import { decodePreferences } from '../../assets/preferences.js';
import { maxNote, maxShareLength, prefill, quoteLink, quoteMessage, whatsapp } from '../../assets/quote-model.js';

test('WhatsApp uses the copy fallback only above the encoded URL length limit', () => {
  const size = maxShareLength - new URL('?text=', whatsapp).search.length - whatsapp.length;
  const message = 'a'.repeat(size);
  assert.equal(quoteLink(message).length, maxShareLength);
  assert.equal(new URL(quoteLink(message)).searchParams.get('text'), message);
  assert.equal(quoteLink(message + 'a'), whatsapp);
});

test('the quote orders selected options by the displayed service order and deduplicates them', () => {
  assert.deepEqual(prefill('?servico=interfonia&servico=cftv&servico=cftv&servico=constructor'), ['cftv', 'interfonia']);
  assert.deepEqual(prefill('?servico=toString&servico=__proto__'), []);
  const message = quoteMessage({ services: ['interfonia', 'unknown', 'cftv', 'cftv'] });
  assert.ok(message.endsWith('- CFTV\n- Interfonia e portões'));
  assert.equal(quoteMessage({ services: ['unknown'] }), '');
});

test('enum values become descriptive labels; unsupported values and empty notes are omitted', () => {
  const message = quoteMessage({
    services: ['acesso'],
    property: 'condominio',
    stage: 'modernizacao',
    note: '  Entrada principal.  ',
  });
  assert.ok(message.endsWith('Tipo de imóvel: Condomínio\nEtapa: Modernização\n\nContexto: Entrada principal.'));
  const empty = quoteMessage({ services: ['alarmes'], property: 'constructor', stage: 'toString', note: ' ' });
  assert.ok(empty.endsWith('- Alarmes'));
});

test('WhatsApp preserves punctuation and exact recipient, with a copy fallback for long text', () => {
  const text = quoteMessage({ services: ['cftv'], note: 'Portão & entrada? 50%.' });
  const url = new URL(quoteLink(text));
  assert.equal(url.origin + url.pathname, whatsapp);
  assert.equal(url.searchParams.get('text'), text);
  const long = quoteMessage({ services: ['cftv'], note: 'ç'.repeat(maxNote + 3) });
  assert.ok(long.endsWith('ç'.repeat(maxNote)));
  assert.equal(quoteLink(long), whatsapp);
});

test('the worker leaves optional 3D modules out of the offline asset strategy', () => {
  const scope = 'https://example.test/Free-lance/';
  const url = new URL('assets/camera-model.js', scope).href;
  assert.equal(requestPlan({ method: 'GET', url, mode: 'cors' }, scope), null);
});

test('scope versioning only removes old caches belonging to this installation', () => {
  const scope = 'https://example.test/Free-lance/';
  const current = cacheName(scope);
  const old = cacheName(scope, 'previous');
  const other = cacheName('https://example.test/another/', 'previous');
  assert.equal(cachePrefix(scope), 'tecsafe:https://example.test/Free-lance/:');
  assert.deepEqual(obsoleteCaches([old, current, other, 'app-shell'], scope, current), [old]);
});

test('the worker ignores off-scope, external and non-GET requests', () => {
  const scope = 'https://example.test/Free-lance/';
  for (const url of ['https://example.test/Free-lance-2/index.html', 'https://wa.me/5511981846322']) {
    assert.equal(requestPlan({ method: 'GET', url, mode: 'navigate' }, scope), null);
  }
  assert.equal(requestPlan({ method: 'POST', url: scope, mode: 'navigate' }, scope), null);
  assert.equal(requestPlan({ method: 'GET', url: scope + 'assets/vendor/three.min.js', mode: 'cors' }, scope), null);
});

test('navigation and shell resources use query-free cache keys', () => {
  const scope = 'https://example.test/Free-lance/';
  assert.deepEqual(requestPlan({ method: 'GET', url: scope, mode: 'navigate' }, scope),
    { key: scope + 'index.html', strategy: 'navigation' });
  assert.deepEqual(requestPlan({ method: 'GET', url: scope + 'orcamento.html?servico=cftv', mode: 'navigate' }, scope),
    { key: scope + 'orcamento.html', strategy: 'navigation' });
  assert.deepEqual(requestPlan({ method: 'GET', url: scope + 'assets/site.css?v=2', mode: 'cors' }, scope),
    { key: scope + 'assets/site.css', strategy: 'asset' });
});

test('preference decoding accepts only boolean true and ignores other fields', () => {
  const defaults = { contrast: false, text: false, motion: false };
  for (const raw of ['', 'invalid', 'null', '[]', '{}', '{"text":"true","motion":1}']) {
    assert.deepEqual(decodePreferences(raw), defaults);
  }
  assert.deepEqual(decodePreferences('{"contrast":true,"motion":true,"other":true}'),
    { contrast: true, text: false, motion: true });
});

test('the camera pose changes with pointer and scroll and clamps offscreen motion', () => {
  const bounds = { top: 350, height: 300 };
  assert.deepEqual(cameraPose(bounds, 1000), { yaw: -.65, pitch: -.14 });
  assert.ok(cameraPose(bounds, 1000, 1, 1).yaw > -.65);
  assert.ok(cameraPose(bounds, 1000, 1, 1).pitch > -.14);
  assert.equal(cameraPose({ ...bounds, top: -3000 }, 1000).yaw, cameraPose({ ...bounds, top: -6000 }, 1000).yaw);
  assert.ok(cameraPose({ ...bounds, top: 550 }, 1000).yaw < -.65);
});

test('the camera contains layered geometry and releases each shared material exactly once', () => {
  const camera = buildCamera();
  const meshes = [];
  const materials = new Set();
  camera.traverse((object) => {
    if (!object.isMesh) return;
    meshes.push(object);
    materials.add(object.material);
  });
  assert.ok(meshes.length > 15);
  let geometryDisposals = 0;
  let materialDisposals = 0;
  for (const mesh of meshes) {
    assert.ok(mesh.geometry.attributes.position.count > 8);
    mesh.geometry.addEventListener('dispose', () => geometryDisposals++);
  }
  for (const material of materials) material.addEventListener('dispose', () => materialDisposals++);
  disposeCamera(camera);
  assert.equal(geometryDisposals, meshes.length);
  assert.equal(materialDisposals, materials.size);
});
