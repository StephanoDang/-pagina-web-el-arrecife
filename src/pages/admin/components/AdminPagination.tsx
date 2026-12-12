import AdminButton from './AdminButton'
import { formatPageRange, getPageCount } from '../adminDishFilters'

interface AdminPaginationProps {
  className?: string
  label: string
  onPageChange: (page: number) => void
  page: number
  pageSize: number
  totalItems: number
}

/** Rango visible y botones Anterior/Siguiente; la página se limita al total disponible. */
export default function AdminPagination({ className, label, onPageChange, page, pageSize, totalItems }: AdminPaginationProps) {
  const pageCount = getPageCount(totalItems, pageSize)
  const currentPage = Math.min(page, pageCount)
  return (
    <nav className={className} aria-label={label}>
      <span role="status">{formatPageRange(totalItems, page, pageSize)}</span>
      <div>
        <AdminButton onClick={() => onPageChange(Math.max(1, page - 1))} variant="secondary" disabled={page <= 1}>Anterior</AdminButton>
        <span aria-current="page">Página {currentPage} de {pageCount}</span>
        <AdminButton onClick={() => onPageChange(Math.min(pageCount, page + 1))} variant="secondary" disabled={page >= pageCount}>Siguiente</AdminButton>
      </div>
    </nav>
  )
}
