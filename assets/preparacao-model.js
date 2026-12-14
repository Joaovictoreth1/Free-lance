export const storageKey = 'tecsafe.preparacao.v1';

export function normalizeSteps(values, allowed) {
  if (!Array.isArray(values)) return [];
  const selected = new Set(values);
  return allowed.filter((key) => selected.has(key));
}

export function readSteps(raw, allowed) {
  try {
    return normalizeSteps(JSON.parse(raw), allowed);
  } catch {
    return [];
  }
}

export function toggleStep(values, key, checked, allowed) {
  return normalizeSteps(
    checked ? [...values, key] : values.filter((value) => value !== key),
    allowed,
  );
}

export function progressLabel(count, total) {
  if (count === total) return `Preparação concluída: ${total} de ${total} etapas.`;
  return `${count} de ${total} etapas marcadas.`;
}
