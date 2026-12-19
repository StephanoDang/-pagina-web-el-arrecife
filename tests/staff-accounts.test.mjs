// Cuentas del equipo (17/12): registro, aprobación del gerente y permisos de gerente y
// trabajador. Migraciones sobre PGlite con un esquema auth mínimo que incluye auth.users,
// para que se cree el disparador de alta. Datos ficticios.
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { before, describe, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

const migrationsDir = new URL('../supabase/migrations/', import.meta.url)

const supabaseStub = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  grant usage on schema auth to anon, authenticated;
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
  $$;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb,
    raw_app_meta_data jsonb
  );
`

const ids = {
  legacyAdmin: '00000000-0000-4000-8000-0000000000a0',
  managerRequest: '00000000-0000-4000-8000-0000000000a1',
  worker: '00000000-0000-4000-8000-0000000000a2',
  noName: '00000000-0000-4000-8000-0000000000a3',
  cleanupWorker: '00000000-0000-4000-8000-0000000000a4',
}

const seed = `
  insert into public.menu_categories (code, name) values ('leches', 'Leches'), ('fondos', 'Fondos');
  insert into public.dishes (code, name, available) values ('leche-tigre', 'Leche de Tigre', true);
  insert into public.dish_presentations (dish_id, code, name, price_cents)
  select id, 'unica', 'Única', 1750 from public.dishes where code = 'leche-tigre';
  insert into public.dish_category_links (dish_id, category_id, is_primary)
  select d.id, c.id, true from public.dishes d, public.menu_categories c where c.code = 'leches';
  insert into public.orders (customer_name, phone, delivery_method, subtotal_cents, total_cents)
  values ('Cliente Prueba', '900000000', 'pickup', 1750, 1750);
`

const user = (id) => ({ role: 'authenticated', claims: { role: 'authenticated', sub: id, app_metadata: {} } })
const legacyAdmin = { role: 'authenticated', claims: { role: 'authenticated', sub: ids.legacyAdmin, app_metadata: { role: 'admin' } } }
const anon = { role: 'anon' }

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

const signUp = (id, email, meta) => db.query('insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)', [id, email, meta])
const access = () => db.query('select public.current_staff_access() as a').then(({ rows }) => rows[0].a)
const setAccess = (id, status, role = null) => db.query('select public.set_staff_access($1, $2, $3) as r', [id, status, role]).then(({ rows }) => rows[0].r)
const countOrders = () => db.query('select count(*)::int as n from public.orders').then(({ rows }) => rows[0].n)
const saveDish = (price) => db.query("select public.admin_save_dish('leche-tigre', false, 'Leche de Tigre', '', 'leches', $1)", [price])
const priceOf = () => db.query("select price_cents from public.dish_presentations where code = 'unica'").then(({ rows }) => rows[0].price_cents)
const deletePastReservations = (month = null) => db.query('select public.delete_past_reservations($1::date) as deleted', [month]).then(({ rows }) => rows[0].deleted)

function monthOffset(date, offset) {
  const [year, month] = date.slice(0, 7).split('-').map(Number)
  return new Date(Date.UTC(year, month - 1 + offset, 1)).toISOString().slice(0, 7)
}

before(async () => {
  db = await PGlite.create()
  await db.exec(supabaseStub)
  // Cuenta creada antes de la migración con el rol admin de Supabase.
  await db.query("insert into auth.users (id, email, raw_app_meta_data) values ($1, 'gerente@example.com', '{\"role\":\"admin\"}')", [ids.legacyAdmin])
  const files = (await readdir(migrationsDir)).filter((name) => name.endsWith('.sql')).sort()
  for (const file of files) await db.exec(await readFile(new URL(file, migrationsDir), 'utf8'))
  await db.exec(seed)
})

describe('registro y aprobación del equipo', () => {
  test('la cuenta admin existente pasa a gerente aprobado', async () => {
    const { rows } = await db.query('select role, status from public.staff_members where user_id = $1', [ids.legacyAdmin])
    assert.deepEqual(rows[0], { role: 'manager', status: 'approved' })
    assert.deepEqual(await as(legacyAdmin, access), { status: 'approved', role: 'manager', full_name: 'gerente', requested_role: 'manager' })
  })

  test('una cuenta nueva queda pendiente con lo que pidió, aunque intente darse permisos', async () => {
    await signUp(ids.managerRequest, 'ana@example.com', { full_name: '  Ana Torres ', phone: '987654321', requested_role: 'manager', role: 'admin', status: 'approved' })
    await signUp(ids.worker, 'luis@example.com', { full_name: 'Luis Ramos', phone: '912345678', requested_role: 'staff' })
    await signUp(ids.noName, 'sin.nombre@example.com', { requested_role: 'jefe' })
    const { rows } = await db.query('select user_id, full_name, phone, requested_role, role, status from public.staff_members where user_id <> $1 order by email', [ids.legacyAdmin])
    assert.deepEqual(rows.map((r) => [r.full_name, r.phone, r.requested_role, r.role, r.status]), [
      ['Ana Torres', '987654321', 'manager', null, 'pending'],
      ['Luis Ramos', '912345678', 'staff', null, 'pending'],
      ['sin.nombre', '', 'staff', null, 'pending'],
    ])
  })

  test('una cuenta pendiente no lee pedidos ni cambia la carta, y solo ve su propia solicitud', async () => {
    await as(user(ids.managerRequest), async () => {
      assert.equal((await access()).status, 'pending')
      assert.equal(await countOrders(), 0)
      const { rows } = await db.query('select user_id from public.staff_members')
      assert.deepEqual(rows.map((r) => r.user_id), [ids.managerRequest])
      await assert.rejects(saveDish(100), /forbidden/)
      await assert.rejects(setAccess(ids.managerRequest, 'approved', 'manager'), /manager_only/)
      await assert.rejects(db.query("update public.staff_members set status = 'approved', role = 'manager'"), /permission denied/)
    })
    assert.equal(await priceOf(), 1750)
  })

  test('nadie escribe directamente en el equipo ni lo lee sin sesión', async () => {
    await as(anon, () => assert.rejects(db.query('select * from public.staff_members'), /permission denied/))
    await as(legacyAdmin, () => assert.rejects(db.query("insert into public.staff_members (user_id, full_name) values (gen_random_uuid(), 'X')"), /permission denied/))
  })

  test('solo el gerente aprueba y decide el tipo real de cuenta', async () => {
    await as(user(ids.worker), () => assert.rejects(setAccess(ids.worker, 'approved', 'staff'), /manager_only/))
    await as(legacyAdmin, async () => {
      const { rows } = await db.query('select count(*)::int as n from public.staff_members')
      assert.equal(rows[0].n, 4)
      await assert.rejects(setAccess(ids.worker, 'approved'), /invalid_role/)
      await assert.rejects(setAccess(ids.worker, 'deleted'), /invalid_status/)
      await assert.rejects(setAccess(ids.legacyAdmin, 'disabled'), /cannot_change_own_access/)
      // Pidió gerente, pero el gerente la aprueba como trabajadora.
      assert.deepEqual(await setAccess(ids.managerRequest, 'approved', 'staff'), { user_id: ids.managerRequest, status: 'approved', role: 'staff' })
      await setAccess(ids.worker, 'approved', 'staff')
      await setAccess(ids.noName, 'rejected')
    })
    const { rows } = await db.query('select reviewed_by, reviewed_at is not null as reviewed from public.staff_members where user_id = $1', [ids.worker])
    assert.deepEqual(rows[0], { reviewed_by: ids.legacyAdmin, reviewed: true })
    await as(user(ids.noName), async () => assert.deepEqual(await access(), { status: 'rejected', role: null, full_name: 'sin.nombre', requested_role: 'staff' }))
  })
})

describe('permisos de gerente y trabajador', () => {
  test('el trabajador ve pedidos y marca un plato agotado, pero no cambia precios ni nombres', async () => {
    await as(user(ids.worker), async () => {
      assert.deepEqual(await access(), { status: 'approved', role: 'staff', full_name: 'Luis Ramos', requested_role: 'staff' })
      assert.equal(await countOrders(), 1)
      const { rows } = await db.query("update public.dishes set available = false where code = 'leche-tigre' returning code")
      assert.equal(rows.length, 1)
      await assert.rejects(db.query("update public.dishes set name = 'Otro nombre' where code = 'leche-tigre'"), /manager_only/)
      await assert.rejects(saveDish(9900), /manager_only/)
      const changed = await db.query("update public.dish_presentations set price_cents = 1 returning id")
      assert.equal(changed.rows.length, 0)
      const inserted = db.query("insert into public.menu_categories (code, name) values ('nueva', 'Nueva')")
      await assert.rejects(inserted, /row-level security/)
      await assert.rejects(setAccess(ids.managerRequest, 'disabled'), /manager_only/)
      const team = await db.query('select user_id from public.staff_members')
      assert.deepEqual(team.rows.map((r) => r.user_id), [ids.worker])
    })
    assert.equal(await priceOf(), 1750)
    await db.query("update public.dishes set available = true where code = 'leche-tigre'")
  })

  test('el gerente cambia precios; un trabajador ascendido también, y uno desactivado pierde el acceso', async () => {
    await as(legacyAdmin, () => saveDish(1900))
    assert.equal(await priceOf(), 1900)
    await as(legacyAdmin, () => setAccess(ids.managerRequest, 'approved', 'manager'))
    await as(user(ids.managerRequest), async () => {
      await saveDish(2000)
      const { rows } = await db.query('select count(*)::int as n from public.staff_members')
      assert.equal(rows[0].n, 4)
      await setAccess(ids.worker, 'disabled')
    })
    assert.equal(await priceOf(), 2000)
    await as(user(ids.worker), async () => {
      assert.deepEqual(await access(), { status: 'disabled', role: null, full_name: 'Luis Ramos', requested_role: 'staff' })
      assert.equal(await countOrders(), 0)
    })
  })

  test('una cuenta admin de Supabase desactivada por un gerente también pierde el acceso', async () => {
    await as(user(ids.managerRequest), () => setAccess(ids.legacyAdmin, 'disabled'))
    await as(legacyAdmin, async () => {
      assert.equal((await access()).status, 'disabled')
      assert.equal(await countOrders(), 0)
    })
    await as(user(ids.managerRequest), () => setAccess(ids.legacyAdmin, 'approved', 'manager'))
  })
})

describe('limpieza de reservas pasadas', () => {
  test('solo el gerente borra reservas pasadas y el mes elegido; hoy y fechas futuras se conservan', async () => {
    await signUp(ids.cleanupWorker, 'limpieza@example.com', { full_name: 'Luis Limpieza', requested_role: 'staff' })
    await as(legacyAdmin, () => setAccess(ids.cleanupWorker, 'approved', 'staff'))

    const { rows } = await db.query("select (now() at time zone 'America/Lima')::date::text as today")
    const today = rows[0].today
    const previousMonth = monthOffset(today, -1)
    const olderMonth = monthOffset(today, -2)
    const selectedPastDate = `${previousMonth}-10`
    const olderPastDate = `${olderMonth}-10`
    const futureDate = new Date(`${today}T00:00:00.000Z`)
    futureDate.setUTCDate(futureDate.getUTCDate() + 1)

    await db.query(
      `insert into public.reservations (visit_date, visit_time, customer_name, phone, people, status)
       values ($1, '18:00', 'Mes seleccionado', '900000001', 2, 'cancelled'),
              ($2, '18:30', 'Mes antiguo', '900000002', 3, 'pending'),
              ($3, '19:00', 'Fecha de hoy', '900000003', 4, 'pending'),
              ($4, '19:30', 'Fecha futura', '900000004', 5, 'confirmed')`,
      [selectedPastDate, olderPastDate, today, futureDate.toISOString().slice(0, 10)],
    )

    await as(anon, () => assert.rejects(deletePastReservations(), /permission denied/))
    await as(user(ids.cleanupWorker), () => assert.rejects(deletePastReservations(), /manager_only/))
    await as(legacyAdmin, () => assert.rejects(deletePastReservations(`${previousMonth}-02`), /invalid_month/))
    await as(legacyAdmin, () => assert.rejects(deletePastReservations(`${monthOffset(today, 1)}-01`), /invalid_month/))
    await as(legacyAdmin, async () => {
      assert.equal(await deletePastReservations(`${previousMonth}-01`), 1)
      const { rows: remainingAfterMonth } = await db.query('select customer_name from public.reservations order by customer_name')
      assert.deepEqual(remainingAfterMonth.map((row) => row.customer_name), ['Fecha de hoy', 'Fecha futura', 'Mes antiguo'])
      assert.equal(await deletePastReservations(), 1)
    })
    const { rows: finalReservations } = await db.query('select customer_name from public.reservations order by customer_name')
    assert.deepEqual(finalReservations.map((row) => row.customer_name), ['Fecha de hoy', 'Fecha futura'])
  })
})

describe('eliminar cuentas del equipo', () => {
  const remove = (id) => db.query('select public.delete_staff_member($1)', [id])
  const exists = async (id) => {
    const { rows } = await db.query('select (select count(*)::int from auth.users where id = $1) as auth, (select count(*)::int from public.staff_members where user_id = $1) as staff', [id])
    return rows[0]
  }

  test('solo el gerente elimina, nunca a sí mismo ni a una cuenta con acceso', async () => {
    await as(anon, () => assert.rejects(remove(ids.noName), /permission denied/))
    await as(user(ids.worker), () => assert.rejects(remove(ids.noName), /manager_only/))
    await as(legacyAdmin, async () => {
      await assert.rejects(remove(ids.legacyAdmin), /cannot_change_own_access/)
      await assert.rejects(remove(ids.managerRequest), /staff_must_be_disabled/)
      await assert.rejects(remove('00000000-0000-4000-8000-0000000000ff'), /staff_not_found/)
    })
    assert.deepEqual(await exists(ids.noName), { auth: 1, staff: 1 })
  })

  test('una cuenta desactivada o rechazada se borra de Authentication y del equipo', async () => {
    await as(legacyAdmin, async () => {
      await remove(ids.worker)
      await remove(ids.noName)
    })
    assert.deepEqual(await exists(ids.worker), { auth: 0, staff: 0 })
    assert.deepEqual(await exists(ids.noName), { auth: 0, staff: 0 })
    assert.equal(await countOrders(), 1)
  })

  test('si vuelve a registrarse con el mismo correo, queda pendiente otra vez', async () => {
    await signUp(ids.worker, 'luis@example.com', { full_name: 'Luis Ramos', requested_role: 'manager' })
    await as(user(ids.worker), async () => {
      assert.deepEqual(await access(), { status: 'pending', role: null, full_name: 'Luis Ramos', requested_role: 'manager' })
      assert.equal(await countOrders(), 0)
    })
  })
})
