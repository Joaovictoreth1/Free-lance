const maxDevices = 12;

export const devices = Object.freeze({
  camera: 'Câmera',
  sensor: 'Sensor',
  interfone: 'Interfone',
});

export const directions = Object.freeze({
  0: 'Direita',
  45: 'Inferior direita',
  90: 'Baixo',
  135: 'Inferior esquerda',
  180: 'Esquerda',
  225: 'Superior esquerda',
  270: 'Cima',
  315: 'Superior direita',
});

export const layouts = {
  pequeno: {
    label: 'Exemplo compacto',
    zones: [
      { name: 'Entrada', x: 0, y: 0, w: 2, h: 4 },
      { name: 'Área interna', x: 2, y: 0, w: 4, h: 4 },
    ],
  },
  corredor: {
    label: 'Exemplo com corredor',
    zones: [
      { name: 'Recepção', x: 0, y: 0, w: 2, h: 4 },
      { name: 'Corredor', x: 2, y: 0, w: 4, h: 2 },
      { name: 'Sala', x: 2, y: 2, w: 4, h: 2 },
    ],
  },
};

export const columns = 6;
export const rows = 4;

export function createPlan(layout = 'pequeno') {
  return { layout: Object.hasOwn(layouts, layout) ? layout : 'pequeno', devices: [], next: 1 };
}

export function zoneAt(layout, x, y) {
  return layouts[layout]?.zones.find(({ x: left, y: top, w, h }) =>
    x >= left && x < left + w && y >= top && y < top + h);
}

function validCell(x, y) {
  return Number.isInteger(x) && Number.isInteger(y) &&
    x >= 0 && x < columns && y >= 0 && y < rows;
}

function readPlacement(plan, proposal, except) {
  const { type, x, y, angle } = proposal;
  if (!Object.hasOwn(devices, type) || !validCell(x, y) || !Number.isInteger(angle) ||
      !Object.hasOwn(directions, angle)) return { error: 'Escolha equipamento, posição e direção válidos.' };
  if (plan.devices.some((item) => item.id !== except && item.x === x && item.y === y)) {
    return { error: 'Já existe um equipamento nessa célula.' };
  }
  return { type, x, y, angle: type === 'interfone' ? 0 : angle };
}

export function editPlan(plan, action) {
  switch (action.type) {
    case 'add': {
      if (plan.devices.length >= maxDevices) return { error: 'O exemplo aceita até 12 equipamentos.' };
      const placement = readPlacement(plan, action.placement);
      if (placement.error) return placement;
      return { plan: {
        ...plan,
        devices: [...plan.devices, { id: plan.next, ...placement }],
        next: plan.next + 1,
      }, selected: plan.next };
    }
    case 'move': {
      const original = plan.devices.find((item) => item.id === action.id);
      if (!original) return { error: 'Selecione um equipamento da lista.' };
      const placement = readPlacement(plan, { ...original, ...action.placement, type: original.type }, original.id);
      if (placement.error) return placement;
      if (Object.keys(placement).every((key) => placement[key] === original[key])) return { plan, selected: original.id };
      return { plan: {
        ...plan,
        devices: plan.devices.map((item) => item.id === original.id ? { id: item.id, ...placement } : item),
      }, selected: original.id };
    }
    case 'remove': {
      const list = plan.devices.filter((item) => item.id !== action.id);
      return { plan: list.length === plan.devices.length ? plan : { ...plan, devices: list } };
    }
    case 'layout':
      if (!Object.hasOwn(layouts, action.layout)) return { error: 'Escolha um exemplo disponível.' };
      return { plan: plan.layout === action.layout ? plan : { ...plan, layout: action.layout } };
    case 'clear':
      return { plan: plan.devices.length ? createPlan(plan.layout) : plan };
    default:
      return { error: 'Ação indisponível.' };
  }
}

export function createHistory(plan = createPlan()) {
  return { past: [], plan, future: [] };
}

export function remember(history, plan) {
  if (plan === history.plan) return history;
  return { past: [...history.past.slice(-29), history.plan], plan, future: [] };
}

export function undo(history) {
  const plan = history.past.at(-1);
  if (!plan) return history;
  return {
    past: history.past.slice(0, -1),
    plan,
    future: [history.plan, ...history.future],
  };
}

export function redo(history) {
  const [plan, ...future] = history.future;
  if (!plan) return history;
  return { past: [...history.past, history.plan], plan, future };
}

export function cellName(x, y) {
  return `${String.fromCharCode(65 + x)}${y + 1}`;
}

export function describePlacement(layout, item) {
  const zone = zoneAt(layout, item.x, item.y);
  const direction = item.type === 'interfone' ? '' : ` · ${directions[item.angle]}`;
  return `${devices[item.type]} ${item.id} · ${cellName(item.x, item.y)} · ${zone.name}${direction}`;
}

export function countDevices(plan) {
  const counts = Object.fromEntries(Object.keys(devices).map((type) => [type, 0]));
  for (const { type } of plan.devices) counts[type]++;
  return counts;
}

export function summaryLines(plan) {
  return plan.devices.map((item) => describePlacement(plan.layout, item));
}

export function shareSummary(plan) {
  const counts = countDevices(plan);
  const lines = Object.entries(devices).filter(([type]) => counts[type])
    .map(([type, name]) => `- ${name}: ${counts[type]}`);
  if (!lines.length) return '';
  return [
    'Olá, Tecsafe! Gostaria de conversar sobre estes itens de um esboço ilustrativo:',
    ...lines,
    '',
    'Os números são apenas pontos de partida, não um dimensionamento.',
  ].join('\n');
}
