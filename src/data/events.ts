// Eventos del restaurante: el afiche vigente sale en una ventana al abrir la portada.
// Las fechas son días de calendario en hora de Perú (YYYY-MM-DD) y ambos se incluyen.

export const eventLinkOptions = [
  { path: '', label: 'Sin botón' },
  { path: '/reservas', label: 'Reservar una mesa' },
  { path: '/carta', label: 'Ver la carta' },
  { path: '/pedidos', label: 'Hacer un pedido' },
] as const

export type EventLinkPath = Exclude<(typeof eventLinkOptions)[number]['path'], ''>

export interface SiteEvent {
  id: string
  title: string
  description: string
  /** Ruta del afiche dentro del bucket `event-images`. */
  imagePath: string
  linkPath: EventLinkPath | null
  startsOn: string
  endsOn: string
  active: boolean
}

export type EventStatus = 'visible' | 'scheduled' | 'ended' | 'hidden'

export const eventStatusLabels: Record<EventStatus, string> = {
  visible: 'En la web',
  scheduled: 'Programado',
  ended: 'Terminado',
  hidden: 'Oculto',
}

const datePattern = /^\d{4}-\d{2}-\d{2}$/
const imagePathPattern = /^[a-z0-9-]+\/[a-z0-9-]+\.(jpg|png|webp)$/
const linkPaths = new Set<string>(eventLinkOptions.map((option) => option.path).filter(Boolean))

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isCalendarDate(value: string) {
  if (!datePattern.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

/** Convierte filas de Supabase en eventos; descarta las incompletas. */
export function mapRemoteEvents(rows: unknown): SiteEvent[] {
  if (!Array.isArray(rows)) return []
  return rows.flatMap((row): SiteEvent[] => {
    if (!isRecord(row) || typeof row.id !== 'string' || typeof row.title !== 'string'
      || typeof row.image_path !== 'string' || !imagePathPattern.test(row.image_path)
      || typeof row.starts_on !== 'string' || !isCalendarDate(row.starts_on)
      || typeof row.ends_on !== 'string' || !isCalendarDate(row.ends_on)) return []
    const linkPath = typeof row.link_path === 'string' && linkPaths.has(row.link_path) ? row.link_path as EventLinkPath : null
    return [{
      id: row.id,
      title: row.title,
      description: typeof row.description === 'string' ? row.description : '',
      imagePath: row.image_path,
      linkPath,
      startsOn: row.starts_on,
      endsOn: row.ends_on,
      active: row.active !== false,
    }]
  })
}

export function getEventStatus(event: Pick<SiteEvent, 'active' | 'startsOn' | 'endsOn'>, today: string): EventStatus {
  if (!event.active) return 'hidden'
  if (today < event.startsOn) return 'scheduled'
  if (today > event.endsOn) return 'ended'
  return 'visible'
}

/** El evento que ve el público hoy: entre los vigentes, el que empezó más tarde. */
export function pickCurrentEvent(events: readonly SiteEvent[], today: string): SiteEvent | null {
  return events
    .filter((event) => getEventStatus(event, today) === 'visible')
    .sort((left, right) => right.startsOn.localeCompare(left.startsOn) || left.endsOn.localeCompare(right.endsOn))[0] ?? null
}

/** Panel (eventos y promociones): primero lo que está en la web, luego lo programado y al final lo pasado u oculto. */
export function sortAdminEvents<T extends Pick<SiteEvent, 'active' | 'startsOn' | 'endsOn'>>(events: readonly T[], today: string): T[] {
  const rank: Record<EventStatus, number> = { visible: 0, scheduled: 1, ended: 2, hidden: 3 }
  return [...events].sort((left, right) => rank[getEventStatus(left, today)] - rank[getEventStatus(right, today)]
    || right.startsOn.localeCompare(left.startsOn))
}

const eventDateFormat = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export function formatEventDate(date: string) {
  return eventDateFormat.format(new Date(`${date}T00:00:00Z`))
}

export function formatEventRange(event: Pick<SiteEvent, 'startsOn' | 'endsOn'>) {
  return event.startsOn === event.endsOn
    ? formatEventDate(event.startsOn)
    : `${formatEventDate(event.startsOn)} – ${formatEventDate(event.endsOn)}`
}

// La ventana sale una vez por visita: se recuerda en sessionStorage, que se borra al
// cerrar la pestaña. Así no molesta al navegar entre páginas y volver a la portada.
export const eventPopupStorageKey = 'arrecife:evento-visto'

type SessionStore = Pick<Storage, 'getItem' | 'setItem'>

export function shouldShowEventPopup(storage: SessionStore | null, eventId: string) {
  try {
    return storage?.getItem(eventPopupStorageKey) !== eventId
  } catch {
    return true
  }
}

export function markEventPopupSeen(storage: SessionStore | null, eventId: string) {
  try {
    storage?.setItem(eventPopupStorageKey, eventId)
  } catch {
    // Sin almacenamiento (modo privado estricto) la ventana puede volver a salir; no es grave.
  }
}

// Formulario del panel. Los límites coinciden con las restricciones de la tabla.
export const eventTitleMaxLength = 120
export const eventDescriptionMaxLength = 300
export const eventImageMaxBytes = 5 * 1024 * 1024
export const eventImageTypes = ['image/jpeg', 'image/png', 'image/webp'] as const

export interface AdminEventFormValues {
  title: string
  description: string
  startsOn: string
  endsOn: string
  linkPath: string
  active: boolean
}

export type AdminEventFormErrors = Partial<Record<keyof AdminEventFormValues | 'image', string>>

export interface EventImageInfo {
  type: string
  size: number
}

export function validateEventImage(file: EventImageInfo): string | null {
  if (!(eventImageTypes as readonly string[]).includes(file.type)) return 'El afiche debe ser una imagen JPG, PNG o WebP.'
  if (file.size > 20 * 1024 * 1024) return 'La imagen es demasiado pesada. Elige una de menos de 20 MB.'
  return null
}

/** `hasImage`: ya hay un afiche guardado o se eligió uno nuevo. */
export function validateAdminEventForm(values: AdminEventFormValues, hasImage: boolean, image?: EventImageInfo | null): AdminEventFormErrors {
  const errors: AdminEventFormErrors = {}
  const title = values.title.trim()
  if (!title) errors.title = 'Escribe el nombre del evento.'
  else if (title.length > eventTitleMaxLength) errors.title = `Usa como máximo ${eventTitleMaxLength} caracteres.`
  if (values.description.length > eventDescriptionMaxLength) errors.description = `Usa como máximo ${eventDescriptionMaxLength} caracteres.`

  if (!isCalendarDate(values.startsOn)) errors.startsOn = 'Elige la fecha de inicio.'
  if (!isCalendarDate(values.endsOn)) errors.endsOn = 'Elige la fecha de fin.'
  else if (!errors.startsOn) {
    if (values.endsOn < values.startsOn) errors.endsOn = 'La fecha de fin no puede ser anterior a la de inicio.'
    else {
      const days = (Date.parse(`${values.endsOn}T00:00:00Z`) - Date.parse(`${values.startsOn}T00:00:00Z`)) / 86_400_000
      if (days > 366) errors.endsOn = 'Un evento puede durar como máximo un año.'
    }
  }
  if (values.linkPath && !linkPaths.has(values.linkPath)) errors.linkPath = 'Elige un botón de la lista.'

  const imageError = image ? validateEventImage(image) : null
  if (imageError) errors.image = imageError
  else if (!hasImage) errors.image = 'Sube el afiche del evento.'
  return errors
}

export function eventToFormValues(event: SiteEvent): AdminEventFormValues {
  return {
    title: event.title,
    description: event.description,
    startsOn: event.startsOn,
    endsOn: event.endsOn,
    linkPath: event.linkPath ?? '',
    active: event.active,
  }
}

/** Filas para Supabase a partir del formulario ya validado. */
export function buildEventRow(values: AdminEventFormValues, imagePath: string) {
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    image_path: imagePath,
    link_path: values.linkPath || null,
    starts_on: values.startsOn,
    ends_on: values.endsOn,
    active: values.active,
  }
}

/** Nombre único para el afiche: carpeta por mes y un identificador aleatorio. */
export function createEventImagePath(extension: 'jpg' | 'png' | 'webp', today: string, id: string) {
  return `${today.slice(0, 7)}/${id.toLowerCase().replace(/[^a-z0-9-]/g, '')}.${extension}`
}
