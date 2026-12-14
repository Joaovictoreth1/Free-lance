import assert from 'node:assert/strict';
import test from 'node:test';
import { guideCount, matchesTopic, searchTokens } from '../../assets/infraestrutura-model.js';

test('guide search splits punctuation and ignores case and accents', () => {
  assert.deepEqual(searchTokens('PROTEÇÃO — rack, quadro'), ['protecao', 'rack', 'quadro']);
  assert.ok(matchesTopic('Fontes com proteção contra surtos', 'fonte, PROTEÇÃO'));
});

test('all prefixes must match whole word starts, not unrelated suffixes', () => {
  assert.ok(matchesTopic('Identificação e documentação de rede', 'rede, docu'));
  assert.ok(!matchesTopic('Identificação e documentação de rede', 'rede, fonte'));
  assert.ok(!matchesTopic('Cabeamento', 'amento'));
  assert.ok(matchesTopic('Racks e quadros', ' — '));
});

test('result count announces empty, singular and plural results', () => {
  assert.match(guideCount(0), /Nenhum/);
  assert.equal(guideCount(1), '1 tópico encontrado.');
  assert.equal(guideCount(3), '3 tópicos encontrados.');
});
