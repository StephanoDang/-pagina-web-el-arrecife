import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Dish } from '../../types/menu'
import { menuCategories } from '../../data/menu'
import { refreshMenu, setMenuDishes, useMenuDishes, useMenuSyncState } from '../../data/menuStore'
import { supabase } from '../../config/supabaseClient'
import { createDishCode, saveRemoteDish, setRemoteDishAvailability } from '../../data/remote/menuRemote'
import AdminSyncStatus from './components/AdminSyncStatus'
import AdminButton from './components/AdminButton'
import AdminModal from './components/AdminModal'
import AdminTable, { type AdminTableColumn } from './components/AdminTable'
import { parseAdminDishPrice, validateAdminDishForm, type AdminDishFormErrors, type AdminDishFormValues } from './adminDishForm'
import { setAdminDishAvailability, updateAdminDish } from './adminDishState'
import { filterAdminDishes, formatPageRange, getPageCount, paginateItems, type AdminDishFilters } from './adminDishFilters'
import './AdminDishManagementPage.css'

const initialForm: AdminDishFormValues = { name: '', categoryId: '', price: '', description: '' }
const priceFormat = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })
const pageSize = 20
const client = supabase

function formatPrice(priceInCents: number) {
  return priceFormat.format(priceInCents / 100)
}

export default function AdminDishManagementPage() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [editingDishId, setEditingDishId] = useState<string | null>(null)
  const [dishPendingDeactivation, setDishPendingDeactivation] = useState<Dish | null>(null)
  const [errors, setErrors] = useState<AdminDishFormErrors>({})
  const dishes = useMenuDishes()
  const [filters, setFilters] = useState<AdminDishFilters>({ query: '', categoryId: 'all', availability: 'all' })
  const [page, setPage] = useState(1)
  const [announcement, setAnnouncement] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const syncState = useMenuSyncState()

  // El administrador ve también los platos desactivados: recargar con su sesión.
  useEffect(() => { void refreshMenu() }, [])
  const filteredDishes = useMemo(() => filterAdminDishes(dishes, filters), [dishes, filters])
  const pageCount = getPageCount(filteredDishes.length, pageSize)
  const visibleDishes = paginateItems(filteredDishes, Math.min(page, pageCount), pageSize)

  // Sin memo: las acciones usan funciones que cambian en cada render.
  const columns: AdminTableColumn<Dish>[] = [
    { key: 'name', header: 'Plato', render: (dish) => <strong>{dish.name}</strong> },
    {
      key: 'category',
      header: 'Categoría',
      render: (dish) => menuCategories.find((category) => category.id === dish.categoryId)?.name ?? 'Sin categoría',
    },
    {
      key: 'price',
      header: 'Precio desde',
      render: (dish) => formatPrice(dish.presentations[0].priceInCents),
    },
    {
      key: 'availability',
      header: 'Disponibilidad',
      render: (dish) => <span className={`admin-dish-status${dish.available ? '' : ' is-unavailable'}`}>{dish.available ? 'Disponible' : 'Desactivado'}</span>,
    },
    {
      key: 'actions',
      header: 'Acciones',
      render: (dish) => (
        <div className="admin-dish-actions">
          <AdminButton aria-label={`Editar ${dish.name}`} onClick={() => startEditing(dish)}>Editar</AdminButton>
          {dish.available
            ? <AdminButton aria-label={`Desactivar ${dish.name}`} onClick={() => setDishPendingDeactivation(dish)} variant="danger">Desactivar</AdminButton>
            : <AdminButton aria-label={`Reactivar ${dish.name}`} onClick={() => restoreDish(dish)}>Reactivar</AdminButton>}
        </div>
      ),
    },
  ]

  function closeModal() {
    if (saving) return
    setIsModalOpen(false)
    setEditingDishId(null)
    setErrors({})
    setSaveError('')
  }

  function updateField(field: keyof AdminDishFormValues, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function updateFilter(field: keyof AdminDishFilters, value: string) {
    setFilters((current) => ({ ...current, [field]: value }))
    setPage(1)
  }

  function startEditing(dish: Dish) {
    setForm({
      name: dish.name,
      categoryId: dish.categoryId,
      price: (dish.presentations[0].priceInCents / 100).toFixed(2),
      description: dish.description,
    })
    setEditingDishId(dish.id)
    setErrors({})
    setIsModalOpen(true)
  }

  async function changeAvailability(dish: Dish, available: boolean) {
    const verb = available ? 'reactivó' : 'desactivó'
    if (!client) {
      setMenuDishes((current) => setAdminDishAvailability(current, dish.id, available))
      setAnnouncement(`${dish.name} se ${verb} en esta vista de demostración.`)
      return
    }
    setAnnouncement(`Guardando ${dish.name}…`)
    const result = await setRemoteDishAvailability(client, dish.id, available)
    if (!result.ok) {
      setAnnouncement(`No se guardó el cambio de ${dish.name}. ${result.error.message}`)
      return
    }
    await refreshMenu()
    setAnnouncement(`${dish.name} se ${verb} en la carta compartida.`)
  }

  function restoreDish(dish: Dish) {
    void changeAvailability(dish, true)
  }

  function confirmDeactivation() {
    if (!dishPendingDeactivation) return
    const dish = dishPendingDeactivation
    setDishPendingDeactivation(null)
    void changeAvailability(dish, false)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const validationErrors = validateAdminDishForm(form, menuCategories)
    setErrors(validationErrors)
    const firstInvalid = (['name', 'categoryId', 'price'] as const).find((field) => validationErrors[field])
    if (firstInvalid) {
      // Llevar el foco al primer campo con error para corregirlo sin buscarlo.
      const ids = { name: 'admin-dish-name', categoryId: 'admin-dish-category', price: 'admin-dish-price' }
      document.getElementById(ids[firstInvalid])?.focus()
      return
    }

    const priceInCents = parseAdminDishPrice(form.price)
    if (priceInCents === null) return

    if (client) {
      // Conectado: el modal se cierra solo cuando el servicio confirma el guardado.
      setSaving(true)
      setSaveError('')
      const result = await saveRemoteDish(client, {
        code: editingDishId ?? createDishCode(form.name),
        create: editingDishId === null,
        name: form.name,
        description: form.description,
        categoryId: form.categoryId,
        priceInCents,
      })
      setSaving(false)
      if (!result.ok) {
        setSaveError(`No se guardó el plato. ${result.error.message}`)
        return
      }
      await refreshMenu()
      setAnnouncement(`${form.name.trim()} se guardó en la carta compartida.`)
      setForm(initialForm)
      setIsModalOpen(false)
      setEditingDishId(null)
      setErrors({})
      return
    }

    if (editingDishId) {
      setMenuDishes((current) => updateAdminDish(current, editingDishId, form, priceInCents))
      setAnnouncement(`${form.name.trim()} se actualizó. Se conservó el identificador del plato.`)
    } else {
      const newDish: Dish = {
        id: crypto.randomUUID(),
        categoryId: form.categoryId,
        name: form.name.trim(),
        description: form.description.trim(),
        available: true,
        presentations: [{ id: 'unica', name: 'Única', priceInCents }],
      }
      setMenuDishes((current) => [...current, newDish])
      setAnnouncement(`${newDish.name} se añadió a esta vista de demostración.`)
    }
    setForm(initialForm)
    closeModal()
  }

  return (
    <section className="admin-dishes-page" aria-labelledby="admin-dishes-title">
      <header className="admin-dishes-heading">
        <div>
          <p className="admin-eyebrow">CONTENIDO · CARTA</p>
          <h2 id="admin-dishes-title">Gestión de platos</h2>
          <p>{client ? 'Administra los platos de la carta compartida. Los cambios se ven en la carta pública de todos los dispositivos.' : 'Administra los platos de la carta. Los cambios se conservan en LocalStorage de este navegador.'}</p>
        </div>
        <AdminButton onClick={() => { setForm(initialForm); setEditingDishId(null); setIsModalOpen(true) }}>Nuevo plato</AdminButton>
      </header>

      {syncState.mode === 'remote' ? (
        <AdminSyncStatus
          status={syncState.status}
          error={syncState.status === 'error' ? 'No se pudo cargar la carta del servicio.' : ''}
          loadedAt={syncState.loadedAt ? new Date(syncState.loadedAt) : null}
          onRetry={() => { void refreshMenu() }}
        />
      ) : (
        <p className="admin-dishes-notice">Los cambios de esta demostración se guardan solo en este navegador y se reflejan en la carta pública al abrirla aquí.</p>
      )}
      {announcement && <p className="admin-dishes-announcement" role="status">{announcement}</p>}

      <div className="admin-dish-filters" aria-label="Filtros de platos">
        <div className="admin-dish-filter">
          <label htmlFor="admin-dish-search">Buscar platos</label>
          <input id="admin-dish-search" type="search" value={filters.query} onChange={(event) => updateFilter('query', event.target.value)} placeholder="Nombre o descripción" />
        </div>
        <div className="admin-dish-filter">
          <label htmlFor="admin-dish-category-filter">Categoría</label>
          <select id="admin-dish-category-filter" value={filters.categoryId} onChange={(event) => updateFilter('categoryId', event.target.value)}>
            <option value="all">Todas las categorías</option>
            {menuCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </div>
        <div className="admin-dish-filter">
          <label htmlFor="admin-dish-availability-filter">Disponibilidad</label>
          <select id="admin-dish-availability-filter" value={filters.availability} onChange={(event) => updateFilter('availability', event.target.value)}>
            <option value="all">Todas</option><option value="available">Disponibles</option><option value="unavailable">Desactivados</option>
          </select>
        </div>
      </div>

      <AdminTable
        caption={client ? 'Platos de la carta' : 'Platos de demostración'}
        columns={columns}
        getRowKey={(dish) => dish.id}
        rows={visibleDishes}
        emptyMessage="No hay platos que coincidan con estos filtros. Prueba con otra búsqueda o categoría."
      />
      <nav className="admin-dish-pagination" aria-label="Paginación de platos">
        <span role="status">{formatPageRange(filteredDishes.length, page, pageSize)}</span>
        <div>
          <AdminButton onClick={() => setPage((current) => Math.max(1, current - 1))} variant="secondary" disabled={page <= 1}>Anterior</AdminButton>
          <span aria-current="page">Página {Math.min(page, pageCount)} de {pageCount}</span>
          <AdminButton onClick={() => setPage((current) => Math.min(pageCount, current + 1))} variant="secondary" disabled={page >= pageCount}>Siguiente</AdminButton>
        </div>
      </nav>

      <AdminModal footer={(
        <>
          <AdminButton onClick={closeModal} variant="secondary">Cancelar</AdminButton>
          <AdminButton form="admin-dish-form" type="submit" disabled={saving}>{saving ? 'Guardando…' : editingDishId ? 'Guardar cambios' : 'Guardar plato'}</AdminButton>
        </>
      )} onClose={closeModal} open={isModalOpen} title={editingDishId ? 'Editar plato' : 'Nuevo plato'}>
        <form className="admin-dish-form" id="admin-dish-form" noValidate onSubmit={(event) => { void handleSubmit(event) }}>
          {saveError && <p className="admin-dish-field-error" role="alert">{saveError}</p>}
          <div className="admin-dish-field">
            <label htmlFor="admin-dish-name">Nombre del plato <span aria-hidden="true">*</span></label>
            <input aria-describedby={errors.name ? 'admin-dish-name-error' : undefined} aria-invalid={Boolean(errors.name)} autoComplete="off" id="admin-dish-name" maxLength={80} onChange={(event) => updateField('name', event.target.value)} required value={form.name} />
            {errors.name && <p className="admin-dish-field-error" id="admin-dish-name-error" role="alert">{errors.name}</p>}
          </div>

          <div className="admin-dish-field">
            <label htmlFor="admin-dish-category">Categoría <span aria-hidden="true">*</span></label>
            <select aria-describedby={errors.categoryId ? 'admin-dish-category-error' : undefined} aria-invalid={Boolean(errors.categoryId)} id="admin-dish-category" onChange={(event) => updateField('categoryId', event.target.value)} required value={form.categoryId}>
              <option value="">Selecciona una categoría</option>
              {menuCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            {errors.categoryId && <p className="admin-dish-field-error" id="admin-dish-category-error" role="alert">{errors.categoryId}</p>}
          </div>

          <div className="admin-dish-field">
            <label htmlFor="admin-dish-price">Precio de la primera presentación (S/) <span aria-hidden="true">*</span></label>
            <input aria-describedby={errors.price ? 'admin-dish-price-error' : 'admin-dish-price-hint'} aria-invalid={Boolean(errors.price)} id="admin-dish-price" inputMode="decimal" onChange={(event) => updateField('price', event.target.value)} placeholder="0.00" required value={form.price} />
            {errors.price
              ? <p className="admin-dish-field-error" id="admin-dish-price-error" role="alert">{errors.price}</p>
              : <p className="admin-dish-field-hint" id="admin-dish-price-hint">Usa hasta dos decimales. También puedes escribir coma decimal. Las demás presentaciones se conservan.</p>}
          </div>

          <div className="admin-dish-field">
            <label htmlFor="admin-dish-description">Descripción <span>(opcional)</span></label>
            <textarea id="admin-dish-description" maxLength={240} onChange={(event) => updateField('description', event.target.value)} rows={3} value={form.description} />
          </div>
        </form>
      </AdminModal>

      <AdminModal
        footer={(
          <>
            <AdminButton onClick={() => setDishPendingDeactivation(null)} variant="secondary">Cancelar</AdminButton>
            <AdminButton onClick={confirmDeactivation} variant="danger">Desactivar plato</AdminButton>
          </>
        )}
        onClose={() => setDishPendingDeactivation(null)}
        open={dishPendingDeactivation !== null}
        title="Confirmar desactivación"
      >
        <p className="admin-dish-confirmation">¿Quieres desactivar <strong>{dishPendingDeactivation?.name}</strong>? No aparecerá como disponible y podrás reactivarlo después.</p>
      </AdminModal>
    </section>
  )
}
