import assert from 'node:assert/strict';
import test from 'node:test';
import { isMobileAuthSubmittable } from './auth-validation.mjs';

test('login exige email válido e senha mínima', () => {
  assert.equal(isMobileAuthSubmittable({ mode: 'login', email: 'pessoa@teste.com', password: '12345678' }), true);
  assert.equal(isMobileAuthSubmittable({ mode: 'login', email: 'invalido', password: '12345678' }), false);
});

test('cadastro exige senha forte e bloqueia durante envio', () => {
  assert.equal(isMobileAuthSubmittable({ mode: 'register', email: 'pessoa@teste.com', password: 'Senha123' }), false);
  assert.equal(isMobileAuthSubmittable({ mode: 'register', email: 'pessoa@teste.com', password: 'Senha123', acceptedLegalTerms: true }), true);
  assert.equal(isMobileAuthSubmittable({ mode: 'register', email: 'pessoa@teste.com', password: 'senha123' }), false);
  assert.equal(isMobileAuthSubmittable({ mode: 'register', email: 'pessoa@teste.com', password: 'Senha123', acceptedLegalTerms: true, loading: true }), false);
});
