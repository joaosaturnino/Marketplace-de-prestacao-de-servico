import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCsv } from './reporting.mjs';

test('gera CSV com ordem de colunas estável', () => {
  assert.equal(buildCsv([{ name: 'Ana', amount: 10 }], ['name', 'amount']), 'name;amount\nAna;10');
});

test('protege separadores, aspas e quebras de linha no CSV', () => {
  assert.equal(buildCsv([{ description: 'A; "B"\nC' }], ['description']), 'description\n"A; ""B""\nC"');
});
