export function searchTokens(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

export function matchesTopic(topic, query) {
  const words = searchTokens(topic);
  return searchTokens(query).every((term) => words.some((word) => word.startsWith(term)));
}

export function guideCount(count) {
  if (!count) return 'Nenhum tópico encontrado. Tente outro termo ou limpe o filtro.';
  if (count === 1) return '1 tópico encontrado.';
  return `${count} tópicos encontrados.`;
}
