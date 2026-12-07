function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getAdminDateRangePreset(preset, now = new Date()) {
  const endDate = formatLocalDate(now);
  const start = new Date(now);

  if (preset === 'today') {
    return { startDate: endDate, endDate };
  }
  if (preset === 'last7Days') {
    start.setDate(start.getDate() - 6);
    return { startDate: formatLocalDate(start), endDate };
  }
  if (preset === 'thisMonth') {
    start.setDate(1);
    return { startDate: formatLocalDate(start), endDate };
  }

  throw new RangeError(`Período administrativo desconhecido: ${preset}`);
}

export function filterRowsByDateRange(rows, { startDate = '', endDate = '' } = {}) {
  if (!startDate && !endDate) return rows;
  return rows.filter((row) => {
    if (!row.created_at) return false;
    const createdDate = String(row.created_at).slice(0, 10);
    return (!startDate || createdDate >= startDate) && (!endDate || createdDate <= endDate);
  });
}
