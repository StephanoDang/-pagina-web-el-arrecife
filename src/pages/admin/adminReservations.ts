export type AdminReservationStatus = 'pending' | 'confirmed' | 'cancelled'

export interface AdminReservation {
  id: string
  date: string
  time: string
  customerName: string
  customerPhone?: string
  people: number
  status: AdminReservationStatus
}

export type AdminReservationWeekday = 'all' | '0' | '1' | '2' | '3' | '4' | '5' | '6'

export interface AdminReservationFilters {
  weekday: AdminReservationWeekday
  status: AdminReservationStatus | 'all'
}

export function getAdminReservationCurrentMonth(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now)
  const year = parts.find((part) => part.type === 'year')?.value
  const month = parts.find((part) => part.type === 'month')?.value
  return year && month ? `${year}-${month}` : ''
}

export function formatAdminReservationMonth(month: string): string {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return month
  return new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${month}-01T12:00:00.000Z`))
}

/** Filtra por el día de la semana de la fecha de visita, guardada como AAAA-MM-DD. */
export function filterAdminReservations(
  reservations: readonly AdminReservation[],
  filters: AdminReservationFilters,
): AdminReservation[] {
  return reservations.filter((reservation) => {
    if (filters.status !== 'all' && reservation.status !== filters.status) return false
    if (filters.weekday === 'all') return true

    const date = new Date(`${reservation.date}T00:00:00.000Z`)
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== reservation.date) return false
    return String(date.getUTCDay()) === filters.weekday
  })
}

/** Solo cambia reservas pendientes; las acciones repetidas o sobre reservas cerradas se ignoran. */
export function updateAdminReservationStatus(
  reservations: readonly AdminReservation[],
  id: string,
  status: Exclude<AdminReservationStatus, 'pending'>,
): AdminReservation[] {
  const reservation = reservations.find((item) => item.id === id)
  if (!reservation || reservation.status !== 'pending') return [...reservations]
  return reservations.map((item) => item.id === id ? { ...item, status } : item)
}

/** Visita más próxima primero; con la misma fecha y hora, el id fija un orden estable. */
export function sortAdminReservations(reservations: readonly AdminReservation[]): AdminReservation[] {
  return [...reservations].sort((left, right) => {
    const scheduleDifference = `${left.date}T${left.time}`.localeCompare(`${right.date}T${right.time}`)
    return scheduleDifference || left.id.localeCompare(right.id, 'en')
  })
}

export function formatAdminReservationDate(date: string): string {
  const parsedDate = new Date(`${date}T12:00:00.000Z`)
  if (!Number.isFinite(parsedDate.getTime())) return date
  return new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'UTC' }).format(parsedDate)
}
