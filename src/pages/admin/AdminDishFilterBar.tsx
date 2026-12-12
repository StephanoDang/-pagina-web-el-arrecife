import type { MenuCategory } from '../../types/menu'
import type { AdminDishFilters } from './adminDishFilters'

interface AdminDishFilterBarProps {
  categories: readonly MenuCategory[]
  filters: AdminDishFilters
  onChange: (field: keyof AdminDishFilters, value: string) => void
}

/** Búsqueda por texto y filtros de categoría y disponibilidad de la lista de platos. */
export default function AdminDishFilterBar({ categories, filters, onChange }: AdminDishFilterBarProps) {
  return (
    <div className="admin-dish-filters" aria-label="Filtros de platos">
      <div className="admin-dish-filter">
        <label htmlFor="admin-dish-search">Buscar platos</label>
        <input id="admin-dish-search" type="search" value={filters.query} onChange={(event) => onChange('query', event.target.value)} placeholder="Nombre o descripción" />
      </div>
      <div className="admin-dish-filter">
        <label htmlFor="admin-dish-category-filter">Categoría</label>
        <select id="admin-dish-category-filter" value={filters.categoryId} onChange={(event) => onChange('categoryId', event.target.value)}>
          <option value="all">Todas las categorías</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </div>
      <div className="admin-dish-filter">
        <label htmlFor="admin-dish-availability-filter">Disponibilidad</label>
        <select id="admin-dish-availability-filter" value={filters.availability} onChange={(event) => onChange('availability', event.target.value)}>
          <option value="all">Todas</option><option value="available">Disponibles</option><option value="unavailable">Desactivados</option>
        </select>
      </div>
    </div>
  )
}
