import { cellName, columns, layouts, rows } from './planta-model.js';

const ns = 'http://www.w3.org/2000/svg';
export const cell = 80;
const origin = 28;
const width = origin + columns * cell;
const height = origin + rows * cell;

export function gridPoint(x, y) {
  return [origin + (x + .5) * cell, origin + (y + .5) * cell];
}

export function cellFromPoint(x, y) {
  const col = Math.floor((x - origin) / cell);
  const row = Math.floor((y - origin) / cell);
  if (!Number.isFinite(col) || !Number.isFinite(row) ||
      col < 0 || col >= columns || row < 0 || row >= rows) return null;
  return { x: col, y: row };
}

export function sectorPath(x, y, angle, radius, spread) {
  const endpoint = (degrees) => {
    const radians = degrees * Math.PI / 180;
    return [x + radius * Math.cos(radians), y + radius * Math.sin(radians)]
      .map((value) => Number(value.toFixed(3))).join(' ');
  };
  return `M ${x} ${y} L ${endpoint(angle - spread / 2)} A ${radius} ${radius} 0 0 1 ${endpoint(angle + spread / 2)} Z`;
}

export function renderPlan(svg, plan, active) {
  const doc = svg.ownerDocument;
  function shape(tag, attrs, text) {
    const node = doc.createElementNS(ns, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const clip = shape('clipPath', { id: 'plan-boundary' });
  clip.append(shape('rect', { x: origin, y: origin, width: columns * cell, height: rows * cell }));
  const defs = shape('defs', {});
  defs.append(clip);
  svg.replaceChildren(defs);
  svg.setAttribute('viewBox', `0 0 ${width + 1} ${height + 1}`);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const [cx, cy] = gridPoint(x, y);
      svg.append(shape('rect', {
        x: cx - cell / 2, y: cy - cell / 2, width: cell, height: cell,
        class: 'plan-cell', 'data-cell': cellName(x, y),
      }));
    }
  }

  for (let x = 0; x < columns; x++) {
    const [cx] = gridPoint(x, 0);
    svg.append(shape('text', { x: cx, y: 18, class: 'plan-axis' }, cellName(x, 0).slice(0, 1)));
  }
  for (let y = 0; y < rows; y++) {
    const [, cy] = gridPoint(0, y);
    svg.append(shape('text', { x: 12, y: cy + 4, class: 'plan-axis' }, y + 1));
  }

  for (const [i, zone] of layouts[plan.layout].zones.entries()) {
    const left = origin + zone.x * cell;
    const top = origin + zone.y * cell;
    svg.append(
      shape('rect', {
        x: left, y: top, width: zone.w * cell, height: zone.h * cell,
        class: 'plan-zone', 'data-zone': i,
      }),
      shape('text', { x: left + 8, y: top + 18, class: 'plan-zone-name' }, zone.name),
    );
  }

  const sectors = shape('g', { 'clip-path': 'url(#plan-boundary)' });
  svg.append(sectors);
  for (const item of plan.devices) {
    if (item.type === 'interfone') continue;
    const [x, y] = gridPoint(item.x, item.y);
    const camera = item.type === 'camera';
    sectors.append(shape('path', {
      d: sectorPath(x, y, item.angle, camera ? 104 : 80, camera ? 58 : 100),
      class: `plan-sector plan-${item.type}`,
    }));
  }

  for (const item of plan.devices) {
    const [x, y] = gridPoint(item.x, item.y);
    const className = `plan-marker plan-${item.type}${item.id === active ? ' is-active' : ''}`;
    svg.append(
      shape('circle', { cx: x, cy: y, r: 15, class: className, 'data-marker': item.id }),
      shape('text', { x, y: y + 4, class: 'plan-number' }, item.id),
    );
  }
}

export function eventCell(svg, event) {
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const local = point.matrixTransform(matrix.inverse());
  return cellFromPoint(local.x, local.y);
}
