// Días 49–53: capa de datos conectada con un cliente Supabase simulado.
// Comprueba que los cortes de red nunca se presentan como operaciones confirmadas.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { menuCategories, menuDishes } from '../src/data/menu.ts'
import { createOrderDraft } from '../src/data/orderDraft.ts'
import { toRemoteError } from '../src/data/remote/remoteError.ts'
import { createDishCode, fetchRemoteMenu, mapRemoteDishes, setRemoteDishAvailability } from '../src/data/remote/menuRemote.ts'
import { buildCreateOrderArgs, getOrderRequestId, ORDER_SUBMISSION_KEY, submitOrder } from '../src/data/remote/orderRemote.ts'
import { submitReservation } from '../src/data/remote/reservationRemote.ts'
import { deletePastReservations, updateRemoteOrderStatus, updateRemoteReservationStatus } from '../src/data/remote/adminRemote.ts'

const networkFailure = () => { throw new TypeError('Failed to fetch') }

/** Cliente mínimo con la interfaz encadenable de supabase-js. */
function fakeClient(response) {
  const calls = []
  const builder = new Proxy({}, {
    get(_, prop) {
      if (prop === 'then') {
        return (resolve, reject) => new Promise((done) => done(typeof response === 'function' ? response(calls) : response)).then(resolve, reject)
      }
      return (...args) => { calls.push([prop, ...args]); return builder }
    },
  })
  return {
    calls,
    from: (table) => { calls.push(['from', table]); return builder },
    rpc: (name, args) => { calls.push(['rpc', name, args]); return builder },
  }
}

const customer = { name: 'Cliente Prueba', phone: '900000000' }
const draft = createOrderDraft([{ dishId: 'leche-tigre', presentationId: 'unica', quantity: 2 }], customer)
const requestId = '11111111-1111-4111-8111-111111111111'

describe('clasificación de errores', () => {
  test('distingue red, validación de negocio, permisos y conflictos', () => {
    assert.equal(toRemoteError(new TypeError('Failed to fetch')).kind, 'network')
    assert.equal(toRemoteError({ message: 'TypeError: Failed to fetch', code: '' }).retryable, true)
    assert.deepEqual(toRemoteError({ message: 'capacity_exceeded', code: 'P0001' }),
      { kind: 'validation', code: 'capacity_exceeded', message: 'No quedan plazas para ese horario. Elige otra hora o fecha.', retryable: false })
    assert.equal(toRemoteError({ message: 'permission denied for table orders', code: '42501' }).kind, 'permission')
    assert.equal(toRemoteError({ message: 'invalid_status_transition', code: 'P0001' }).kind, 'conflict')
    assert.equal(toRemoteError({ message: 'algo raro', code: 'XX000' }).kind, 'unknown')
    assert.equal(toRemoteError({ message: 'toString', code: 'P0001' }).kind, 'unknown')
  })
})

describe('pedidos conectados', () => {
  test('envía códigos y cantidades, nunca precios calculados en el navegador', () => {
    const args = buildCreateOrderArgs(draft, requestId)
    assert.deepEqual(args, {
      p_request_id: requestId, p_customer_name: 'Cliente Prueba', p_phone: '900000000',
      p_delivery_method: 'pickup', p_delivery_address: null,
      p_items: [{ dish: 'leche-tigre', presentation: 'unica', quantity: 2 }],
    })
    assert.throws(() => buildCreateOrderArgs(draft, 'no-uuid'))
  })

  test('confirma solo con la respuesta del servidor y usa su total', async () => {
    const client = fakeClient({ data: { order_id: 'abc', status: 'pending', total_cents: 3500, received_at: '2026-11-30T15:00:00Z', duplicate: false }, error: null })
    const result = await submitOrder(client, draft, requestId)
    assert.deepEqual(result, { ok: true, data: { orderId: 'abc', status: 'pending', productsTotalInCents: 3500, receivedAt: '2026-11-30T15:00:00Z', duplicate: false } })
    assert.equal(client.calls[0][1], 'create_order')
  })

  test('un corte de red o una respuesta inesperada no se presentan como pedido enviado', async () => {
    for (const response of [networkFailure, { data: null, error: { message: 'TypeError: Failed to fetch', code: '' } }, { data: { ok: true }, error: null }]) {
      const result = await submitOrder(fakeClient(response), draft, requestId)
      assert.equal(result.ok, false)
      assert.equal(result.error.retryable, true)
    }
    const rejected = await submitOrder(fakeClient({ data: null, error: { message: 'unavailable_items', code: 'P0001' } }), draft, requestId)
    assert.equal(rejected.ok, false)
    assert.equal(rejected.error.retryable, false)
  })

  test('el request_id se conserva para el mismo borrador y cambia con uno nuevo', () => {
    const values = new Map()
    const storage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
    let counter = 0
    const createId = () => `2222222${counter++}-2222-4222-8222-222222222222`
    const first = getOrderRequestId('2026-11-30T10:00:00Z', storage, createId)
    assert.equal(getOrderRequestId('2026-11-30T10:00:00Z', storage, createId), first)
    assert.notEqual(getOrderRequestId('2026-11-30T11:00:00Z', storage, createId), first)
    values.set(ORDER_SUBMISSION_KEY, '{dañado')
    assert.match(getOrderRequestId('x', storage, createId), /^2222222/)
    assert.match(getOrderRequestId('x', null, () => '33333333-3333-4333-8333-333333333333'), /^3333/)
  })
})

describe('reservas conectadas', () => {
  test('envía la solicitud y trata los errores de red como reintentables', async () => {
    const request = { requestId, name: ' Cliente ', phone: '900000000', date: '2026-12-02', time: '12:00', people: 4 }
    const client = fakeClient({ data: { reservation_id: 'r1', status: 'pending', created_at: '2026-11-30T15:00:00Z', duplicate: false }, error: null })
    const ok = await submitReservation(client, request)
    assert.equal(ok.ok, true)
    assert.equal(client.calls[0][2].p_customer_name, 'Cliente')
    const failed = await submitReservation(fakeClient(networkFailure), request)
    assert.deepEqual([failed.ok, failed.error.kind], [false, 'network'])
  })
})

describe('carta conectada', () => {
  test('convierte filas de Supabase y descarta filas incompletas', () => {
    const rows = [
      { code: 'leche-tigre', name: 'Leche de Tigre', description: null, available: true,
        dish_category_links: [{ is_primary: false, sort_order: 1, menu_categories: { code: 'copones' } },
          { is_primary: true, sort_order: 0, menu_categories: { code: 'leches' } },
          { is_primary: false, sort_order: 2, menu_categories: null }],
        dish_presentations: [{ code: 'b', name: 'B', price_cents: 200, sort_order: 1 }, { code: 'a', name: 'A', price_cents: 100, sort_order: 0 }] },
      { code: 'sin-precio', name: 'X', available: true, dish_category_links: [{ is_primary: true, sort_order: 0, menu_categories: { code: 'leches' } }], dish_presentations: [] },
      { code: 'sin-categoria', name: 'Y', available: true, dish_category_links: [], dish_presentations: [{ code: 'a', name: 'A', price_cents: 1, sort_order: 0 }] },
      null,
    ]
    assert.deepEqual(mapRemoteDishes(rows, menuCategories), [{
      id: 'leche-tigre', categoryId: 'leches', additionalCategoryIds: ['copones'], name: 'Leche de Tigre', description: '',
      available: true, presentations: [{ id: 'a', name: 'A', priceInCents: 100 }, { id: 'b', name: 'B', priceInCents: 200 }],
    }])
    assert.throws(() => mapRemoteDishes({}, menuCategories))
  })

  test('fetchRemoteMenu informa el corte de red', async () => {
    const result = await fetchRemoteMenu(fakeClient(networkFailure), menuCategories)
    assert.deepEqual([result.ok, result.error.kind], [false, 'network'])
  })

  test('el cambio de disponibilidad sin filas afectadas no se da por hecho', async () => {
    assert.equal((await setRemoteDishAvailability(fakeClient({ data: [], error: null }), 'x', false)).ok, false)
    assert.equal((await setRemoteDishAvailability(fakeClient({ data: [{ code: 'x' }], error: null }), 'x', false)).ok, true)
  })

  test('genera códigos válidos para platos nuevos', () => {
    assert.equal(createDishCode('  Ají de Gallina Ñandú! ', () => 'AB12CD'), 'aji-de-gallina-nandu-ab12cd')
    assert.equal(createDishCode('¡¡!!', () => 'x1'), 'plato-x1')
    assert.match(createDishCode('a'.repeat(200)), /^a{60}-[a-z0-9]+$/)
  })
})

describe('estados administrativos', () => {
  test('aplica el cambio solo si el estado no cambió en otra sesión', async () => {
    const client = fakeClient({ data: [{ id: 'o1' }], error: null })
    assert.equal((await updateRemoteOrderStatus(client, { id: 'o1', status: 'pending' }, 'preparing')).ok, true)
    assert.deepEqual(client.calls.slice(1), [['update', { status: 'preparing' }], ['eq', 'id', 'o1'], ['eq', 'status', 'pending'], ['select', 'id']])
    const stale = await updateRemoteReservationStatus(fakeClient({ data: [], error: null }), { id: 'r1', status: 'pending' }, 'confirmed')
    assert.deepEqual([stale.ok, stale.error.kind], [false, 'conflict'])
    const offline = await updateRemoteOrderStatus(fakeClient(networkFailure), { id: 'o1', status: 'pending' }, 'preparing')
    assert.deepEqual([offline.ok, offline.error.retryable], [false, true])
  })

  test('elimina reservas pasadas con alcance mensual opcional y valida la respuesta', async () => {
    const monthly = fakeClient({ data: 3, error: null })
    assert.deepEqual(await deletePastReservations(monthly, '2026-11'), { ok: true, data: 3 })
    assert.deepEqual(monthly.calls, [['rpc', 'delete_past_reservations', { p_month: '2026-11-01' }]])

    const all = fakeClient({ data: 0, error: null })
    assert.deepEqual(await deletePastReservations(all), { ok: true, data: 0 })
    assert.deepEqual(all.calls[0], ['rpc', 'delete_past_reservations', { p_month: null }])
    assert.equal((await deletePastReservations(fakeClient({ data: null, error: null }))).ok, false)
    assert.equal((await deletePastReservations(fakeClient({ data: 1, error: null }), '2026-13')).error.code, 'invalid_month')
  })
})

describe('menuStore en modo conectado', () => {
  test('conserva la carta anterior si falla la red y la reemplaza al recuperarse', async () => {
    const store = await import('../src/data/menuStore.ts?remote-test')
    let calls = 0
    let fail = true
    const changed = menuDishes.map((dish) => dish.id === 'leche-tigre' ? { ...dish, available: false } : dish)
    store.configureMenuSource(async () => {
      calls += 1
      return fail ? { ok: false, error: toRemoteError(new TypeError('Failed to fetch')) } : { ok: true, data: changed }
    })
    assert.equal(store.getMenuSyncState().status, 'loading')
    await store.refreshMenu()
    assert.equal(store.getMenuSyncState().status, 'error')
    assert.equal(store.getMenuSnapshot(), menuDishes)
    assert.throws(() => store.setMenuDishes(menuDishes), /conectada/)

    fail = false
    const [first, second] = [store.refreshMenu(), store.refreshMenu()]
    assert.equal(first, second, 'las recargas simultáneas comparten la petición')
    await first
    assert.equal(store.getMenuSyncState().status, 'ready')
    assert.equal(store.getMenuSnapshot().find((dish) => dish.id === 'leche-tigre').available, false)
    assert.ok(calls >= 2)

    store.configureMenuSource(null)
    assert.deepEqual(store.getMenuSyncState(), { mode: 'local' })
    assert.equal(store.refreshMenu(), null)
  })
})
