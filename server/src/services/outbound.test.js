import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveNotificationCategory } from './notification-category.js';

test('classifica comunicações financeiras pela tela de destino', () => {
  assert.equal(resolveNotificationCategory('finance'), 'billing');
  assert.equal(resolveNotificationCategory('withdrawals'), 'billing');
  assert.equal(resolveNotificationCategory('plans'), 'billing');
});

test('mantém avisos de segurança como comunicações essenciais', () => {
  assert.equal(resolveNotificationCategory('security'), 'system');
  assert.equal(resolveNotificationCategory('audit'), 'system');
});

test('aceita categoria explícita e usa serviços como padrão', () => {
  assert.equal(resolveNotificationCategory('requests'), 'service');
  assert.equal(resolveNotificationCategory(null, 'marketing'), 'marketing');
});
