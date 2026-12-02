// Días 55–56: integración de flujo completo, sin Supabase real.
// Cliente (sesión anónima) → servicio (PostgreSQL embebido con las migraciones y RLS reales)
// → panel (dos sesiones administradoras). Usa los mismos módulos de datos que la web
// (submitOrder, fetchAdminOrders, updateRemoteOrderStatus…) a través de un adaptador
// mínimo con la interfaz de supabase-js. Datos ficticios.
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { before, describe, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { menuDishes } from '../src/data/menu.ts'
import { createOrderDraft } from '../src/data/orderDraft.ts'
import { getOrderRequestId, submitOrder } from '../src/data/remote/orderRemote.ts'
import { submitReservation } from '../src/data/remote/reservationRemote.ts'
import {
  fetchAdminOrders, fetchAdminReservations, updateRemoteOrderStatus, updateRemoteReservationStatus,
} from '../src/data/remote/adminRemote.ts'
import { buildMenuSeed } from '../scripts/generate-menu-seed.ts'

const migrationsDir = new URL('../supabase/migrations/', import.meta.url)
const supabaseStub = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  grant usage on schema auth to anon, authenticated;
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
  $$;
`
const anon = { role: 'anon' }
const admin = { role: 'authenticated', claims: { role: 'authenticated', app_metadata: { role: 'admin' } } }
// Claves foráneas de los embebidos que usa la web (PostgREST las deduce del esquema).
const embeddedForeignKeys = { order_items: 'order_id' }

let db

async function as(actor, fn) {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify(actor.claims ?? { role: 'anon' })])
  await db.exec(`set role ${actor.role}`)
  try {
    return await fn()
  } finally {
    await db.exec('reset role')
  }
}

/** Resultado con la forma de supabase-js: { data, error }. */
function execute(actor, sql, params, pick) {
  return as(actor, () => db.query(sql, params)).then(
    ({ rows }) => ({ data: pick(rows), error: null }),
    (error) => ({ data: null, error: { message: error.message, code: error.code ?? '' } }),
  )
}

function splitTopLevel(value) {
  const parts = []
  let depth = 0
  let current = ''
  for (const char of value) {
    if (char === ',' && depth === 0) { parts.push(current); current = ''; continue }
    if (char === '(') depth += 1
    if (char === ')') depth -= 1
    current += char
  }
  return [...parts, current].map((part) => part.trim()).filter(Boolean)
}

function selectColumns(select) {
  return splitTopLevel(select).map((column) => {
    const embedded = /^(\w+)\((.*)\)$/.exec(column)
    if (!embedded) return `t.${column}`
    const [, relation, inner] = embedded
    const fields = splitTopLevel(inner).map((field) => `'${field}', r.${field}`).join(', ')
    return `(select coalesce(json_agg(json_build_object(${fields})), '[]'::json) from public.${relation} r
      where r.${embeddedForeignKeys[relation]} = t.id) as ${relation}`
  }).join(', ')
}

/** Constructor encadenable que cubre las consultas del panel (select, update, eq, in, order, limit). */
function queryBuilder(actor, table) {
  const state = { select: null, update: null, filters: [], orders: [], limit: null }
  const builder = {
    select(columns) { state.select = columns; return builder },
    update(values) { state.update = values; return builder },
    eq(column, value) { state.filters.push({ column, value, op: '=' }); return builder },
    in(column, values) { state.filters.push({ column, value: values, op: 'in' }); return builder },
    order(column, options = {}) { state.orders.push(`t.${column} ${options.ascending === false ? 'desc' : 'asc'}`); return builder },
    limit(count) { state.limit = count; return builder },
    then(resolve, reject) {
      const params = []
      const where = state.filters.map(({ column, value, op }) => {
        params.push(value)
        return op === 'in' ? `t.${column} = any($${params.length}::text[])` : `t.${column} = $${params.length}`
      })
      const whereSql = where.length ? `where ${where.join(' and ')}` : ''
      let sql
      if (state.update) {
        const sets = Object.entries(state.update).map(([column, value]) => { params.push(value); return `${column} = $${params.length}` })
        sql = `with t as (update public.${table} t set ${sets.join(', ')} ${whereSql} returning ${state.select ?? 'id'})
          select coalesce(json_agg(t), '[]'::json) as rows from t`
      } else {
        const orderSql = state.orders.length ? `order by ${state.orders.join(', ')}` : ''
        const limitSql = state.limit ? `limit ${Number(state.limit)}` : ''
        sql = `select coalesce(json_agg(x), '[]'::json) as rows from (
          select ${selectColumns(state.select ?? '*')} from public.${table} t ${whereSql} ${orderSql} ${limitSql}) x`
      }
      return execute(actor, sql, params, (rows) => rows[0].rows).then(resolve, reject)
    },
  }
  return builder
}

/** Una «sesión» del navegador: cliente anónimo o personal con rol admin. */
function session(actor) {
  return {
    from: (table) => queryBuilder(actor, table),
    rpc(name, args) {
      const keys = Object.keys(args)
      const values = keys.map((key) => (typeof args[key] === 'object' && args[key] !== null ? JSON.stringify(args[key]) : args[key]))
      const sql = `select public.${name}(${keys.map((key, index) => `${key} => $${index + 1}`).join(', ')}) as result`
      return execute(actor, sql, values, (rows) => rows[0].result)
    },
  }
}

const memoryStorage = () => {
  const values = new Map()
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
}
const limaDate = (offsetDays) => db.query(`select ((now() at time zone 'America/Lima')::date + $1::int)::text as day`, [offsetDays])
  .then(({ rows }) => rows[0].day)

before(async () => {
  db = await PGlite.create()
  await db.exec(supabaseStub)
  const files = (await readdir(migrationsDir)).filter((name) => name.endsWith('.sql')).sort()
  for (const file of files) await db.exec(await readFile(new URL(file, migrationsDir), 'utf8'))
  await db.exec(buildMenuSeed())
})

describe('día 55: cliente hace un pedido → el personal lo recibe y lo procesa', () => {
  const cliente = () => session(anon)
  const cebiche = menuDishes.find((dish) => dish.id === 'cebiche-pescado')
  const items = [
    { dishId: 'jalea-arrecife', presentationId: 'unica', quantity: 1 },
    { dishId: 'cebiche-pescado', presentationId: cebiche.presentations[0].id, quantity: 2 },
  ]
  const customer = { name: 'Cliente Integración', phone: '+51 900 111 222', deliveryMethod: 'delivery', address: 'Calle Ficticia 123, Comas' }

  test('flujo completo con dos sesiones administradoras', async () => {
    // 1. Cliente: arma el pedido como en /pedidos y lo envía.
    const draft = createOrderDraft(items, customer)
    const storage = memoryStorage()
    const requestId = getOrderRequestId(draft.savedAt, storage)
    const sent = await submitOrder(cliente(), draft, requestId)
    assert.equal(sent.ok, true, JSON.stringify(sent))
    assert.equal(sent.data.status, 'pending')
    assert.equal(sent.data.duplicate, false)
    assert.equal(sent.data.productsTotalInCents, draft.productsTotalInCents, 'el servidor recalcula el mismo total que vio el cliente')

    // 2. Reintento (p. ej. se perdió la respuesta y recargó): mismo request_id, sin duplicar.
    assert.equal(getOrderRequestId(draft.savedAt, storage), requestId)
    const retry = await submitOrder(cliente(), draft, requestId)
    assert.equal(retry.ok, true)
    assert.equal(retry.data.duplicate, true)
    assert.equal(retry.data.orderId, sent.data.orderId)

    // 3. El cliente no puede leer pedidos (RLS / permisos).
    const leak = await fetchAdminOrders(cliente())
    assert.equal(leak.ok, false)
    assert.equal(leak.error.kind, 'permission')

    // 4. Dos sesiones del panel cargan la lista y ven el pedido completo.
    const panelA = session(admin)
    const panelB = session(admin)
    const listA = await fetchAdminOrders(panelA)
    const listB = await fetchAdminOrders(panelB)
    assert.equal(listA.ok && listB.ok, true)
    const orderA = listA.data.find((order) => order.id === sent.data.orderId)
    const orderB = listB.data.find((order) => order.id === sent.data.orderId)
    assert.ok(orderA, 'el pedido llega al panel')
    assert.equal(listA.data.filter((order) => order.id === sent.data.orderId).length, 1, 'aparece una sola vez')
    assert.deepEqual(
      { name: orderA.customerName, phone: orderA.customerPhone, method: orderA.deliveryMethod, address: orderA.deliveryAddress, status: orderA.status },
      { name: 'Cliente Integración', phone: '+51 900 111 222', method: 'delivery', address: 'Calle Ficticia 123, Comas', status: 'pending' },
    )
    assert.equal(orderA.totalInCents, draft.productsTotalInCents)
    assert.deepEqual(
      orderA.items.map((item) => [item.name, item.quantity, item.unitPriceInCents]).sort(),
      draft.items.map((item) => [item.name, item.quantity, item.unitPriceInCents]).sort(),
    )

    // 5. A pasa el pedido a «en preparación»; B, con la lista vieja, intenta cancelarlo → conflicto.
    assert.deepEqual(await updateRemoteOrderStatus(panelA, orderA, 'preparing'), { ok: true, data: null })
    const stale = await updateRemoteOrderStatus(panelB, orderB, 'cancelled')
    assert.equal(stale.ok, false)
    assert.equal(stale.error.kind, 'conflict')
    assert.equal(stale.error.code, 'stale_status')

    // 6. B recarga y ve el estado actual; A lo entrega.
    const reloadB = await fetchAdminOrders(panelB)
    const current = reloadB.data.find((order) => order.id === sent.data.orderId)
    assert.equal(current.status, 'preparing')
    assert.deepEqual(await updateRemoteOrderStatus(panelA, current, 'delivered'), { ok: true, data: null })

    // 7. Un pedido entregado no puede volver atrás.
    const back = await updateRemoteOrderStatus(panelB, { id: current.id, status: 'delivered' }, 'pending')
    assert.equal(back.ok, false)
    assert.equal(back.error.code, 'invalid_status_transition')
    const final = await fetchAdminOrders(panelA)
    assert.equal(final.data.find((order) => order.id === sent.data.orderId).status, 'delivered')
  })

  test('recojo en tienda: no guarda dirección y se puede cancelar desde pendiente', async () => {
    const draft = createOrderDraft([{ dishId: 'leche-tigre', presentationId: 'unica', quantity: 1 }],
      { name: 'Cliente Recojo', phone: '900000000', deliveryMethod: 'pickup', address: 'no debe guardarse' })
    const sent = await submitOrder(cliente(), draft, crypto.randomUUID())
    assert.equal(sent.ok, true)
    const panel = session(admin)
    const order = (await fetchAdminOrders(panel)).data.find((row) => row.id === sent.data.orderId)
    assert.equal(order.deliveryMethod, 'pickup')
    assert.equal(order.deliveryAddress, undefined)
    assert.equal((await updateRemoteOrderStatus(panel, order, 'cancelled')).ok, true)
    // Los cancelados salen de la lista del panel.
    assert.equal((await fetchAdminOrders(panel)).data.some((row) => row.id === sent.data.orderId), false)
  })
})

describe('día 56: cliente reserva → el personal confirma', () => {
  test('flujo completo con dos sesiones administradoras', async () => {
    const cliente = session(anon)
    const date = await limaDate(1)
    const request = { requestId: crypto.randomUUID(), name: '  Cliente Reserva  ', phone: ' +51 900 333 444 ', date, time: '13:30', people: 4 }

    // 1. Cliente envía la solicitud; un reintento no la duplica.
    const sent = await submitReservation(cliente, request)
    assert.equal(sent.ok, true, JSON.stringify(sent))
    assert.equal(sent.data.status, 'pending')
    const retry = await submitReservation(cliente, request)
    assert.equal(retry.data.duplicate, true)
    assert.equal(retry.data.reservationId, sent.data.reservationId)

    // 2. El cliente no puede leer reservas.
    const leak = await fetchAdminReservations(cliente)
    assert.equal(leak.ok, false)
    assert.equal(leak.error.kind, 'permission')

    // 3. Dos sesiones del panel la ven, con los datos limpios.
    const panelA = session(admin)
    const panelB = session(admin)
    const seenA = (await fetchAdminReservations(panelA)).data.find((row) => row.id === sent.data.reservationId)
    const seenB = (await fetchAdminReservations(panelB)).data.find((row) => row.id === sent.data.reservationId)
    assert.deepEqual(
      { ...seenA, id: undefined },
      { id: undefined, date, time: '13:30', customerName: 'Cliente Reserva', customerPhone: '+51 900 333 444', people: 4, status: 'pending' },
    )

    // 4. A confirma; B, con la lista vieja, intenta cancelar → conflicto, recarga y ve «confirmada».
    assert.deepEqual(await updateRemoteReservationStatus(panelA, seenA, 'confirmed'), { ok: true, data: null })
    const stale = await updateRemoteReservationStatus(panelB, seenB, 'cancelled')
    assert.equal(stale.ok, false)
    assert.equal(stale.error.code, 'stale_status')
    const reloaded = (await fetchAdminReservations(panelB)).data.find((row) => row.id === sent.data.reservationId)
    assert.equal(reloaded.status, 'confirmed')

    // 5. Una reserva confirmada ya no cambia de estado (regla del servidor).
    const after = await updateRemoteReservationStatus(panelB, reloaded, 'cancelled')
    assert.equal(after.ok, false)
    assert.equal(after.error.code, 'invalid_status_transition')
  })

  test('una solicitud fuera del horario o con más de 10 personas nunca llega al panel', async () => {
    const cliente = session(anon)
    const date = await limaDate(2)
    const late = await submitReservation(cliente, { requestId: crypto.randomUUID(), name: 'Tarde', phone: '900000000', date, time: '17:00', people: 2 })
    const big = await submitReservation(cliente, { requestId: crypto.randomUUID(), name: 'Grupo', phone: '900000000', date, time: '12:00', people: 11 })
    assert.deepEqual([late.ok, late.error.code, big.ok, big.error.code], [false, 'invalid_visit_time', false, 'invalid_people'])
    const panel = (await fetchAdminReservations(session(admin))).data
    assert.equal(panel.some((row) => row.customerName === 'Tarde' || row.customerName === 'Grupo'), false)
  })
})
