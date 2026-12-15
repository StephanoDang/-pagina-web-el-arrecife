import { useMemo, useState, type FormEvent } from 'react'
import { supabase } from '../../config/supabaseClient'
import { createEventImagePath, eventStatusLabels, formatEventRange, getEventStatus, sortAdminEvents } from '../../data/events'
import { prepareEventImage } from '../../data/eventImage'
import {
  buildPromotionRow,
  formatPromotionPrice,
  promotionDescriptionMaxLength,
  promotionTitleMaxLength,
  promotionToFormValues,
  validateAdminPromotionForm,
  type AdminPromotionFormErrors,
  type AdminPromotionFormValues,
  type Promotion,
} from '../../data/promotions'
import {
  deleteRemotePromotion,
  fetchAdminPromotions,
  promotionImageUrl,
  removePromotionImages,
  saveRemotePromotion,
  uploadPromotionImage,
} from '../../data/remote/promotionRemote'
import { getRestaurantClock } from '../../data/reservationValidation'
import { useRemoteCollection } from './useRemoteCollection'
import AdminButton from './components/AdminButton'
import AdminModal from './components/AdminModal'
import AdminSyncStatus from './components/AdminSyncStatus'
import AdminTable, { type AdminTableColumn } from './components/AdminTable'
import './AdminDishManagementPage.css'
import './AdminEventManagementPage.css'

const client = supabase
const loadPromotions = client ? () => fetchAdminPromotions(client) : null
const noPromotions: Promotion[] = []
const formId = 'admin-promotion-form'

function emptyForm(today: string): AdminPromotionFormValues {
  return { title: '', description: '', price: '', startsOn: today, endsOn: today, active: true }
}

function imageUrl(promotion: Promotion) {
  return client ? promotionImageUrl(client, promotion.imagePath) : ''
}

/** Panel: crear, editar, ocultar y eliminar promociones. Funciona igual que eventos. */
export default function AdminPromotionManagementPage() {
  const collection = useRemoteCollection(loadPromotions, noPromotions)
  const { items, setItems, connected, fetchNow } = collection
  const today = getRestaurantClock().date
  const promotions = useMemo(() => sortAdminEvents(items, today), [items, today])

  const [editing, setEditing] = useState<Promotion | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<AdminPromotionFormValues>(() => emptyForm(today))
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [errors, setErrors] = useState<AdminPromotionFormErrors>({})
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [pendingDelete, setPendingDelete] = useState<Promotion | null>(null)

  // Vista previa del archivo elegido: la URL temporal se libera al cambiarla.
  function showPreview(url: string) {
    setPreview((current) => {
      if (current.startsWith('blob:')) URL.revokeObjectURL(current)
      return url
    })
  }

  function chooseImage(file: File | null) {
    setImageFile(file)
    showPreview(file ? URL.createObjectURL(file) : (editing ? imageUrl(editing) : ''))
    setErrors((current) => ({ ...current, image: undefined }))
  }

  function openForm(promotion: Promotion | null) {
    setEditing(promotion)
    setForm(promotion ? promotionToFormValues(promotion) : emptyForm(today))
    setImageFile(null)
    showPreview(promotion ? imageUrl(promotion) : '')
    setErrors({})
    setSaveError('')
    setFormOpen(true)
  }

  function closeForm() {
    if (saving) return
    setFormOpen(false)
    setImageFile(null)
    showPreview('')
  }

  function updateField<K extends keyof AdminPromotionFormValues>(field: K, value: AdminPromotionFormValues[K]) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleSubmit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault()
    if (!client || saving) return
    const nextErrors = validateAdminPromotionForm(form, Boolean(editing) || Boolean(imageFile), imageFile)
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return

    setSaving(true)
    setSaveError('')
    let imagePath = editing?.imagePath ?? ''
    let uploadedPath: string | null = null
    try {
      if (imageFile) {
        const prepared = await prepareEventImage(imageFile)
        uploadedPath = createEventImagePath(prepared.extension, today, crypto.randomUUID())
        const upload = await uploadPromotionImage(client, uploadedPath, prepared.blob)
        if (!upload.ok) {
          setSaveError(`No se pudo subir la imagen. ${upload.error.message}`)
          return
        }
        imagePath = uploadedPath
      }
      const result = await saveRemotePromotion(client, editing?.id ?? null, buildPromotionRow(form, imagePath))
      if (!result.ok) {
        if (uploadedPath) await removePromotionImages(client, [uploadedPath])
        setSaveError(result.error.message)
        if (result.error.kind === 'conflict') await fetchNow()
        return
      }
      // La imagen anterior ya no se usa.
      if (editing && uploadedPath && editing.imagePath !== uploadedPath) await removePromotionImages(client, [editing.imagePath])
      setItems((current) => editing
        ? current.map((item) => (item.id === result.data.id ? result.data : item))
        : [result.data, ...current])
      setMessage(`Promoción «${result.data.title}» guardada.`)
      setFormOpen(false)
      setImageFile(null)
      showPreview('')
    } catch (error) {
      if (uploadedPath) await removePromotionImages(client, [uploadedPath])
      setSaveError(error instanceof Error ? error.message.replace('un afiche', 'una imagen') : 'No se pudo guardar la promoción.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(promotion: Promotion) {
    if (!client) return
    setPendingId(promotion.id)
    setMessage('')
    const result = await saveRemotePromotion(client, promotion.id, { active: !promotion.active })
    if (result.ok) {
      setItems((current) => current.map((item) => (item.id === promotion.id ? result.data : item)))
      setMessage(`Promoción «${promotion.title}»: ${result.data.active ? 'se muestra en la web en sus fechas' : 'oculta'}.`)
    } else {
      setMessage(`Promoción «${promotion.title}»: ${result.error.message}`)
      if (result.error.kind === 'conflict') await fetchNow()
    }
    setPendingId(null)
  }

  async function confirmDelete() {
    if (!client || !pendingDelete) return
    const promotion = pendingDelete
    setPendingDelete(null)
    setPendingId(promotion.id)
    const result = await deleteRemotePromotion(client, promotion)
    if (result.ok) {
      setItems((current) => current.filter((item) => item.id !== promotion.id))
      setMessage(`Promoción «${promotion.title}» eliminada.`)
    } else {
      setMessage(`Promoción «${promotion.title}»: ${result.error.message}`)
    }
    setPendingId(null)
  }

  const columns: AdminTableColumn<Promotion>[] = [
    { key: 'image', header: 'Imagen', render: (promotion) => (
      <img className="admin-event-thumb" src={imageUrl(promotion)} alt="" width="56" height="70" loading="lazy" />
    ) },
    { key: 'title', header: 'Promoción', render: (promotion) => (
      <><strong>{promotion.title}</strong>{promotion.description && <><br /><small className="admin-event-description">{promotion.description}</small></>}</>
    ) },
    { key: 'price', header: 'Precio', render: (promotion) => (promotion.priceInCents === null ? '—' : formatPromotionPrice(promotion.priceInCents)) },
    { key: 'dates', header: 'Fechas', render: (promotion) => formatEventRange(promotion) },
    { key: 'status', header: 'Estado', render: (promotion) => {
      const status = getEventStatus(promotion, today)
      return <span className={`admin-event-status is-${status}`}>{eventStatusLabels[status]}</span>
    } },
    { key: 'actions', header: 'Acciones', render: (promotion) => (
      <div className="admin-event-actions">
        <AdminButton aria-label={`Editar ${promotion.title}`} disabled={pendingId === promotion.id} onClick={() => openForm(promotion)}>Editar</AdminButton>
        <AdminButton aria-label={`${promotion.active ? 'Ocultar' : 'Mostrar'} ${promotion.title}`} disabled={pendingId === promotion.id} variant="secondary" onClick={() => { void toggleActive(promotion) }}>
          {promotion.active ? 'Ocultar' : 'Mostrar'}
        </AdminButton>
        <AdminButton aria-label={`Eliminar ${promotion.title}`} disabled={pendingId === promotion.id} variant="secondary" onClick={() => setPendingDelete(promotion)}>Eliminar</AdminButton>
      </div>
    ) },
  ]

  const visibleCount = promotions.filter((promotion) => getEventStatus(promotion, today) === 'visible').length

  return (
    <section className="admin-events-page" aria-labelledby="admin-promotions-title">
      <header className="admin-events-heading">
        <div>
          <p className="admin-eyebrow">CONTENIDO · PROMOCIONES</p>
          <h2 id="admin-promotions-title">Promociones</h2>
          <p>Las promociones vigentes se muestran en la página «Promociones» y en una franja de la página de inicio.</p>
        </div>
        <AdminButton disabled={!connected} onClick={() => openForm(null)}>Nueva promoción</AdminButton>
      </header>

      {connected ? (
        <AdminSyncStatus status={collection.status} error={collection.error} loadedAt={collection.loadedAt} onRetry={collection.refresh} message={message} />
      ) : (
        <p className="admin-events-notice">Sin servicio conectado: las promociones se guardan en Supabase, así que aquí no se pueden crear.</p>
      )}

      {connected && (
        <p className="admin-events-current" role="status">
          {visibleCount === 0 && 'Hoy no se muestra ninguna promoción en la web.'}
          {visibleCount === 1 && 'Hoy se muestra 1 promoción en la web.'}
          {visibleCount > 1 && `Hoy se muestran ${visibleCount} promociones en la web.`}
        </p>
      )}

      <AdminTable
        caption="Promociones creadas"
        columns={columns}
        emptyMessage="Aún no hay promociones. Crea una con «Nueva promoción»."
        getRowKey={(promotion) => promotion.id}
        rows={promotions}
      />

      <AdminModal
        open={formOpen}
        title={editing ? 'Editar promoción' : 'Nueva promoción'}
        onClose={closeForm}
        footer={(
          <>
            <AdminButton disabled={saving} onClick={closeForm} variant="secondary">Cancelar</AdminButton>
            <AdminButton disabled={saving} form={formId} type="submit">{saving ? 'Guardando…' : 'Guardar promoción'}</AdminButton>
          </>
        )}
      >
        <form className="admin-dish-form" id={formId} noValidate onSubmit={(event) => { void handleSubmit(event) }}>
          {saveError && <p className="admin-dish-field-error" role="alert">{saveError}</p>}

          <div className="admin-dish-field">
            <label htmlFor="admin-promotion-image">Imagen <span aria-hidden="true">*</span></label>
            {preview && <img className="admin-event-preview" src={preview} alt="Vista previa de la imagen" />}
            <input accept="image/jpeg,image/png,image/webp" aria-describedby={errors.image ? 'admin-promotion-image-error' : 'admin-promotion-image-hint'}
              aria-invalid={Boolean(errors.image)} id="admin-promotion-image" type="file"
              onChange={(event) => chooseImage(event.target.files?.[0] ?? null)} />
            {errors.image
              ? <p className="admin-dish-field-error" id="admin-promotion-image-error" role="alert">{errors.image}</p>
              : <p className="admin-dish-field-hint" id="admin-promotion-image-hint">JPG, PNG o WebP. Se ve completa, en cualquier proporción.{editing && ' Elige otro archivo solo si quieres cambiarla.'}</p>}
          </div>

          <div className="admin-dish-field">
            <label htmlFor="admin-promotion-title">Nombre de la promoción <span aria-hidden="true">*</span></label>
            <input aria-describedby={errors.title ? 'admin-promotion-title-error' : undefined} aria-invalid={Boolean(errors.title)} autoComplete="off"
              id="admin-promotion-title" maxLength={promotionTitleMaxLength} required value={form.title} onChange={(event) => updateField('title', event.target.value)} />
            {errors.title && <p className="admin-dish-field-error" id="admin-promotion-title-error" role="alert">{errors.title}</p>}
          </div>

          <div className="admin-dish-field">
            <label htmlFor="admin-promotion-description">Texto corto <span>(opcional)</span></label>
            <textarea aria-describedby={errors.description ? 'admin-promotion-description-error' : undefined} aria-invalid={Boolean(errors.description)}
              id="admin-promotion-description" maxLength={promotionDescriptionMaxLength} rows={3} value={form.description} onChange={(event) => updateField('description', event.target.value)} />
            {errors.description && <p className="admin-dish-field-error" id="admin-promotion-description-error" role="alert">{errors.description}</p>}
          </div>

          <div className="admin-dish-field">
            <label htmlFor="admin-promotion-price">Precio de promoción en soles <span>(opcional)</span></label>
            <input aria-describedby={errors.price ? 'admin-promotion-price-error' : 'admin-promotion-price-hint'} aria-invalid={Boolean(errors.price)} autoComplete="off"
              id="admin-promotion-price" inputMode="decimal" placeholder="45.00" value={form.price} onChange={(event) => updateField('price', event.target.value)} />
            {errors.price
              ? <p className="admin-dish-field-error" id="admin-promotion-price-error" role="alert">{errors.price}</p>
              : <p className="admin-dish-field-hint" id="admin-promotion-price-hint">Precio final con IGV. Déjalo vacío si la promoción no tiene un precio fijo (por ejemplo, 2×1).</p>}
          </div>

          <div className="admin-event-dates">
            <div className="admin-dish-field">
              <label htmlFor="admin-promotion-starts">Desde <span aria-hidden="true">*</span></label>
              <input aria-describedby={errors.startsOn ? 'admin-promotion-starts-error' : undefined} aria-invalid={Boolean(errors.startsOn)}
                id="admin-promotion-starts" required type="date" value={form.startsOn} onChange={(event) => updateField('startsOn', event.target.value)} />
              {errors.startsOn && <p className="admin-dish-field-error" id="admin-promotion-starts-error" role="alert">{errors.startsOn}</p>}
            </div>
            <div className="admin-dish-field">
              <label htmlFor="admin-promotion-ends">Hasta (incluido) <span aria-hidden="true">*</span></label>
              <input aria-describedby={errors.endsOn ? 'admin-promotion-ends-error' : undefined} aria-invalid={Boolean(errors.endsOn)}
                id="admin-promotion-ends" min={form.startsOn || undefined} required type="date" value={form.endsOn} onChange={(event) => updateField('endsOn', event.target.value)} />
              {errors.endsOn && <p className="admin-dish-field-error" id="admin-promotion-ends-error" role="alert">{errors.endsOn}</p>}
            </div>
          </div>

          <label className="admin-event-check">
            <input checked={form.active} type="checkbox" onChange={(event) => updateField('active', event.target.checked)} />
            Mostrar en la web durante esas fechas
          </label>
        </form>
      </AdminModal>

      <AdminModal
        open={pendingDelete !== null}
        title="Eliminar promoción"
        onClose={() => setPendingDelete(null)}
        footer={(
          <>
            <AdminButton onClick={() => setPendingDelete(null)} variant="secondary">Volver</AdminButton>
            <AdminButton onClick={() => { void confirmDelete() }} variant="danger">Eliminar promoción</AdminButton>
          </>
        )}
      >
        <p className="admin-event-confirmation">
          ¿Quieres eliminar <strong>{pendingDelete?.title}</strong> y su imagen? No se puede deshacer.
          Si solo quieres que deje de salir, usa «Ocultar».
        </p>
      </AdminModal>
    </section>
  )
}
