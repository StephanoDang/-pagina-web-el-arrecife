// Promociones del restaurante: imagen, título, texto corto, precio opcional y fechas.
// Las fechas funcionan como las de los eventos (hora de Perú, ambos días incluidos), así
// que se reutilizan sus reglas de estado, orden y formato.
import {
  eventDescriptionMaxLength,
  eventImageMaxBytes,
  eventTitleMaxLength,
  getEventStatus,
  isCalendarDate,
  validateEventImage,
  type EventImageInfo,
} from './events.ts'

export interface Promotion {
  id: string
  title: string
  description: string
  /** Precio de promoción en céntimos; `null` si la promoción no tiene precio. */
  priceInCents: number | null
  /** Ruta de la imagen dentro del bucket `promotion-images`. */
  imagePath: string
  startsOn: string
  endsOn: string
  active: boolean
}

export const promotionTitleMaxLength = eventTitleMaxLength
export const promotionDescriptionMaxLength = eventDescriptionMaxLength
export const promotionImageMaxBytes = eventImageMaxBytes
/** Igual que la restricción de la tabla: menos de S/ 10 000. */
export const promotionMaxPriceInCents = 999_999

const imagePathPattern = /^[a-z0-9-]+\/[a-z0-9-]+\.(jpg|png|webp)$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Supabase devuelve `numeric` como número (o texto en algunos clientes): se pasa a céntimos. */
function toCents(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const amount = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(amount) || amount <= 0) return null
  return Math.round(amount * 100)
}

/** Convierte filas de Supabase en promociones; descarta las incompletas. */
export function mapRemotePromotions(rows: unknown): Promotion[] {
  if (!Array.isArray(rows)) return []
  return rows.flatMap((row): Promotion[] => {
    if (!isRecord(row) || typeof row.id !== 'string' || typeof row.title !== 'string'
      || typeof row.image_path !== 'string' || !imagePathPattern.test(row.image_path)
      || typeof row.starts_on !== 'string' || !isCalendarDate(row.starts_on)
      || typeof row.ends_on !== 'string' || !isCalendarDate(row.ends_on)) return []
    return [{
      id: row.id,
      title: row.title,
      description: typeof row.description === 'string' ? row.description : '',
      priceInCents: toCents(row.price),
      imagePath: row.image_path,
      startsOn: row.starts_on,
      endsOn: row.ends_on,
      active: row.active !== false,
    }]
  })
}

/** Promociones que el público ve hoy: las que empezaron más tarde, primero. */
export function currentPromotions(promotions: readonly Promotion[], today: string): Promotion[] {
  return promotions
    .filter((promotion) => getEventStatus(promotion, today) === 'visible')
    .sort((left, right) => right.startsOn.localeCompare(left.startsOn) || left.endsOn.localeCompare(right.endsOn))
}

const priceFormat = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })

export function formatPromotionPrice(priceInCents: number) {
  return priceFormat.format(priceInCents / 100)
}

// Formulario del panel. Los límites coinciden con las restricciones de la tabla.
export interface AdminPromotionFormValues {
  title: string
  description: string
  /** Texto del campo, p. ej. «45», «45.50» o «45,50». Vacío = sin precio. */
  price: string
  startsOn: string
  endsOn: string
  active: boolean
}

export type AdminPromotionFormErrors = Partial<Record<keyof AdminPromotionFormValues | 'image', string>>

/** Lee el precio escrito en el panel. `undefined` si no es válido. */
export function parsePromotionPrice(text: string): number | null | undefined {
  const value = text.trim().replace(/^S\/\s*/i, '').replace(',', '.')
  if (!value) return null
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(value)) return undefined
  const cents = Math.round(Number(value) * 100)
  return cents > 0 && cents <= promotionMaxPriceInCents ? cents : undefined
}

export function validateAdminPromotionForm(values: AdminPromotionFormValues, hasImage: boolean, image?: EventImageInfo | null): AdminPromotionFormErrors {
  const errors: AdminPromotionFormErrors = {}
  const title = values.title.trim()
  if (!title) errors.title = 'Escribe el nombre de la promoción.'
  else if (title.length > promotionTitleMaxLength) errors.title = `Usa como máximo ${promotionTitleMaxLength} caracteres.`
  if (values.description.length > promotionDescriptionMaxLength) errors.description = `Usa como máximo ${promotionDescriptionMaxLength} caracteres.`
  if (parsePromotionPrice(values.price) === undefined) errors.price = 'Escribe un precio válido, por ejemplo 45 o 45.50 (menos de S/ 10 000), o déjalo vacío.'

  if (!isCalendarDate(values.startsOn)) errors.startsOn = 'Elige la fecha de inicio.'
  if (!isCalendarDate(values.endsOn)) errors.endsOn = 'Elige la fecha de fin.'
  else if (!errors.startsOn) {
    if (values.endsOn < values.startsOn) errors.endsOn = 'La fecha de fin no puede ser anterior a la de inicio.'
    else {
      const days = (Date.parse(`${values.endsOn}T00:00:00Z`) - Date.parse(`${values.startsOn}T00:00:00Z`)) / 86_400_000
      if (days > 366) errors.endsOn = 'Una promoción puede durar como máximo un año.'
    }
  }

  const imageError = image ? validateEventImage(image)?.replace('El afiche', 'La imagen') ?? null : null
  if (imageError) errors.image = imageError
  else if (!hasImage) errors.image = 'Sube la imagen de la promoción.'
  return errors
}

export function promotionToFormValues(promotion: Promotion): AdminPromotionFormValues {
  return {
    title: promotion.title,
    description: promotion.description,
    price: promotion.priceInCents === null ? '' : (promotion.priceInCents / 100).toFixed(2),
    startsOn: promotion.startsOn,
    endsOn: promotion.endsOn,
    active: promotion.active,
  }
}

/** Fila para Supabase a partir del formulario ya validado. */
export function buildPromotionRow(values: AdminPromotionFormValues, imagePath: string) {
  const cents = parsePromotionPrice(values.price)
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    price: typeof cents === 'number' ? cents / 100 : null,
    image_path: imagePath,
    starts_on: values.startsOn,
    ends_on: values.endsOn,
    active: values.active,
  }
}
