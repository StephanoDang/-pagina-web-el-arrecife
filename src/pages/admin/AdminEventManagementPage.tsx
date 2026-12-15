import { useMemo, useState, type FormEvent } from 'react'
import { supabase } from '../../config/supabaseClient'
import {
  buildEventRow,
  createEventImagePath,
  eventDescriptionMaxLength,
  eventLinkOptions,
  eventStatusLabels,
  eventTitleMaxLength,
  eventToFormValues,
  formatEventRange,
  getEventStatus,
  sortAdminEvents,
  validateAdminEventForm,
  type AdminEventFormErrors,
  type AdminEventFormValues,
  type SiteEvent,
} from '../../data/events'
import { prepareEventImage } from '../../data/eventImage'
import { deleteRemoteEvent, eventImageUrl, fetchAdminEvents, removeEventImages, saveRemoteEvent, uploadEventImage } from '../../data/remote/eventRemote'
import { getRestaurantClock } from '../../data/reservationValidation'
import { useRemoteCollection } from './useRemoteCollection'
import AdminButton from './components/AdminButton'
import AdminModal from './components/AdminModal'
import AdminSyncStatus from './components/AdminSyncStatus'
import AdminTable, { type AdminTableColumn } from './components/AdminTable'
import './AdminDishManagementPage.css'
import './AdminEventManagementPage.css'

const client = supabase
const loadEvents = client ? () => fetchAdminEvents(client) : null
const noEvents: SiteEvent[] = []
const formId = 'admin-event-form'

function emptyForm(today: string): AdminEventFormValues {
  return { title: '', description: '', startsOn: today, endsOn: today, linkPath: '/reservas', active: true }
}

function imageUrl(event: SiteEvent) {
  return client ? eventImageUrl(client, event.imagePath) : ''
}

export default function AdminEventManagementPage() {
  const collection = useRemoteCollection(loadEvents, noEvents)
  const { items, setItems, connected, fetchNow } = collection
  const today = getRestaurantClock().date
  const events = useMemo(() => sortAdminEvents(items, today), [items, today])

  const [editing, setEditing] = useState<SiteEvent | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<AdminEventFormValues>(() => emptyForm(today))
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [errors, setErrors] = useState<AdminEventFormErrors>({})
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [eventPendingDelete, setEventPendingDelete] = useState<SiteEvent | null>(null)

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

  function openForm(event: SiteEvent | null) {
    setEditing(event)
    setForm(event ? eventToFormValues(event) : emptyForm(today))
    setImageFile(null)
    showPreview(event ? imageUrl(event) : '')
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

  function updateField<K extends keyof AdminEventFormValues>(field: K, value: AdminEventFormValues[K]) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleSubmit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault()
    if (!client || saving) return
    const nextErrors = validateAdminEventForm(form, Boolean(editing) || Boolean(imageFile), imageFile)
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
        const upload = await uploadEventImage(client, uploadedPath, prepared.blob)
        if (!upload.ok) {
          setSaveError(`No se pudo subir el afiche. ${upload.error.message}`)
          return
        }
        imagePath = uploadedPath
      }
      const result = await saveRemoteEvent(client, editing?.id ?? null, buildEventRow(form, imagePath))
      if (!result.ok) {
        if (uploadedPath) await removeEventImages(client, [uploadedPath])
        setSaveError(result.error.message)
        if (result.error.kind === 'conflict') await fetchNow()
        return
      }
      // El afiche anterior ya no se usa.
      if (editing && uploadedPath && editing.imagePath !== uploadedPath) await removeEventImages(client, [editing.imagePath])
      setItems((current) => editing
        ? current.map((item) => (item.id === result.data.id ? result.data : item))
        : [result.data, ...current])
      setMessage(`Evento «${result.data.title}» guardado.`)
      setFormOpen(false)
      setImageFile(null)
      showPreview('')
    } catch (error) {
      if (uploadedPath) await removeEventImages(client, [uploadedPath])
      setSaveError(error instanceof Error ? error.message : 'No se pudo guardar el evento.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(event: SiteEvent) {
    if (!client) return
    setPendingId(event.id)
    setMessage('')
    const result = await saveRemoteEvent(client, event.id, { active: !event.active })
    if (result.ok) {
      setItems((current) => current.map((item) => (item.id === event.id ? result.data : item)))
      setMessage(`Evento «${event.title}»: ${result.data.active ? 'se muestra en la web en sus fechas' : 'oculto'}.`)
    } else {
      setMessage(`Evento «${event.title}»: ${result.error.message}`)
      if (result.error.kind === 'conflict') await fetchNow()
    }
    setPendingId(null)
  }

  async function confirmDelete() {
    if (!client || !eventPendingDelete) return
    const event = eventPendingDelete
    setEventPendingDelete(null)
    setPendingId(event.id)
    const result = await deleteRemoteEvent(client, event)
    if (result.ok) {
      setItems((current) => current.filter((item) => item.id !== event.id))
      setMessage(`Evento «${event.title}» eliminado.`)
    } else {
      setMessage(`Evento «${event.title}»: ${result.error.message}`)
    }
    setPendingId(null)
  }

  const columns: AdminTableColumn<SiteEvent>[] = [
    { key: 'image', header: 'Afiche', render: (event) => (
      <img className="admin-event-thumb" src={imageUrl(event)} alt="" width="56" height="70" loading="lazy" />
    ) },
    { key: 'title', header: 'Evento', render: (event) => (
      <><strong>{event.title}</strong>{event.description && <><br /><small className="admin-event-description">{event.description}</small></>}</>
    ) },
    { key: 'dates', header: 'Fechas', render: (event) => formatEventRange(event) },
    { key: 'status', header: 'Estado', render: (event) => {
      const status = getEventStatus(event, today)
      return <span className={`admin-event-status is-${status}`}>{eventStatusLabels[status]}</span>
    } },
    { key: 'actions', header: 'Acciones', render: (event) => (
      <div className="admin-event-actions">
        <AdminButton aria-label={`Editar ${event.title}`} disabled={pendingId === event.id} onClick={() => openForm(event)}>Editar</AdminButton>
        <AdminButton aria-label={`${event.active ? 'Ocultar' : 'Mostrar'} ${event.title}`} disabled={pendingId === event.id} variant="secondary" onClick={() => { void toggleActive(event) }}>
          {event.active ? 'Ocultar' : 'Mostrar'}
        </AdminButton>
        <AdminButton aria-label={`Eliminar ${event.title}`} disabled={pendingId === event.id} variant="secondary" onClick={() => setEventPendingDelete(event)}>Eliminar</AdminButton>
      </div>
    ) },
  ]

  const currentEvent = events.find((event) => getEventStatus(event, today) === 'visible')

  return (
    <section className="admin-events-page" aria-labelledby="admin-events-title">
      <header className="admin-events-heading">
        <div>
          <p className="admin-eyebrow">CONTENIDO · EVENTOS</p>
          <h2 id="admin-events-title">Eventos</h2>
          <p>El evento vigente aparece en una ventana con su afiche al abrir la página de inicio, una vez por visita.</p>
        </div>
        <AdminButton disabled={!connected} onClick={() => openForm(null)}>Nuevo evento</AdminButton>
      </header>

      {connected ? (
        <AdminSyncStatus status={collection.status} error={collection.error} loadedAt={collection.loadedAt} onRetry={collection.refresh} message={message} />
      ) : (
        <p className="admin-events-notice">Sin servicio conectado: los eventos se guardan en Supabase, así que aquí no se pueden crear.</p>
      )}

      {connected && (
        <p className="admin-events-current" role="status">
          {currentEvent
            ? <>Hoy se muestra: <strong>{currentEvent.title}</strong></>
            : 'Hoy no se muestra ningún evento en la web.'}
        </p>
      )}

      <AdminTable
        caption="Eventos creados"
        columns={columns}
        emptyMessage="Aún no hay eventos. Crea uno con «Nuevo evento»."
        getRowKey={(event) => event.id}
        rows={events}
      />

      <AdminModal
        open={formOpen}
        title={editing ? 'Editar evento' : 'Nuevo evento'}
        onClose={closeForm}
        footer={(
          <>
            <AdminButton disabled={saving} onClick={closeForm} variant="secondary">Cancelar</AdminButton>
            <AdminButton disabled={saving} form={formId} type="submit">{saving ? 'Guardando…' : 'Guardar evento'}</AdminButton>
          </>
        )}
      >
        <form className="admin-dish-form" id={formId} noValidate onSubmit={(event) => { void handleSubmit(event) }}>
          {saveError && <p className="admin-dish-field-error" role="alert">{saveError}</p>}

          <div className="admin-dish-field">
            <label htmlFor="admin-event-image">Afiche <span aria-hidden="true">*</span></label>
            {preview && <img className="admin-event-preview" src={preview} alt="Vista previa del afiche" />}
            <input accept="image/jpeg,image/png,image/webp" aria-describedby={errors.image ? 'admin-event-image-error' : 'admin-event-image-hint'}
              aria-invalid={Boolean(errors.image)} id="admin-event-image" type="file"
              onChange={(event) => chooseImage(event.target.files?.[0] ?? null)} />
            {errors.image
              ? <p className="admin-dish-field-error" id="admin-event-image-error" role="alert">{errors.image}</p>
              : <p className="admin-dish-field-hint" id="admin-event-image-hint">JPG, PNG o WebP. Se ve completo; lo ideal es vertical (como un post de Instagram, 4:5).{editing && ' Elige otro archivo solo si quieres cambiarlo.'}</p>}
          </div>

          <div className="admin-dish-field">
            <label htmlFor="admin-event-title">Nombre del evento <span aria-hidden="true">*</span></label>
            <input aria-describedby={errors.title ? 'admin-event-title-error' : undefined} aria-invalid={Boolean(errors.title)} autoComplete="off"
              id="admin-event-title" maxLength={eventTitleMaxLength} required value={form.title} onChange={(event) => updateField('title', event.target.value)} />
            {errors.title && <p className="admin-dish-field-error" id="admin-event-title-error" role="alert">{errors.title}</p>}
          </div>

          <div className="admin-dish-field">
            <label htmlFor="admin-event-description">Texto corto <span>(opcional)</span></label>
            <textarea aria-describedby={errors.description ? 'admin-event-description-error' : undefined} aria-invalid={Boolean(errors.description)}
              id="admin-event-description" maxLength={eventDescriptionMaxLength} rows={3} value={form.description} onChange={(event) => updateField('description', event.target.value)} />
            {errors.description && <p className="admin-dish-field-error" id="admin-event-description-error" role="alert">{errors.description}</p>}
          </div>

          <div className="admin-event-dates">
            <div className="admin-dish-field">
              <label htmlFor="admin-event-starts">Desde <span aria-hidden="true">*</span></label>
              <input aria-describedby={errors.startsOn ? 'admin-event-starts-error' : undefined} aria-invalid={Boolean(errors.startsOn)}
                id="admin-event-starts" required type="date" value={form.startsOn} onChange={(event) => updateField('startsOn', event.target.value)} />
              {errors.startsOn && <p className="admin-dish-field-error" id="admin-event-starts-error" role="alert">{errors.startsOn}</p>}
            </div>
            <div className="admin-dish-field">
              <label htmlFor="admin-event-ends">Hasta (incluido) <span aria-hidden="true">*</span></label>
              <input aria-describedby={errors.endsOn ? 'admin-event-ends-error' : undefined} aria-invalid={Boolean(errors.endsOn)}
                id="admin-event-ends" min={form.startsOn || undefined} required type="date" value={form.endsOn} onChange={(event) => updateField('endsOn', event.target.value)} />
              {errors.endsOn && <p className="admin-dish-field-error" id="admin-event-ends-error" role="alert">{errors.endsOn}</p>}
            </div>
          </div>

          <div className="admin-dish-field">
            <label htmlFor="admin-event-link">Botón debajo del afiche</label>
            <select id="admin-event-link" value={form.linkPath} onChange={(event) => updateField('linkPath', event.target.value)}>
              {eventLinkOptions.map((option) => <option key={option.path} value={option.path}>{option.label}</option>)}
            </select>
          </div>

          <label className="admin-event-check">
            <input checked={form.active} type="checkbox" onChange={(event) => updateField('active', event.target.checked)} />
            Mostrar en la web durante esas fechas
          </label>
        </form>
      </AdminModal>

      <AdminModal
        open={eventPendingDelete !== null}
        title="Eliminar evento"
        onClose={() => setEventPendingDelete(null)}
        footer={(
          <>
            <AdminButton onClick={() => setEventPendingDelete(null)} variant="secondary">Volver</AdminButton>
            <AdminButton onClick={() => { void confirmDelete() }} variant="danger">Eliminar evento</AdminButton>
          </>
        )}
      >
        <p className="admin-event-confirmation">
          ¿Quieres eliminar <strong>{eventPendingDelete?.title}</strong> y su afiche? No se puede deshacer.
          Si solo quieres que deje de salir, usa «Ocultar».
        </p>
      </AdminModal>
    </section>
  )
}
