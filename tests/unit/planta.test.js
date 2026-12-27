import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cellName, columns, countDevices, createHistory, createPlan, describePlacement, editPlan,
  layouts, redo, remember, rows, shareSummary, summaryLines, undo, zoneAt,
} from '../../assets/planta-model.js';
import { cellFromPoint, gridPoint, sectorPath } from '../../assets/planta-svg.js';

function add(plan, type, x, y, angle = 0) {
  return editPlan(plan, { type: 'add', placement: { type, x, y, angle } });
}

test('the models cover each cell exactly once in each fictitious layout', () => {
  for (const [layout, { zones }] of Object.entries(layouts)) {
    for (let x = 0; x < columns; x++) {
      for (let y = 0; y < rows; y++) {
        const containing = zones.filter((zone) =>
          x >= zone.x && x < zone.x + zone.w && y >= zone.y && y < zone.y + zone.h);
        assert.equal(containing.length, 1, layout + ' ' + cellName(x, y));
        assert.equal(zoneAt(layout, x, y), containing[0]);
      }
    }
  }
  assert.equal(createPlan('not-a-layout').layout, 'pequeno');
  assert.equal(zoneAt('corredor', -1, 0), undefined);
});

test('the cell geometry can round-trip the center of each cell and rejects its frame', () => {
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      assert.deepEqual(cellFromPoint(...gridPoint(x, y)), { x, y });
    }
  }
  for (const [x, y] of [[0, 0], [108, 27], [27, 108], [508, 48], [48, 348], [NaN, 50]]) {
    assert.equal(cellFromPoint(x, y), null);
  }
  assert.equal(cellName(5, 3), 'F4');
});

test('direction turns the illustrative cone about its origin', () => {
  assert.equal(sectorPath(0, 0, 45, 10, 90), 'M 0 0 L 10 0 A 10 10 0 0 1 0 10 Z');
  assert.equal(sectorPath(0, 0, 135, 10, 90), 'M 0 0 L 0 10 A 10 10 0 0 1 -10 0 Z');
  assert.match(sectorPath(10, 20, 270, 5, 60), /^M 10 20 L 7\.5 15\.67 A 5 5/);
});

test('only supported equipment, cells and directions are accepted', () => {
  const plan = createPlan();
  for (const coordinates of [[-1, 0], [0, -1], [6, 0], [0, 4], [0, 1.2]]) {
    assert.match(add(plan, 'camera', ...coordinates).error, /válidos/);
  }
  for (const invalid of ['constructor', 'unknown', '__proto__']) {
    assert.match(add(plan, invalid, 0, 0).error, /válidos/);
  }
  for (const angle of [12, 360, -45, '45', NaN]) {
    assert.match(add(plan, 'camera', 0, 0, angle).error, /válidos/);
  }
  assert.deepEqual(plan.devices, []);
});

test('the inventory is immutable; IDs survive movement and are not reused after removal', () => {
  const seed = createPlan();
  const one = add(seed, 'camera', 1, 1);
  const two = add(one.plan, 'sensor', 2, 0, 90);
  assert.deepEqual(seed.devices, []);
  assert.equal(one.selected, 1);
  assert.equal(two.selected, 2);
  assert.match(add(two.plan, 'interfone', 2, 0).error, /célula/);
  const invalid = editPlan(two.plan, { type: 'move', id: 1, placement: { x: 2, y: 0 } });
  assert.match(invalid.error, /célula/);
  const moved = editPlan(two.plan, { type: 'move', id: 1, placement: { x: 0, angle: 180 } });
  assert.deepEqual(moved.plan.devices[0], { id: 1, type: 'camera', x: 0, y: 1, angle: 180 });
  assert.equal(two.plan.devices[0].x, 1);
  const removed = editPlan(moved.plan, { type: 'remove', id: 1 });
  assert.equal(add(removed.plan, 'interfone', 0, 1, 90).plan.devices.at(-1).angle, 0);
  assert.equal(add(removed.plan, 'interfone', 0, 1).selected, 3);
});

test('the inventory limit matches the screen and clearing preserves the chosen layout', () => {
  let plan = createPlan('corredor');
  for (let i = 0; i < 12; i++) plan = add(plan, 'camera', i % columns, Math.floor(i / columns)).plan;
  assert.match(add(plan, 'sensor', 0, 3).error, /até 12/);
  assert.deepEqual(editPlan(plan, { type: 'clear' }).plan, createPlan('corredor'));
  assert.match(editPlan(plan, { type: 'layout', layout: 'constructor' }).error, /disponível/);
  assert.match(editPlan(plan, { type: 'move', id: 40, placement: {} }).error, /Selecione/);
});

test('undo respects layout and placements; a new change invalidates redo', () => {
  const empty = createHistory();
  const added = remember(empty, add(empty.plan, 'camera', 0, 0).plan);
  const changed = remember(added, editPlan(added.plan, { type: 'layout', layout: 'corredor' }).plan);
  assert.equal(undo(changed).plan, added.plan);
  assert.equal(redo(undo(changed)).plan, changed.plan);
  assert.equal(undo(empty), empty);
  assert.equal(redo(added), added);
  assert.equal(remember(added, added.plan), added);
  const next = remember(undo(changed), add(added.plan, 'sensor', 1, 0).plan);
  assert.deepEqual(next.future, []);
  assert.equal(next.plan.devices.length, 2);
});

test('a no-op layout selection leaves an available redo intact', () => {
  const original = createHistory();
  const changed = remember(original, editPlan(original.plan, { type: 'layout', layout: 'corredor' }).plan);
  const undone = undo(changed);
  const same = editPlan(undone.plan, { type: 'layout', layout: undone.plan.layout }).plan;
  assert.equal(redo(remember(undone, same)).plan, changed.plan);
});

test('history has a bounded size even with repeated edits', () => {
  let history = createHistory();
  for (let i = 0; i < 70; i++) {
    const layout = i % 2 ? 'pequeno' : 'corredor';
    history = remember(history, editPlan(history.plan, { type: 'layout', layout }).plan);
  }
  assert.equal(history.past.length, 30);
  for (let i = 0; i < 30; i++) history = undo(history);
  assert.equal(undo(history), history);
  assert.equal(history.future.length, 30);
});

test('print descriptions include positions while the external summary only includes counts', () => {
  const seed = createPlan('corredor');
  const one = add(seed, 'camera', 1, 2, 225).plan;
  const two = add(one, 'interfone', 2, 0).plan;
  assert.deepEqual(countDevices(two), { camera: 1, sensor: 0, interfone: 1 });
  assert.deepEqual(summaryLines(two), [
    'Câmera 1 · B3 · Recepção · Superior esquerda',
    'Interfone 2 · C1 · Corredor',
  ]);
  assert.equal(describePlacement('pequeno', two.devices[0]), 'Câmera 1 · B3 · Entrada · Superior esquerda');
  const shared = shareSummary(two);
  assert.match(shared, /Câmera: 1\n- Interfone: 1/);
  assert.doesNotMatch(shared, /B3|C1|Recepção|Corredor|Superior|Sensor/);
  assert.equal(shareSummary(seed), '');
});
