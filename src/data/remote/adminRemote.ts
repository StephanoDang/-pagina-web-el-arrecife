import type { SupabaseClient } from '@supabase/supabase-js'
import type { AdminOrder, AdminOrderStatus } from '../../pages/admin/adminOrders.ts'
import type { AdminReservation, AdminReservationStatus } from '../../pages/admin/adminReservations.ts'
import { runRemote, type RemoteResult } from './remoteError.ts'

const orderSelect = 'id,received_at,customer_name,phone,status,total_cents,'
  + 'order_items(id,dish_name,presentation_name,quantity,unit_price_cents)'
const visibleOrderStatuses: AdminOrderStatus[] = ['pending', 'preparing', 'delivered']

function asRows(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter((row): row is Record<string, unknown> => typeof row === 'object' && row !== null) : []
}

export function mapRemoteOrders(rows: unknown): AdminOrder[] {
  return asRows(rows).flatMap((row): AdminOrder[] => {
    if (typeof row.id !== 'string' || typeof row.received_at !== 'string' || typeof row.customer_name !== 'string'
      || !visibleOrderStatuses.includes(row.status as AdminOrderStatus) || typeof row.total_cents !== 'number') return []
    return [{
      id: row.id,
      receivedAt: row.received_at,
      customerName: row.customer_name,
      customerPhone: typeof row.phone === 'string' ? row.phone : undefined,
      status: row.status as AdminOrderStatus,
      totalInCents: row.total_cents,
      items: asRows(row.order_items).map((item) => ({
        id: String(item.id),
        name: String(item.dish_name),
        presentation: String(item.presentation_name),
        quantity: Number(item.quantity),
        unitPriceInCents: Number(item.unit_price_cents),
      })),
    }]
  })
}

export function mapRemoteReservations(rows: unknown): AdminReservation[] {
  return asRows(rows).flatMap((row): AdminReservation[] => {
    if (typeof row.id !== 'string' || typeof row.visit_date !== 'string' || typeof row.visit_time !== 'string'
      || typeof row.customer_name !== 'string' || typeof row.people !== 'number'
      || !['pending', 'confirmed', 'cancelled'].includes(row.status as string)) return []
    return [{
      id: row.id,
      date: row.visit_date,
      time: row.visit_time.slice(0, 5),
      customerName: row.customer_name,
      customerPhone: typeof row.phone === 'string' ? row.phone : undefined,
      people: row.people,
      status: row.status as AdminReservationStatus,
    }]
  })
}

export async function fetchAdminOrders(client: SupabaseClient): Promise<RemoteResult<AdminOrder[]>> {
  const result = await runRemote(() => client.from('orders').select(orderSelect)
    .in('status', visibleOrderStatuses).order('received_at', { ascending: false }).limit(500))
  return result.ok ? { ok: true, data: mapRemoteOrders(result.data) } : result
}

export async function fetchAdminReservations(client: SupabaseClient): Promise<RemoteResult<AdminReservation[]>> {
  const result = await runRemote(() => client.from('reservations')
    .select('id,visit_date,visit_time,customer_name,phone,people,status')
    .order('visit_date').order('visit_time').limit(500))
  return result.ok ? { ok: true, data: mapRemoteReservations(result.data) } : result
}

export async function deletePastReservations(client: SupabaseClient, month?: string): Promise<RemoteResult<number>> {
  if (month !== undefined && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return { ok: false, error: { kind: 'validation', code: 'invalid_month', message: 'Elige un mes válido.', retryable: false } }
  }

  const result = await runRemote(() => client.rpc('delete_past_reservations', { p_month: month ? `${month}-01` : null }))
  if (!result.ok) return result
  if (!Number.isSafeInteger(result.data) || result.data < 0) {
    return { ok: false, error: { kind: 'unknown', code: 'invalid_response', message: 'El servicio no confirmó cuántas reservas eliminó.', retryable: true } }
  }
  return result
}

/**
 * Cambio de estado con control optimista: solo se aplica si el registro sigue en el
 * estado que vio esta persona. Si otra sesión lo cambió antes, devuelve conflicto.
 * El servidor además rechaza transiciones inválidas (invalid_status_transition).
 */
async function updateStatus(client: SupabaseClient, table: 'orders' | 'reservations', id: string, from: string, to: string): Promise<RemoteResult<null>> {
  const result = await runRemote(() => client.from(table).update({ status: to }).eq('id', id).eq('status', from).select('id'))
  if (!result.ok) return result
  if (!Array.isArray(result.data) || result.data.length === 0) {
    return { ok: false, error: { kind: 'conflict', code: 'stale_status', message: 'Otra persona cambió este registro. Se actualizó la lista con el estado actual.', retryable: false } }
  }
  return { ok: true, data: null }
}

export function updateRemoteOrderStatus(client: SupabaseClient, order: Pick<AdminOrder, 'id' | 'status'>, to: AdminOrderStatus) {
  return updateStatus(client, 'orders', order.id, order.status, to)
}

export function updateRemoteReservationStatus(client: SupabaseClient, reservation: Pick<AdminReservation, 'id' | 'status'>, to: Exclude<AdminReservationStatus, 'pending'>) {
  return updateStatus(client, 'reservations', reservation.id, reservation.status, to)
}
