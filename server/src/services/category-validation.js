function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function validateCategoryInput(input = {}, { partial = false } = {}) {
  const value = {};

  if (!partial || input.name !== undefined) {
    const name = normalizeText(input.name);
    if (!name) return { error: 'Nome da categoria é obrigatório.', value: null };
    if (name.length > 90) return { error: 'Nome da categoria deve ter no máximo 90 caracteres.', value: null };
    value.name = name;
  }

  if (!partial || input.description !== undefined) {
    const description = normalizeText(input.description);
    if (description.length > 255) return { error: 'Descrição deve ter no máximo 255 caracteres.', value: null };
    value.description = description || null;
  }

  if (!partial || input.serviceFeeRate !== undefined) {
    const rawRate = input.serviceFeeRate;
    if (partial && (rawRate === null || rawRate === '')) {
      value.serviceFeeRate = null;
    } else {
      if ((typeof rawRate !== 'string' && typeof rawRate !== 'number') || !String(rawRate).trim()) {
        return { error: 'Informe uma taxa entre 0 e 100%.', value: null };
      }
      const serviceFeeRate = Number(rawRate);
      if (!Number.isFinite(serviceFeeRate) || serviceFeeRate < 0 || serviceFeeRate > 100) {
        return { error: 'Informe uma taxa entre 0 e 100%.', value: null };
      }
      value.serviceFeeRate = serviceFeeRate;
    }
  }

  if (partial && !Object.keys(value).length) {
    return { error: 'Informe ao menos um campo para atualizar.', value: null };
  }

  return { error: null, value };
}
