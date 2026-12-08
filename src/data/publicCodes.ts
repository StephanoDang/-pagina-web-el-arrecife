// Código corto que ve el cliente al enviar su pedido o reserva y que el personal
// busca en el panel. Debe calcularse igual en las dos pantallas.

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function formatPublicCode(prefix: 'PED' | 'RES', id: string): string {
  if (id.startsWith(`${prefix}-`)) return id
  return `${prefix}-${uuidPattern.test(id) ? id.slice(0, 8).toUpperCase() : id}`
}

export function formatOrderCode(id: string): string {
  return formatPublicCode('PED', id)
}

export function formatReservationCode(id: string): string {
  return formatPublicCode('RES', id)
}
