import { formatOrderCode } from './publicCodes.ts'
import type { OrderDraft } from './orderDraft.ts'
import type { SubmittedOrder } from './remote/orderRemote.ts'

export const restaurantWhatsAppNumber = '51986225226'

const currencyFormat = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })

export function buildOrderWhatsAppMessage(draft: OrderDraft, order: SubmittedOrder) {
  const lines = draft.items.map((item) =>
    `- ${item.quantity} x ${item.name} (${item.presentation})`)
  return [
    'Hola, quiero coordinar el pago por Yape para mi pedido.',
    `Código de pedido: ${formatOrderCode(order.orderId)}`,
    `Nombre y apellido: ${draft.customer.name}`,
    `Teléfono: ${draft.customer.phone}`,
    'Modalidad: recojo en tienda',
    '',
    'Platos:',
    ...lines,
    `Total: ${currencyFormat.format(order.productsTotalInCents / 100)} (IGV incluido)`,
    '',
    'Por favor, envíame los datos de Yape para pagar y confirmar el recojo. Aún no he realizado el pago.',
  ].join('\n')
}

export function buildOrderWhatsAppUrl(draft: OrderDraft, order: SubmittedOrder) {
  return `https://wa.me/${restaurantWhatsAppNumber}?text=${encodeURIComponent(buildOrderWhatsAppMessage(draft, order))}`
}
