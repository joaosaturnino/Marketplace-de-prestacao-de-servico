export function uniqueById(rows) {
  return Array.from(new Map(rows.map((row) => [row.id, row])).values());
}
