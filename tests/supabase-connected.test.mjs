// Días 48–52: seed de la carta, carta conectada, pedidos, reservas y estados sobre
// PostgreSQL embebido (PGlite) con las migraciones reales. Datos ficticios.
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { before, describe, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { menuCategories, menuDishes } from '../src/data/menu.ts'
import { mapRemoteDishes } from '../src/data/remote/menuRemote.ts'
import { mapRemoteOrders, mapRemoteReservations } from '../src/data/remote/adminRemote.ts'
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
const staffWithoutRole = { role: 'authenticated', claims: { role: 'authenticated', app_metadata: {} } }

// Misma forma que devuelve PostgREST con remoteMenuSelect (embebidos anidados).
const menuQuery = `
  select coalesce(json_agg(json_build_object(
    'code', d.code, 'name', d.name, 'description', d.description, 'available', d.available, 'sort_order', d.sort_order,
    'dish_category_links', (select coalesce(json_agg(json_build_object('is_primary', l.is_primary, 'sort_order', l.sort_order,
        'menu_categories', (select json_build_object('code', c.code) from public.menu_categories c where c.id = l.category_id))), '[]')
      from public.dish_category_links l where l.dish_id = d.id),
    'dish_presentations', (select coalesce(json_agg(json_build_object('code', p.code, 'name', p.name,
        'price_cents', p.price_cents, 'sort_order', p.sort_order)), '[]')
      from public.dish_presentations p where p.dish_id = d.id)
  ) order by d.sort_order, d.code), '[]') as rows
  from public.dishes d`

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

const readMenu = () => db.query(menuQuery).then(({ rows }) => mapRemoteDishes(rows[0].rows, menuCategories))
const limaDate = (offsetDays) => db.query(`select ((now() at time zone 'America/Lima')::date + $1::int)::text as day`, [offsetDays])
  .then(({ rows }) => rows[0].day)
// Teléfono distinto por defecto: el servidor admite una sola reserva pendiente por teléfono y fecha.
const randomPhone = () => `9${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`
const reserve = (date, time, people, requestId = crypto.randomUUID(), name = 'Cliente Prueba', phone = randomPhone()) => db.query(
  'select public.create_reservation($1, $2, $3, $4::date, $5::time, $6) as result',
  [requestId, name, phone, date, time, people]).then(({ rows }) => rows[0].result)
const withClientIp = async (ip, fn) => {
  await db.query("select set_config('request.headers', $1, false)", [JSON.stringify(ip ? { 'x-forwarded-for': `${ip}, 10.0.0.1` } : {})])
  try {
    return await fn()
  } finally {
    await db.query("select set_config('request.headers', '', false)")
  }
}
const saveDish = (code, create, name, category, price, description = '') => db.query(
  'select public.admin_save_dish($1, $2, $3, $4, $5, $6) as result', [code, create, name, description, category, price])

before(async () => {
  db = await PGlite.create()
  await db.exec(supabaseStub)
  const files = (await readdir(migrationsDir)).filter((name) => name.endsWith('.sql')).sort()
  for (const file of files) await db.exec(await readFile(new URL(file, migrationsDir), 'utf8'))
  await db.exec(buildMenuSeed())
})

describe('seed de la carta', () => {
  test('el archivo supabase/seed.sql está al día con src/data/menu.ts', async () => {
    const committed = await readFile(new URL('../supabase/seed.sql', import.meta.url), 'utf8')
    assert.equal(committed, buildMenuSeed(), 'Ejecuta npm run seed:generate')
  })

  test('carga 35 categorías, 173 productos y 270 presentaciones', async () => {
    const { rows } = await db.query(`select (select count(*)::int from public.menu_categories) as categories,
      (select count(*)::int from public.dishes) as dishes, (select count(*)::int from public.dish_presentations) as presentations`)
    assert.deepEqual(rows[0], { categories: 35, dishes: 173, presentations: 270 })
  })

  test('la carta leída por el visitante coincide con la carta de la web', async () => {
    const remote = await as(anon, readMenu)
    assert.deepEqual(remote, menuDishes.map((dish) => ({ ...dish, additionalCategoryIds: dish.additionalCategoryIds ?? [] })))
  })

  test('es idempotente y no reactiva platos desactivados', async () => {
    await db.query("update public.dishes set available = false where code = 'jalea-arrecife'")
    await db.exec(buildMenuSeed())
    const { rows } = await db.query(`select (select count(*)::int from public.dishes) as dishes,
      (select count(*)::int from public.dish_category_links) as links,
      (select available from public.dishes where code = 'jalea-arrecife') as available`)
    const links = menuDishes.reduce((total, dish) => total + 1 + (dish.additionalCategoryIds?.length ?? 0), 0)
    assert.deepEqual(rows[0], { dishes: 173, links, available: false })
    await db.query("update public.dishes set available = true where code = 'jalea-arrecife'")
  })
})

describe('carta conectada (día 49)', () => {
  test('un cambio de disponibilidad y precio del administrador se ve en otra sesión', async () => {
    await as(admin, async () => {
      const result = await db.query("update public.dishes set available = false where code = 'leche-pantera' returning code")
      assert.equal(result.rows.length, 1)
      await saveDish('leche-tigre', false, 'Leche de Tigre', 'leches', 1990)
    })
    const visitor = await as(anon, readMenu)
    assert.equal(visitor.some((dish) => dish.id === 'leche-pantera'), false)
    assert.equal(visitor.find((dish) => dish.id === 'leche-tigre').presentations[0].priceInCents, 1990)
    const staff = await as(admin, readMenu)
    assert.equal(staff.find((dish) => dish.id === 'leche-pantera').available, false)

    await as(anon, () => assert.rejects(db.query(`select public.create_order($1, 'Cliente Prueba', '900000000', 'pickup', null,
      '[{"dish":"leche-pantera","presentation":"unica","quantity":1}]'::jsonb)`, [crypto.randomUUID()]), /unavailable_items/))
    const order = await as(anon, () => db.query(`select public.create_order($1, 'Cliente Prueba', '900000000', 'pickup', null,
      '[{"dish":"leche-tigre","presentation":"unica","quantity":2}]'::jsonb) as result`, [crypto.randomUUID()]))
    assert.equal(order.rows[0].result.total_cents, 3980)

    await as(admin, async () => {
      await db.query("update public.dishes set available = true where code = 'leche-pantera'")
      await saveDish('leche-tigre', false, 'Leche de Tigre', 'leches', 1750)
    })
  })

  test('admin_save_dish crea y edita atómicamente; cambia solo la primera presentación', async () => {
    await as(admin, async () => {
      await saveDish('plato-prueba-abc123', true, 'Plato Prueba', 'causas', 2500, 'Ficticio')
      await assert.rejects(saveDish('plato-prueba-abc123', true, 'Otro', 'causas', 1), /duplicate_dish_code/)
      await saveDish('cebiche-pescado', false, 'Cebiche de Pescado', 'cebiches', 3300)
    })
    const menu = await as(admin, readMenu)
    const created = menu.find((dish) => dish.id === 'plato-prueba-abc123')
    assert.deepEqual({ ...created }, {
      id: 'plato-prueba-abc123', categoryId: 'causas', additionalCategoryIds: [], name: 'Plato Prueba',
      description: 'Ficticio', available: true, presentations: [{ id: 'unica', name: 'Única', priceInCents: 2500 }],
    })
    const cebiche = menu.find((dish) => dish.id === 'cebiche-pescado')
    const original = menuDishes.find((dish) => dish.id === 'cebiche-pescado')
    assert.equal(cebiche.categoryId, 'cebiches')
    assert.deepEqual(cebiche.presentations.map((option) => option.priceInCents),
      [3300, ...original.presentations.slice(1).map((option) => option.priceInCents)])
    assert.equal(menu.at(-1).id, 'plato-prueba-abc123', 'los platos nuevos van al final de la carta')
  })

  test('admin_save_dish valida datos y rechaza a visitantes y personal sin rol', async () => {
    await as(admin, async () => {
      await assert.rejects(saveDish('Mal Codigo', true, 'X', 'causas', 1), /invalid_dish_code/)
      await assert.rejects(saveDish('nuevo-x', true, '  ', 'causas', 1), /invalid_dish_name/)
      await assert.rejects(saveDish('nuevo-x', true, 'X', 'no-existe', 1), /invalid_category/)
      await assert.rejects(saveDish('nuevo-x', true, 'X', 'causas', -1), /invalid_price/)
      await assert.rejects(saveDish('no-existe-x', false, 'X', 'causas', 1), /dish_not_found/)
    })
    await as(anon, () => assert.rejects(saveDish('nuevo-y', true, 'X', 'causas', 1), /permission denied/))
    await as(staffWithoutRole, () => assert.rejects(saveDish('nuevo-y', true, 'X', 'causas', 1), /forbidden/))
  })
})

describe('reservas conectadas (día 51)', () => {
  test('valida fecha, horario y personas en el servidor', async () => {
    const tomorrow = await limaDate(1)
    await as(anon, async () => {
      for (const [date, time, people, error] of [
        [await limaDate(-1), '12:00', 2, /invalid_visit_date/],
        [await limaDate(400), '12:00', 2, /invalid_visit_date/],
        [tomorrow, '10:59', 2, /invalid_visit_time/],
        [tomorrow, '17:00', 2, /invalid_visit_time/],
        [tomorrow, '12:00:30', 2, /invalid_visit_time/],
        [tomorrow, '12:00', 0, /invalid_people/],
        [tomorrow, '12:00', 11, /invalid_people/],
      ]) await assert.rejects(reserve(date, time, people), error)
      await assert.rejects(reserve(tomorrow, '12:00', 2, crypto.randomUUID(), ' '), /invalid_customer_name/)
      const ok = await reserve(tomorrow, '16:59', 10)
      assert.equal(ok.status, 'pending')
    })
  })

  test('hoy no acepta una hora que ya pasó en Lima', async () => {
    const { rows } = await db.query(`select to_char(now() at time zone 'America/Lima', 'HH24:MI') as now`)
    if (rows[0].now < '11:01') return // Antes de abrir no hay hora pasada dentro del horario.
    const today = await limaDate(0)
    await as(anon, () => assert.rejects(reserve(today, '11:00', 2), /invalid_visit_time/))
  })

  test('un reintento con el mismo request_id no duplica la reserva', async () => {
    const date = await limaDate(2)
    const requestId = crypto.randomUUID()
    const first = await as(anon, () => reserve(date, '13:00', 3, requestId))
    const retry = await as(anon, () => reserve(date, '13:00', 3, requestId))
    assert.equal(retry.duplicate, true)
    assert.equal(retry.reservation_id, first.reservation_id)
    const { rows } = await db.query('select count(*)::int as total from public.reservations where request_id = $1', [requestId])
    assert.equal(rows[0].total, 1)
  })

  test('sin reglas confirmadas no limita capacidad; con capacidad configurada rechaza la sobreventa', async () => {
    const date = await limaDate(3)
    await as(anon, async () => {
      for (let index = 0; index < 15; index += 1) await reserve(date, '14:00', 10)
    })
    const day = await limaDate(4)
    await as(admin, () => db.query('update public.reservation_policy set capacity_people = 10, visit_minutes = 120'))
    await as(anon, async () => {
      await reserve(day, '12:00', 6)
      await reserve(day, '13:00', 4)
      await assert.rejects(reserve(day, '13:30', 1), /capacity_exceeded/)
      await assert.rejects(reserve(day, '11:30', 1), /capacity_exceeded/)
      await reserve(day, '15:00', 10) // No coincide con ninguna visita anterior (duración de 120 min).
    })
    const { rows } = await db.query("select id from public.reservations where visit_date = $1::date and visit_time = '13:00'", [day])
    await as(admin, () => db.query("update public.reservations set status = 'cancelled' where id = $1", [rows[0].id]))
    await as(anon, () => reserve(day, '12:30', 4)) // La cancelación libera plazas: 6 (12:00) + 4.
    await as(admin, () => db.query('update public.reservation_policy set capacity_people = null, visit_minutes = null'))
  })

  test('una sola reserva pendiente por teléfono y fecha, aunque se escriba distinto', async () => {
    const date = await limaDate(5)
    await as(anon, async () => {
      await reserve(date, '12:00', 2, crypto.randomUUID(), 'Cliente', '+51 922 798 039')
      await assert.rejects(reserve(date, '15:00', 4, crypto.randomUUID(), 'Otro nombre', '922798039'), /reservation_already_pending/)
      await reserve(await limaDate(6), '12:00', 2, crypto.randomUUID(), 'Cliente', '922798039') // Otro día sí.
    })
    const { rows } = await db.query("select id from public.reservations where visit_date = $1::date and phone = '+51 922 798 039'", [date])
    await as(admin, () => db.query("update public.reservations set status = 'cancelled' where id = $1", [rows[0].id]))
    await as(anon, () => reserve(date, '15:00', 4, crypto.randomUUID(), 'Cliente', '922798039')) // Cancelada: ya no bloquea.
  })

  test('como máximo 5 reservas por IP en 24 h; la IP se guarda cifrada y se borra a las 48 h', async () => {
    const date = await limaDate(7)
    const ids = await withClientIp('203.0.113.7', () => as(anon, async () => {
      const created = []
      for (let index = 0; index < 5; index += 1) created.push((await reserve(date, '12:00', 2)).reservation_id)
      await assert.rejects(reserve(date, '12:00', 2), /too_many_reservations/)
      return created
    }))
    await withClientIp('203.0.113.8', () => as(anon, () => reserve(date, '12:00', 2))) // Otra IP sí.
    await withClientIp(null, () => as(anon, () => reserve(date, '12:00', 2))) // Sin cabecera no se limita.
    const { rows } = await db.query('select client_ip_hash from public.reservations where id = any($1::uuid[])', [ids])
    assert.ok(rows.every((row) => /^[0-9a-f]{64}$/.test(row.client_ip_hash) && !row.client_ip_hash.includes('203')))
    await as(anon, () => assert.rejects(db.query('select * from private.app_secrets'), /permission denied/))
    // Pasadas 48 h el hash se borra y la IP vuelve a poder reservar.
    await db.query("update public.reservations set created_at = now() - interval '49 hours' where id = any($1::uuid[])", [ids])
    await withClientIp('203.0.113.7', () => as(anon, () => reserve(date, '12:00', 2)))
    const purged = await db.query('select count(*)::int as total from public.reservations where id = any($1::uuid[]) and client_ip_hash is not null', [ids])
    assert.equal(purged.rows[0].total, 0)
  })

  test('la política de reservas solo la ve y cambia el administrador', async () => {
    await as(anon, () => assert.rejects(db.query('select * from public.reservation_policy'), /permission denied/))
    await as(staffWithoutRole, async () => {
      const { rows } = await db.query('select count(*)::int as total from public.reservation_policy')
      assert.equal(rows[0].total, 0)
    })
    await as(admin, async () => {
      await assert.rejects(db.query('update public.reservation_policy set max_people = 11'), /check constraint/)
      await assert.rejects(db.query('update public.reservation_policy set id = false'), /permission denied/)
    })
  })
})

describe('estados administrativos conectados (día 52)', () => {
  test('el control optimista impide aplicar un cambio sobre un estado ya modificado', async () => {
    const order = await as(anon, () => db.query(`select public.create_order($1, 'Cliente Prueba', '900000000', 'pickup', null,
      '[{"dish":"jalea-arrecife","presentation":"unica","quantity":1}]'::jsonb) as result`, [crypto.randomUUID()]))
    const id = order.rows[0].result.order_id
    // Dos sesiones vieron el pedido como pendiente; la segunda llega tarde.
    const update = (from, to) => db.query('update public.orders set status = $1 where id = $2 and status = $3 returning id', [to, id, from])
    await as(admin, async () => {
      assert.equal((await update('pending', 'preparing')).rows.length, 1)
      assert.equal((await update('pending', 'preparing')).rows.length, 0)
      assert.equal((await update('pending', 'cancelled')).rows.length, 0)
      assert.equal((await update('preparing', 'delivered')).rows.length, 1)
    })
  })

  test('las filas del servicio se convierten al formato del panel', async () => {
    const orders = await as(admin, () => db.query(`select coalesce(json_agg(json_build_object('id', o.id, 'received_at', o.received_at,
      'customer_name', o.customer_name, 'phone', o.phone, 'delivery_method', o.delivery_method, 'delivery_address', o.delivery_address,
      'status', o.status, 'total_cents', o.total_cents, 'order_items', (select json_agg(json_build_object('id', i.id, 'dish_name', i.dish_name,
      'presentation_name', i.presentation_name, 'quantity', i.quantity, 'unit_price_cents', i.unit_price_cents)) from public.order_items i
      where i.order_id = o.id))), '[]') as rows from public.orders o`))
    const mapped = mapRemoteOrders(orders.rows[0].rows)
    assert.ok(mapped.length > 0)
    for (const order of mapped) {
      assert.equal(order.items.reduce((total, item) => total + item.quantity * item.unitPriceInCents, 0), order.totalInCents)
    }
    const reservations = await as(admin, () => db.query(`select json_agg(json_build_object('id', id, 'visit_date', visit_date,
      'visit_time', visit_time, 'customer_name', customer_name, 'phone', phone, 'people', people, 'status', status)) as rows from public.reservations`))
    const mappedReservations = mapRemoteReservations(reservations.rows[0].rows)
    assert.ok(mappedReservations.length > 0)
    assert.ok(mappedReservations.every((reservation) => /^\d{2}:\d{2}$/.test(reservation.time)))
  })
})
