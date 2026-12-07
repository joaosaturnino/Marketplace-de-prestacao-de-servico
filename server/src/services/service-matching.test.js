import assert from 'node:assert/strict';
import test from 'node:test';
import { areServiceTitlesSimilar, serviceTitleSimilarity } from './service-matching.js';

test('normalizes accents, case, punctuation, and spaces before comparing titles', () => {
  assert.equal(serviceTitleSimilarity('  Manutenção Elétrica! ', 'manutencao eletrica'), 1);
});

test('matches similar titles at the configured threshold but rejects unrelated names', () => {
  assert.equal(serviceTitleSimilarity('Limpeza residencial', 'Limpeza residencial profunda'), 0.8);
  assert.equal(areServiceTitlesSimilar('Limpeza residencial', 'Limpeza residencial profunda'), true);
  assert.equal(areServiceTitlesSimilar('Limpeza residencial', 'Limpeza residencial profunda', 0.81), false);
  assert.equal(areServiceTitlesSimilar('Limpeza residencial', 'Instalação elétrica'), false);
  assert.equal(areServiceTitlesSimilar('Pintura de parede', 'Pintura de teto'), false);
});

test('does not consider blank titles similar', () => {
  assert.equal(areServiceTitlesSimilar('', ''), false);
});
