import type { SupabaseClient } from '@supabase/supabase-js'
import type { OrderDraft } from '../orderDraft.ts'
import { runRemote, type RemoteResult } from './remoteError.ts'

export interface SubmittedOrder {
  orderId: string
  status: string
  productsTotalInCents: number
  receivedAt: string
  duplicate: boolean
}

export const ORDER_SUBMISSION_KEY = 'el-arrecife:order-submission:v1'
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/** Argumentos de public.create_order; los precios los recalcula el servidor. */
export function buildCreateOrderArgs(draft: OrderDraft, requestId: string) {
  if (!uuidPattern.test(requestId)) throw new Error('Identificador de envío no válido.')
  return {
    p_request_id: requestId,
    p_customer_name: draft.customer.name,
    p_phone: draft.customer.phone,
    p_delivery_method: draft.customer.deliveryMethod,
    p_delivery_address: draft.customer.deliveryMethod === 'delivery' ? draft.customer.address ?? null : null,
    p_items: draft.items.map((item) => ({ dish: item.dishId, presentation: item.presentationId, quantity: item.quantity })),
  }
}

function parseSubmittedOrder(value: unknown): SubmittedOrder | null {
  if (typeof value !== 'object' || value === null) return null
  const row = value as Record<string, unknown>
  if (typeof row.order_id !== 'string' || typeof row.status !== 'string'
    || typeof row.total_cents !== 'number' || typeof row.received_at !== 'string') return null
  return {
    orderId: row.order_id,
    status: row.status,
    productsTotalInCents: row.total_cents,
    receivedAt: row.received_at,
    duplicate: row.duplicate === true,
  }
}

export async function submitOrder(client: SupabaseClient, draft: OrderDraft, requestId: string): Promise<RemoteResult<SubmittedOrder>> {
  const result = await runRemote(() => client.rpc('create_order', buildCreateOrderArgs(draft, requestId)))
  if (!result.ok) return result
  const order = parseSubmittedOrder(result.data)
  // Respuesta inesperada: no se puede afirmar que el pedido llegó; reintentar con el mismo id es seguro.
  if (!order) return { ok: false, error: { kind: 'unknown', code: 'invalid_response', message: 'No se pudo confirmar la recepción del pedido. Vuelve a intentarlo; no se duplicará.', retryable: true } }
  return { ok: true, data: order }
}

/**
 * Conserva el request_id ligado al borrador para que un reintento tras recargar la
 * página no cree un segundo pedido si el primero llegó y se perdió la respuesta.
 */
export function getOrderRequestId(
  draftSavedAt: string,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof window === 'undefined' ? null : window.localStorage,
  createId: () => string = () => crypto.randomUUID(),
): string {
  try {
    const stored = storage?.getItem(ORDER_SUBMISSION_KEY)
    if (stored) {
      const parsed: unknown = JSON.parse(stored)
      if (typeof parsed === 'object' && parsed !== null) {
        const { savedAt, requestId } = parsed as Record<string, unknown>
        if (savedAt === draftSavedAt && typeof requestId === 'string' && uuidPattern.test(requestId)) return requestId
      }
    }
  } catch {
    // Almacenamiento no disponible o dañado: se genera un id nuevo.
  }
  const requestId = createId()
  try {
    storage?.setItem(ORDER_SUBMISSION_KEY, JSON.stringify({ savedAt: draftSavedAt, requestId }))
  } catch {
    // Sin almacenamiento el id vale para esta pestaña.
  }
  return requestId
}
