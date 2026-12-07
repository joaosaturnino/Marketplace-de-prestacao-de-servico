import { ArrowLeft, ArrowRight, ArrowUpDown, Download } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { columnLabels } from '../config/navigation.jsx';
import { StatusBadge } from './DashboardPrimitives.jsx';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const pageSize = 10;

function formatPaymentMethod(value) {
  return {
    PIX: 'PIX',
    CARTAO_CREDITO: 'Cartão de crédito',
    CARTAO_DEBITO: 'Cartão de débito',
    DINHEIRO: 'Dinheiro',
    BOLETO: 'Boleto',
    CONTA_BANCARIA: 'Conta bancária'
  }[value] || value || '-';
}

function formatFeeStatus(value) {
  return {
    NAO_APLICA: 'Não aplica',
    DESCONTADA: 'Descontada',
    PENDENTE: 'Pendente'
  }[value] || value || '-';
}

export function formatCell(column, value) {
  if (column === 'monthly_price' || column === 'monthly_recurring_revenue') return currency.format(value || 0);
  if (column === 'commission_rate') return `${Number(value || 0).toFixed(1)}%`;
  if (column === 'late_fee_rate') return `${Number(value || 0).toFixed(2)}%`;
  if (column === 'billing_due_days') return `${Number(value || 3)} dias`;
  if (column === 'max_services') return value ?? 'Ilimitado';
  if (column === 'max_requests_per_month') return value === null || value === undefined ? 'Solicitações ilimitadas' : `${value} solicitações por mês`;
  if (column === 'gross_volume') return currency.format(value || 0);
  if (column === 'payment_method') return formatPaymentMethod(value);
  if (column === 'provider_fee_status') return formatFeeStatus(value);
  if (column.includes('amount')) return currency.format(value || 0);
  if (column.endsWith('_at') && value) return new Date(value).toLocaleString('pt-BR');
  return value || '-';
}

function compareTableValues(a, b, direction) {
  const modifier = direction === 'asc' ? 1 : -1;
  const firstNumber = Number(a);
  const secondNumber = Number(b);
  if (Number.isFinite(firstNumber) && Number.isFinite(secondNumber)) return (firstNumber - secondNumber) * modifier;

  const firstDate = Date.parse(a);
  const secondDate = Date.parse(b);
  if (Number.isFinite(firstDate) && Number.isFinite(secondDate)) return (firstDate - secondDate) * modifier;

  return String(a ?? '').localeCompare(String(b ?? ''), 'pt-BR', { numeric: true, sensitivity: 'base' }) * modifier;
}

export function exportCsv(filename, rows, columns) {
  const labels = columns.map((column) => columnLabels[column] || column.replaceAll('_', ' '));
  const csvRows = [labels, ...rows.map((row) => columns.map((column) => formatCell(column, row[column])))];
  const csv = csvRows
    .map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function DataTable({ rows, columns }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sort, setSort] = useState({ column: columns[0], direction: 'asc' });
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (!columns.includes(sort.column)) setSort({ column: columns[0], direction: 'asc' });
  }, [columns, sort.column]);

  const visibleRows = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const filteredRows = term
      ? rows.filter((row) => columns.some((column) => String(formatCell(column, row[column])).toLowerCase().includes(term)))
      : rows;
    return [...filteredRows].sort((a, b) => compareTableValues(a[sort.column], b[sort.column], sort.direction));
  }, [rows, columns, searchTerm, sort]);
  const pageCount = Math.max(1, Math.ceil(visibleRows.length / pageSize));
  const pageStart = (currentPage - 1) * pageSize;
  const pageRows = visibleRows.slice(pageStart, pageStart + pageSize);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, pageCount));
  }, [pageCount]);

  function changeSort(column) {
    setCurrentPage(1);
    setSort((current) => ({ column, direction: current.column === column && current.direction === 'asc' ? 'desc' : 'asc' }));
  }

  if (!rows.length) return <div className="empty">Nenhum registro encontrado.</div>;

  return <>
    <div className="table-tools">
      <label>Buscar na tabela<input type="search" value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setCurrentPage(1); }} placeholder="Filtrar registros" /></label>
      <span className="table-summary" role="status" aria-live="polite">{visibleRows.length} de {rows.length} registro(s)</span>
      <button type="button" onClick={() => exportCsv('prestacao-dados.csv', visibleRows, columns)} disabled={!visibleRows.length}><Download size={16} /> Exportar CSV</button>
    </div>
    <div className="table-wrap">
      {visibleRows.length === 0 ? <div className="empty compact">Nenhum registro encontrado para a busca.</div> : <table>
        <thead><tr>{columns.map((column) => <th key={column} aria-sort={sort.column === column ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}><button type="button" onClick={() => changeSort(column)}>{columnLabels[column] || column.replaceAll('_', ' ')}<ArrowUpDown size={14} aria-hidden="true" /></button></th>)}</tr></thead>
        <tbody>{pageRows.map((row, rowIndex) => <tr key={row.id ?? `${pageStart + rowIndex}-${columns.map((column) => row[column]).join('-')}`}>{columns.map((column) => { const content = formatCell(column, row[column]); return <td key={column}>{column.includes('status') ? <StatusBadge value={content} /> : content}</td>; })}</tr>)}</tbody>
      </table>}
    </div>
    {visibleRows.length > pageSize && (
      <nav className="table-pagination" aria-label="Paginação da tabela">
        <span>Registros {pageStart + 1}–{Math.min(pageStart + pageSize, visibleRows.length)} de {visibleRows.length}</span>
        <div className="table-pagination-controls">
          <button type="button" onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} disabled={currentPage === 1}>
            <ArrowLeft size={15} /> Anterior
          </button>
          <span aria-live="polite">Página {currentPage} de {pageCount}</span>
          <button type="button" onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))} disabled={currentPage === pageCount}>
            Próxima <ArrowRight size={15} />
          </button>
        </div>
      </nav>
    )}
  </>;
}
