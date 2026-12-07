export function filterRowsByDateRange(rows, { startDate = '', endDate = '' } = {}) {
  if (!startDate && !endDate) return rows;
  return rows.filter((row) => {
    if (!row.created_at) return false;
    const createdDate = String(row.created_at).slice(0, 10);
    return (!startDate || createdDate >= startDate) && (!endDate || createdDate <= endDate);
  });
}
