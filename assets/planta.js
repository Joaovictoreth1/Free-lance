import {
  cellName, columns, createHistory, devices, directions, editPlan,
  layouts, redo, remember, rows, shareSummary, summaryLines, undo,
} from './planta-model.js';
import { eventCell, renderPlan } from './planta-svg.js';
import { quoteLink, whatsapp } from './quote-model.js';
import { setupSummaryCopy } from './planta-copy.js';

export function setupPlanner(root = document.querySelector('[data-plan]'), browser = window) {
  if (!root) return;
  const doc = root.ownerDocument;
  const get = (selector) => root.querySelector(selector);
  const layout = get('#plan-layout');
  const type = get('#plan-device');
  const position = get('#plan-cell');
  const angle = get('#plan-angle');
  const map = get('[data-plan-map]');
  const status = get('[data-plan-status]');
  const list = get('[data-plan-list]');
  const edit = get('#plan-edit');
  const editCell = get('#edit-cell');
  const editAngle = get('#edit-angle');
  const undoButton = get('[data-plan-undo]');
  const redoButton = get('[data-plan-redo]');
  const reset = get('[data-plan-reset]');
  const share = get('[data-plan-share]');
  const review = get('[data-plan-review]');
  const link = get('[data-plan-whatsapp]');
  const printList = get('[data-plan-print-list]');
  const copy = setupSummaryCopy(review, browser);
  let state = createHistory();
  let selected;

  function fill(select, options) {
    for (const [value, name] of options) {
      const option = doc.createElement('option');
      option.value = value;
      option.textContent = name;
      select.append(option);
    }
  }

  const cells = Array.from({ length: rows * columns }, (_, i) => {
    const x = i % columns;
    const y = Math.floor(i / columns);
    return [`${x},${y}`, cellName(x, y)];
  });
  fill(layout, Object.entries(layouts).map(([id, value]) => [id, value.label]));
  fill(type, Object.entries(devices));
  fill(position, cells);
  fill(editCell, cells);
  fill(angle, Object.entries(directions));
  fill(editAngle, Object.entries(directions));

  function render() {
    const { plan } = state;
    const chosen = plan.devices.find(({ id }) => id === selected);
    if (!chosen) selected = undefined;
    layout.value = plan.layout;
    undoButton.disabled = !state.past.length;
    redoButton.disabled = !state.future.length;
    edit.hidden = !chosen;
    if (chosen) {
      get('[data-plan-edit-title]').textContent = `Editar ${devices[chosen.type]} ${chosen.id}`;
      editCell.value = `${chosen.x},${chosen.y}`;
      editAngle.value = chosen.angle;
      editAngle.disabled = chosen.type === 'interfone';
    }

    renderPlan(map, plan, selected);
    list.replaceChildren();
    printList.replaceChildren();
    const descriptions = summaryLines(plan);
    for (const [i, item] of plan.devices.entries()) {
      const row = doc.createElement('li');
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'button';
      button.dataset.selectDevice = item.id;
      button.textContent = descriptions[i];
      button.setAttribute('aria-pressed', String(item.id === selected));
      row.append(button);
      list.append(row);

      const printRow = doc.createElement('li');
      printRow.textContent = descriptions[i];
      printList.append(printRow);
    }

    const count = plan.devices.length;
    get('[data-plan-count]').textContent = count
      ? `${count} de 12 posições usadas.` : 'Nenhum equipamento no exemplo.';
    get('[data-plan-print-layout]').textContent = layouts[plan.layout].label;
    reset.hidden = !count;
    share.hidden = !count;
    review.hidden = !count;
    const message = shareSummary(plan);
    copy.update(message);
    link.href = message ? quoteLink(message) : whatsapp;
    if (!count) review.open = false;
  }

  function apply(action, message) {
    const result = editPlan(state.plan, action);
    if (result.error) {
      status.textContent = result.error;
      return false;
    }
    state = remember(state, result.plan);
    if (result.selected !== undefined) selected = result.selected;
    render();
    status.textContent = message;
    return true;
  }

  function readPosition(select) {
    const [x, y] = select.value.split(',').map(Number);
    return { x, y };
  }

  function selectDevice(id) {
    selected = id;
    render();
    editCell.focus();
    status.textContent = 'Equipamento selecionado para edição.';
  }

  layout.addEventListener('change', () => apply({ type: 'layout', layout: layout.value }, 'Exemplo alterado.'));
  type.addEventListener('change', () => { angle.disabled = type.value === 'interfone'; });

  get('#plan-add').addEventListener('submit', (event) => {
    event.preventDefault();
    const placement = { ...readPosition(position), type: type.value, angle: Number(angle.value) };
    apply({ type: 'add', placement }, 'Equipamento adicionado.');
  });

  map.addEventListener('click', (event) => {
    const point = eventCell(map, event);
    if (!point) return;
    const occupied = state.plan.devices.find(({ x, y }) => x === point.x && y === point.y);
    if (occupied) {
      selectDevice(occupied.id);
      return;
    }
    position.value = `${point.x},${point.y}`;
    status.textContent = `Célula ${cellName(point.x, point.y)} selecionada.`;
  });

  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-select-device]');
    if (button) selectDevice(Number(button.dataset.selectDevice));
  });

  edit.addEventListener('submit', (event) => {
    event.preventDefault();
    const placement = { ...readPosition(editCell), angle: Number(editAngle.value) };
    apply({ type: 'move', id: selected, placement }, 'Posição atualizada.');
  });

  get('[data-plan-remove]').addEventListener('click', () => {
    if (apply({ type: 'remove', id: selected }, 'Equipamento removido.')) position.focus();
  });

  function restore(direction, alternate, transition, message) {
    direction.addEventListener('click', () => {
      state = transition(state);
      render();
      status.textContent = message;
      if (direction.disabled) alternate.focus();
    });
  }
  restore(undoButton, redoButton, undo, 'Última alteração desfeita.');
  restore(redoButton, undoButton, redo, 'Alteração refeita.');

  get('[data-plan-clear]').addEventListener('click', () => {
    if (!apply({ type: 'clear' }, 'Exemplo limpo.')) return;
    reset.open = false;
    position.focus();
  });
  get('[data-plan-print]').addEventListener('click', () => browser.print());

  render();
  root.hidden = false;
}

if (typeof document !== 'undefined') setupPlanner();
