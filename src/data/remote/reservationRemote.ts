import type { SupabaseClient } from '@supabase/supabase-js'
import { runRemote, type RemoteResult } from './remoteError.ts'

export interface ReservationRequest {
  requestId: string
  name: string
  phone: string
  date: string
  time: string
  people: number
}

export interface SubmittedReservation {
  reservationId: string
  status: string
  createdAt: string
  duplicate: boolean
}

export function buildCreateReservationArgs(request: ReservationRequest) {
  return {
    p_request_id: request.requestId,
    p_customer_name: request.name.trim(),
    p_phone: request.phone.trim(),
    p_visit_date: request.date,
    p_visit_time: request.time,
    p_people: request.people,
  }
}

export async function submitReservation(client: SupabaseClient, request: ReservationRequest): Promise<RemoteResult<SubmittedReservation>> {
  const result = await runRemote(() => client.rpc('create_reservation', buildCreateReservationArgs(request)))
  if (!result.ok) return result
  const row = result.data as Record<string, unknown> | null
  if (!row || typeof row.reservation_id !== 'string' || typeof row.status !== 'string' || typeof row.created_at !== 'string') {
    return { ok: false, error: { kind: 'unknown', code: 'invalid_response', message: 'No se pudo confirmar la recepción de la reserva. Vuelve a intentarlo; no se duplicará.', retryable: true } }
  }
  return { ok: true, data: { reservationId: row.reservation_id, status: row.status, createdAt: row.created_at, duplicate: row.duplicate === true } }
}
