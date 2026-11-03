function formatCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function escapeCell(value) {
  const normalized = formatCell(value).replace(/"/g, '""');
  return /[;"\r\n]/.test(normalized) ? `"${normalized}"` : normalized;
}

export function buildCsv(rows = [], columns = []) {
  const header = columns.map(escapeCell).join(';');
  const body = rows.map((row) => columns.map((column) => escapeCell(row?.[column])).join(';'));
  return [header, ...body].join('\n');
}
