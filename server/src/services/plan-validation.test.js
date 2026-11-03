import assert from 'node:assert/strict';
import test from 'node:test';
import { validatePlanCreate, validatePlanPatch } from './plan-validation.js';

test('normaliza um plano de prestador sem perder valores zero', () => {
  const result = validatePlanCreate({
    name: '  Essencial  ',
    description: '  Plano inicial  ',
    targetRole: 'PRESTADOR',
    monthlyPrice: '0',
    commissionRate: '0',
    lateFeeRate: '2,5',
    billingDueDays: '5',
    maxServices: '',
    supportLevel: ''
  });

  assert.equal(result.error, null);
  assert.deepEqual(result.value, {
    name: 'Essencial',
    description: 'Plano inicial',
    targetRole: 'PRESTADOR',
    monthlyPrice: 0,
    commissionRate: 0,
    lateFeeRate: 2.5,
    billingDueDays: 5,
    maxServices: null,
    maxRequestsPerMonth: null,
    supportLevel: 'Padrão',
    isActive: true
  });
});

test('aplica somente limites compatíveis com o público do plano', () => {
  const result = validatePlanCreate({
    name: 'Cliente Plus',
    description: 'Mais solicitações',
    targetRole: 'CLIENTE',
    monthlyPrice: 29.9,
    commissionRate: 20,
    maxServices: 2,
    maxRequestsPerMonth: 15
  });

  assert.equal(result.error, null);
  assert.equal(result.value.commissionRate, 0);
  assert.equal(result.value.maxServices, null);
  assert.equal(result.value.maxRequestsPerMonth, 15);
});

test('rejeita valores comerciais inválidos antes de consultar o banco', () => {
  assert.equal(validatePlanCreate({ name: 'X', description: 'Y', monthlyPrice: 'abc' }).error, 'Mensalidade inválida.');
  assert.equal(validatePlanCreate({ name: 'X', description: 'Y', monthlyPrice: 10, commissionRate: 101 }).error, 'Comissão inválida.');
  assert.equal(validatePlanCreate({ name: 'X', description: 'Y', monthlyPrice: 10, billingDueDays: 1.5 }).error, 'Vencimento do boleto inválido.');
  assert.equal(validatePlanCreate({ name: 'X', description: 'Y', monthlyPrice: 10, maxServices: -1 }).error, 'Limite de serviços inválido.');
});

test('normaliza atualizações parciais e aceita desativação explícita', () => {
  const result = validatePlanPatch({ monthlyPrice: '49,90', lateFeeRate: 0, maxServices: '', isActive: false });
  assert.equal(result.error, null);
  assert.deepEqual(result.value, { monthlyPrice: 49.9, lateFeeRate: 0, maxServices: null, isActive: false });
});

test('limpa regras incompatíveis quando o público do plano muda', () => {
  assert.deepEqual(validatePlanPatch({ targetRole: 'CLIENTE' }).value, {
    targetRole: 'CLIENTE',
    commissionRate: 0,
    maxServices: null
  });
  assert.deepEqual(validatePlanPatch({ targetRole: 'PRESTADOR' }).value, {
    targetRole: 'PRESTADOR',
    maxRequestsPerMonth: null
  });
});

test('rejeita campos vazios ou fora dos limites em atualizações', () => {
  assert.equal(validatePlanPatch({ name: '   ' }).error, 'Nome do plano é obrigatório.');
  assert.equal(validatePlanPatch({ commissionRate: -0.1 }).error, 'Comissão inválida.');
  assert.equal(validatePlanPatch({ billingDueDays: 91 }).error, 'Vencimento do boleto inválido.');
  assert.equal(validatePlanPatch({ isActive: 'talvez' }).error, 'Status do plano inválido.');
});
