import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';

export function PaginatedList({
  items,
  renderItem,
  className,
  pageSize = 8,
  emptyContent = null,
  label = 'Paginação da lista',
  initialPage = 'first'
}) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const startIndex = (currentPage - 1) * pageSize;
  const currentItems = items.slice(startIndex, startIndex + pageSize);

  useEffect(() => {
    setPage(initialPage === 'last' ? pageCount : 1);
  }, [initialPage, items, pageCount]);

  return (
    <>
      <div className={className}>
        {items.length
          ? currentItems.map((item, index) => renderItem(item, startIndex + index))
          : emptyContent}
      </div>
      {items.length > pageSize && (
        <nav className="list-pagination" aria-label={label}>
          <span>Itens {startIndex + 1}–{Math.min(startIndex + pageSize, items.length)} de {items.length}</span>
          <div className="table-pagination-controls">
            <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1}>
              <ChevronLeft size={15} /> Anterior
            </button>
            <span aria-live="polite">Página {currentPage} de {pageCount}</span>
            <button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={currentPage === pageCount}>
              Próxima <ChevronRight size={15} />
            </button>
          </div>
        </nav>
      )}
    </>
  );
}
