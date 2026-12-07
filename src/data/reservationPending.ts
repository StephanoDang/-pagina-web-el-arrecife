import { reservationPartyPolicy, validateReservationPeople } from './reservationValidation.ts'
import type { ReservationRequest } from './remote/reservationRemote.ts'

/**
 * Solicitud de reserva enviada (modo conectado) cuya recepción aún no se ha confirmado.
 * Permite recargar la página tras un fallo de red sin perder los datos y reintentar con el
 * mismo `requestId`, de modo que el servidor no la duplique si ya la había recibido.
 * Se borra en cuanto el restaurante confirma la recepción.
 */
export const RESERVATION_PENDING_KEY = 'el-arrecife:reservation-pending:v1'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function parsePendingReservation(raw: string): ReservationRequest | null {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(value) || value.version !== 1) return null
  const { requestId, name, phone, date, time, people } = value
  if (typeof requestId !== 'string' || !uuidPattern.test(requestId)
    || typeof name !== 'string' || !name.trim() || name.length > 100
    || typeof phone !== 'string' || phone.length > 40 || !/^\+?\d{7,15}$/.test(phone.replace(/[\s().-]/g, ''))
    || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)
    || typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
    || typeof people !== 'number' || !Number.isSafeInteger(people)
    || validateReservationPeople(String(people), reservationPartyPolicy.maxPerReservation) !== true) return null
  // La fecha y la hora se vuelven a validar al reenviar: pudieron quedar en el pasado.
  return { requestId, name, phone, date, time, people }
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>

function browserStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export function loadPendingReservation(storage: Storage | null = browserStorage()): ReservationRequest | null {
  try {
    const raw = storage?.getItem(RESERVATION_PENDING_KEY) ?? null
    return raw === null ? null : parsePendingReservation(raw)
  } catch {
    return null
  }
}

export function savePendingReservation(request: ReservationRequest, storage: Storage | null = browserStorage()): boolean {
  if (!storage) return false
  try {
    storage.setItem(RESERVATION_PENDING_KEY, JSON.stringify({ version: 1, ...request }))
    return true
  } catch {
    return false
  }
}

export function clearPendingReservation(storage: Storage | null = browserStorage()): void {
  try {
    storage?.removeItem(RESERVATION_PENDING_KEY)
  } catch {
    // Sin acceso al almacenamiento no hay nada guardado que borrar.
  }
}
