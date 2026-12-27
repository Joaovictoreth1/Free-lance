import assert from 'node:assert/strict';
import test from 'node:test';
import { setupSummaryCopy } from '../../assets/planta-copy.js';

function harness(writeText) {
  const text = {
    value: '',
    focus() { this.focused = true; },
    select() { this.selected = true; },
  };
  const status = { textContent: '' };
  let click;
  const button = { addEventListener(type, listener) { assert.equal(type, 'click'); click = listener; } };
  const parts = { textarea: text, '[data-plan-copy-status]': status, '[data-plan-copy]': button };
  const review = { open: true, querySelector: (selector) => parts[selector] };
  const copy = setupSummaryCopy(review, { navigator: { clipboard: { writeText } } });
  return { ...copy, text, status, review, click: () => click() };
}

test('copy writes exactly the reviewed summary and skips empty messages', async () => {
  const written = [];
  const copy = harness(async (value) => written.push(value));
  await copy.click();
  copy.update('Câmera: 2');
  await copy.click();
  assert.deepEqual(written, ['Câmera: 2']);
  assert.equal(copy.status.textContent, 'Resumo copiado.');
  copy.update('Sensor: 1');
  assert.equal(copy.status.textContent, '');
});

test('denied clipboard access selects the reviewed text in place', async () => {
  const copy = harness(async () => { throw new Error('denied'); });
  copy.update('Interfone: 1');
  await copy.click();
  assert.equal(copy.text.focused, true);
  assert.equal(copy.text.selected, true);
  assert.match(copy.status.textContent, /selecionado/);
});

test('a pending copy cannot publish a stale status or move focus after editing', async () => {
  let reject;
  const copy = harness(() => new Promise((_, fail) => { reject = fail; }));
  copy.update('Câmera: 1');
  const pending = copy.click();
  copy.update('Sensor: 2');
  reject(new Error('denied'));
  await pending;
  assert.equal(copy.text.value, 'Sensor: 2');
  assert.equal(copy.status.textContent, '');
  assert.equal(copy.text.focused, undefined);
});

test('updating the preview with the same text does not invalidate an in-flight copy', async () => {
  let resolve;
  const copy = harness(() => new Promise(done => { resolve = done; }));
  copy.update('Câmera: 1');
  const pending = copy.click();
  copy.update('Câmera: 1');
  resolve();
  await pending;
  assert.equal(copy.status.textContent, 'Resumo copiado.');
});

test('an older failure cannot replace feedback from a newer successful copy', async () => {
  let reject;
  let calls = 0;
  const copy = harness(() => ++calls === 1
    ? new Promise((_, fail) => { reject = fail; })
    : Promise.resolve());
  copy.update('Câmera: 1');
  const pending = copy.click();
  await copy.click();
  reject(new Error('denied'));
  await pending;
  assert.equal(copy.status.textContent, 'Resumo copiado.');
  assert.equal(copy.text.focused, undefined);
});

test('closing the review while a copy is pending does not steal focus', async () => {
  let reject;
  const copy = harness(() => new Promise((_, fail) => { reject = fail; }));
  copy.update('Câmera: 1');
  const pending = copy.click();
  copy.review.open = false;
  reject(new Error('denied'));
  await pending;
  assert.equal(copy.text.selected, undefined);
  assert.equal(copy.status.textContent, '');
});
