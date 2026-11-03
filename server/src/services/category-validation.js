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

  if (partial && !Object.keys(value).length) {
    return { error: 'Informe ao menos um campo para atualizar.', value: null };
  }

  return { error: null, value };
}
