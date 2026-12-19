import assert from 'node:assert/strict'
import test from 'node:test'
import { createOrderDraft } from '../src/data/orderDraft.ts'
import { menuDishes } from '../src/data/menu.ts'

const dish = menuDishes.find((dish) => dish.available)
const presentation = dish.presentations[0]
const items = [{ dishId: dish.id, presentationId: presentation.id, quantity: 2 }]
const customer = { name: ' Ana  Pérez ', phone: ' 999888777 ' }

test('genera una instantánea para recojo con nombre completo y precios en céntimos', () => {
  const draft = createOrderDraft(items, customer)
  assert.equal(draft.productsTotalInCents, presentation.priceInCents * 2)
  assert.equal(draft.items[0].subtotalInCents, presentation.priceInCents * 2)
  assert.equal(draft.customer.name, 'Ana Pérez')
  assert.equal(draft.igvIncluded, true)
  assert.equal(draft.status, 'draft')
  assert.equal(draft.version, 2)
  assert.equal(Object.hasOwn(draft.customer, 'address'), false)
  assert.equal(Object.hasOwn(draft.customer, 'deliveryMethod'), false)
  assert.notEqual(draft.items[0], items[0])
  assert.deepEqual(JSON.parse(JSON.stringify(draft)), draft)
})

test('ignora campos antiguos de delivery y exige nombre y apellido', () => {
  const draft = createOrderDraft(items, { ...customer, deliveryMethod: 'delivery', address: 'Av. Lima 123' })
  assert.equal(Object.hasOwn(draft.customer, 'address'), false)
  assert.equal(Object.hasOwn(draft.customer, 'deliveryMethod'), false)
  assert.throws(() => createOrderDraft(items, { ...customer, name: 'Ana' }), /nombre y apellido/)
})

test('rechaza carritos vacíos y evita resúmenes con productos o cantidades inválidos', () => {
  assert.throws(() => createOrderDraft([], customer), /Añade al menos un plato/)
  for (const item of [
    { ...items[0], quantity: 0 },
    { ...items[0], quantity: Number.MAX_SAFE_INTEGER },
    { ...items[0], presentationId: 'inexistente' },
    { ...items[0], dishId: 'inexistente' },
  ]) assert.throws(() => createOrderDraft([item], customer), /Revisa/)
})

test('recupera el borrador de recojo y conserva fecha y cantidades', async () => {
  const { loadOrderDraft } = await import('../src/data/orderDraft.ts')
  const draft = createOrderDraft(items, customer)
  assert.deepEqual(loadOrderDraft(() => JSON.stringify(draft)), { draft, error: '' })
})

test('rechaza borradores antiguos que tenían selección de delivery', async () => {
  const { loadOrderDraft } = await import('../src/data/orderDraft.ts')
  const draft = createOrderDraft(items, customer)
  const raw = JSON.stringify({ ...draft, version: 1 })
  assert.equal(loadOrderDraft(() => raw).draft, null)
})

test('ausencia y error de lectura no impiden abrir una orden nueva', async () => {
  const { loadOrderDraft } = await import('../src/data/orderDraft.ts')
  assert.deepEqual(loadOrderDraft(() => null), { draft: null, error: '' })
  const result = loadOrderDraft(() => { throw new Error('SecurityError') })
  assert.equal(result.draft, null)
  assert.match(result.error, /No se pudo leer/)
})

test('rechaza JSON corrupto, versiones desconocidas y valores alterados sin recuperar parcialmente', async () => {
  const { loadOrderDraft } = await import('../src/data/orderDraft.ts')
  for (const raw of ['', '{', 'null', '[]', '42']) assert.equal(loadOrderDraft(() => raw).draft, null)
  const mutations = [
    d => { d.version = 3 }, d => { d.status = 'sent' }, d => { d.savedAt = 'ayer' },
    d => { d.currency = 'USD' }, d => { d.igvIncluded = false },
    d => { d.customer = null }, d => { d.customer.name = ' ' }, d => { d.customer.phone = 'abc' },
    d => { d.customer.name = 'Ana' },
    d => { d.items = [] }, d => { d.items.push({ ...d.items[0] }) },
    d => { d.items[0].quantity = 0 }, d => { d.items[0].quantity = 1.5 },
    d => { d.items[0].dishId = 'inexistente' }, d => { d.items[0].presentationId = 'inexistente' },
    d => { d.items[0].unitPriceInCents += 100 }, d => { d.items[0].subtotalInCents += 100 },
    d => { d.productsTotalInCents += 100 },
  ]
  for (const mutate of mutations) {
    const draft = createOrderDraft(items, customer)
    mutate(draft)
    const result = loadOrderDraft(() => JSON.stringify(draft))
    assert.equal(result.draft, null)
    assert.match(result.error, /No se recuperó/)
  }
})
