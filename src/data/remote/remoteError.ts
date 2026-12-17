// Clasifica los errores de Supabase/PostgREST para decidir qué ve la persona y si
// conviene reintentar. Un error de red NO prueba que la operación falló: puede
// haberse guardado y perderse la respuesta; por eso los envíos reutilizan request_id.

export type RemoteErrorKind = 'network' | 'validation' | 'permission' | 'conflict' | 'unknown'

export interface RemoteError {
  kind: RemoteErrorKind
  /** Código de negocio devuelto por las funciones SQL (invalid_phone, capacity_exceeded…). */
  code: string
  message: string
  retryable: boolean
}

export type RemoteResult<T> = { ok: true; data: T } | { ok: false; error: RemoteError }

interface ErrorLike {
  message?: unknown
  code?: unknown
  status?: unknown
  name?: unknown
}

const businessMessages: Record<string, string> = {
  invalid_customer_name: 'Revisa el nombre: debe tener entre 1 y 100 caracteres.',
  invalid_phone: 'Revisa el teléfono: debe tener entre 7 y 15 dígitos.',
  invalid_delivery_method: 'Elige delivery o recojo en tienda.',
  invalid_delivery_address: 'Revisa la dirección de delivery.',
  invalid_items: 'Revisa los productos y cantidades del carrito.',
  unavailable_items: 'Algún producto ya no está disponible o cambió. Actualiza la carta y revisa el carrito.',
  order_total_too_large: 'El pedido supera el importe máximo permitido. Reduce las cantidades.',
  invalid_request_id: 'No se pudo identificar el envío. Vuelve a intentarlo.',
  invalid_people: 'Revisa el número de personas de la reserva.',
  invalid_visit_date: 'Elige hoy o una fecha futura, según la hora de Perú.',
  invalid_visit_time: 'Elige una hora futura dentro del horario de atención.',
  capacity_exceeded: 'No quedan plazas para ese horario. Elige otra hora o fecha.',
  reservation_already_pending: 'Ya tienes una solicitud de reserva pendiente para ese día con este teléfono. El restaurante se comunicará contigo para confirmarla.',
  too_many_reservations: 'Se enviaron demasiadas solicitudes de reserva desde esta conexión. Inténtalo mañana o llama al restaurante.',
  invalid_status_transition: 'Ese cambio de estado ya no es válido. Se actualizó la lista con el estado actual.',
  invalid_dish_name: 'Revisa el nombre del plato.',
  invalid_dish_description: 'La descripción es demasiado larga.',
  invalid_dish_code: 'No se pudo generar el código del plato.',
  invalid_category: 'La categoría elegida no existe en el servicio.',
  invalid_price: 'Revisa el precio.',
  duplicate_dish_code: 'Ya existe un plato con ese código. Vuelve a intentarlo.',
  dish_not_found: 'El plato ya no existe en el servicio. Actualiza la lista.',
  stale_status: 'Otra persona cambió este registro. Se actualizó la lista con el estado actual.',
  manager_only: 'Solo el gerente puede hacer este cambio. Tu cuenta de trabajador puede marcar platos como disponibles o agotados.',
  cannot_change_own_access: 'No puedes cambiar el acceso de tu propia cuenta. Pide a otro gerente que lo haga.',
  invalid_role: 'Elige si la cuenta será de gerente o de trabajador.',
  invalid_status: 'Ese cambio de acceso no es válido.',
  staff_not_found: 'Esa cuenta ya no existe. Se actualizó la lista.',
  staff_must_be_disabled: 'Primero desactiva la cuenta; después podrás eliminarla.',
  staff_delete_blocked: 'El servicio no permitió eliminar esta cuenta. Déjala desactivada: no puede entrar al panel.',
}

const networkPattern = /fetch|network|timeout|timed out|abort|ECONN|ENOTFOUND|offline/i

export function toRemoteError(error: unknown): RemoteError {
  const value = (typeof error === 'object' && error !== null ? error : { message: String(error) }) as ErrorLike
  const message = typeof value.message === 'string' ? value.message : ''
  const code = typeof value.code === 'string' ? value.code : ''
  const status = typeof value.status === 'number' ? value.status : undefined

  const businessCode = Object.hasOwn(businessMessages, message) ? message : undefined
  if (businessCode) {
    const kind: RemoteErrorKind = businessCode === 'invalid_status_transition' || businessCode === 'stale_status' ? 'conflict' : 'validation'
    return { kind, code: businessCode, message: businessMessages[businessCode]!, retryable: false }
  }
  if (code === '42501' || code === 'PGRST301' || status === 401 || status === 403) {
    return { kind: 'permission', code: code || String(status), message: 'Tu sesión no tiene permiso para esta operación. Vuelve a iniciar sesión.', retryable: false }
  }
  if ((!code && networkPattern.test(message)) || value.name === 'AbortError' || value.name === 'TypeError') {
    return { kind: 'network', code: 'network', message: 'No hay conexión con el servicio. Comprueba tu conexión e inténtalo de nuevo.', retryable: true }
  }
  return { kind: 'unknown', code: code || 'unknown', message: 'El servicio no respondió como se esperaba. Inténtalo de nuevo en unos minutos.', retryable: true }
}

/** Ejecuta una llamada y convierte excepciones o { error } de supabase-js en RemoteResult. */
export async function runRemote<T>(call: () => PromiseLike<{ data: T | null; error: unknown }>): Promise<RemoteResult<T>> {
  try {
    const { data, error } = await call()
    if (error) return { ok: false, error: toRemoteError(error) }
    return { ok: true, data: data as T }
  } catch (error) {
    return { ok: false, error: toRemoteError(error) }
  }
}
