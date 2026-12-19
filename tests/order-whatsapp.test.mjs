import assert from 'node:assert/strict'
import test from 'node:test'
import { createOrderDraft } from '../src/data/orderDraft.ts'
import { menuDishes } from '../src/data/menu.ts'
import { buildOrderWhatsAppMessage, buildOrderWhatsAppUrl } from '../src/data/whatsapp.ts'

test('prepara WhatsApp con código, nombre completo, recojo, platos, total y solicitud de Yape', () => {
  const dish = menuDishes.find((item) => item.id === 'leche-tigre')
  const presentation = dish.presentations[0]
  const draft = createOrderDraft(
    [{ dishId: dish.id, presentationId: presentation.id, quantity: 2 }],
    { name: 'Ana Pérez', phone: '986225226' },
  )
  const order = {
    orderId: '12345678-1234-4234-8234-123456789012',
    status: 'pending',
    productsTotalInCents: draft.productsTotalInCents,
    receivedAt: '2026-12-19T15:00:00Z',
    duplicate: false,
  }
  const message = buildOrderWhatsAppMessage(draft, order)
  const url = new URL(buildOrderWhatsAppUrl(draft, order))

  assert.equal(url.origin + url.pathname, 'https://wa.me/51986225226')
  assert.equal(url.searchParams.get('text'), message)
  assert.match(message, /Nombre y apellido: Ana Pérez/)
  assert.match(message, /Modalidad: recojo en tienda/)
  assert.match(message, /- 2 x Leche de Tigre/)
  assert.match(message, /datos de Yape/)
  assert.match(message, /Aún no he realizado el pago/)
})
