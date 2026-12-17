import { useContext, useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Dish } from '../../types/menu'
import { menuCategories } from '../../data/menu'
import { refreshMenu, setMenuDishes, useMenuDishes, useMenuSyncState } from '../../data/menuStore'
import { supabase } from '../../config/supabaseClient'
import { AuthContext } from '../../context/AuthContext'
import { createDishCode, saveRemoteDish, setRemoteDishAvailability } from '../../data/remote/menuRemote'
import AdminSyncStatus from './components/AdminSyncStatus'
import AdminButton from './components/AdminButton'
import AdminModal from './components/AdminModal'
import AdminTable, { type AdminTableColumn } from './components/AdminTable'
import AdminPagination from './components/AdminPagination'
import AdminDishFilterBar from './AdminDishFilterBar'
import AdminDishFormFields from './AdminDishFormFields'
import { adminDishFieldIds, adminDishFormId, parseAdminDishPrice, validateAdminDishForm, type AdminDishFormErrors, type AdminDishFormValues } from './adminDishForm'
import { setAdminDishAvailability, updateAdminDish } from './adminDishState'
import { filterAdminDishes, getPageCount, paginateItems, type AdminDishFilters } from './adminDishFilters'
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
  // El trabajador solo marca platos disponibles o agotados; precios y datos, el gerente.
  const canEdit = useContext(AuthContext)?.role !== 'staff'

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
          {canEdit && <AdminButton aria-label={`Editar ${dish.name}`} onClick={() => startEditing(dish)}>Editar</AdminButton>}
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
      document.getElementById(adminDishFieldIds[firstInvalid])?.focus()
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
        {canEdit && <AdminButton onClick={() => { setForm(initialForm); setEditingDishId(null); setIsModalOpen(true) }}>Nuevo plato</AdminButton>}
      </header>
      {!canEdit && <p className="admin-dishes-role-note">Tu cuenta es de <strong>trabajador</strong>: puedes desactivar un plato cuando se agote y reactivarlo después. Los precios, nombres y platos nuevos los cambia el gerente.</p>}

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

      <AdminDishFilterBar categories={menuCategories} filters={filters} onChange={updateFilter} />

      <AdminTable
        caption={client ? 'Platos de la carta' : 'Platos de demostración'}
        columns={columns}
        getRowKey={(dish) => dish.id}
        rows={visibleDishes}
        emptyMessage="No hay platos que coincidan con estos filtros. Prueba con otra búsqueda o categoría."
      />
      <AdminPagination
        className="admin-dish-pagination"
        label="Paginación de platos"
        onPageChange={setPage}
        page={page}
        pageSize={pageSize}
        totalItems={filteredDishes.length}
      />

      {canEdit && <AdminModal footer={(
        <>
          <AdminButton onClick={closeModal} variant="secondary">Cancelar</AdminButton>
          <AdminButton form={adminDishFormId} type="submit" disabled={saving}>{saving ? 'Guardando…' : editingDishId ? 'Guardar cambios' : 'Guardar plato'}</AdminButton>
        </>
      )} onClose={closeModal} open={isModalOpen} title={editingDishId ? 'Editar plato' : 'Nuevo plato'}>
        <AdminDishFormFields
          categories={menuCategories}
          errors={errors}
          onChange={updateField}
          onSubmit={(event) => { void handleSubmit(event) }}
          saveError={saveError}
          values={form}
        />
      </AdminModal>}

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
