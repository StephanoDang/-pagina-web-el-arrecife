// Día 54: ensayo de respaldo y restauración con datos ficticios. Se exportan los
// datos de una base, se crea otra desde las migraciones y se restauran; después se
// comprueba que los importes, estados, fechas e idempotencia se conservan.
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
`
// Orden de dependencias (padres antes que hijos), igual que en docs/respaldo-y-operacion.md.
const dataTables = ['menu_categories', 'dishes', 'dish_category_links', 'dish_presentations',
  'restaurant_locations', 'reservation_policy', 'orders', 'order_items', 'reservations']

async function createDatabase({ seed }) {
  const db = await PGlite.create()
  await db.exec(supabaseStub)
  const files = (await readdir(migrationsDir)).filter((name) => name.endsWith('.sql')).sort()
  for (const file of files) await db.exec(await readFile(new URL(file, migrationsDir), 'utf8'))
  if (seed) await db.exec(await readFile(new URL('../supabase/seed.sql', import.meta.url), 'utf8'))
  return db
}

async function backup(db) {
  const dump = {}
  for (const table of dataTables) {
    const { rows } = await db.query(`select coalesce(json_agg(t), '[]'::json) as rows from public.${table} t`)
    dump[table] = rows[0].rows
  }
  return JSON.parse(JSON.stringify(dump)) // Simula escribir y leer el archivo.
}

async function restore(db, dump) {
  await db.transaction(async (tx) => {
    // Sin triggers durante la restauración: se conservan created_at y estados históricos.
    await tx.exec('set local session_replication_role = replica')
    await tx.exec('delete from public.reservation_policy')
    for (const table of dataTables) {
      await tx.query(`insert into public.${table} select * from json_populate_recordset(null::public.${table}, $1::json)`,
        [JSON.stringify(dump[table])])
    }
  })
}

const order = (db, requestId, items) => db.query(
  `select public.create_order($1, 'Cliente Prueba', '+51 900 000 000', 'delivery', 'Calle Ficticia 123', $2::jsonb) as result`,
  [requestId, JSON.stringify(items)]).then(({ rows }) => rows[0].result)

let source
let restored
let dump
const requestId = '44444444-4444-4444-8444-444444444444'

before(async () => {
  source = await createDatabase({ seed: true })
  await order(source, requestId, [{ dish: 'cebiche-pescado', presentation: 'familiar', quantity: 1 }, { dish: 'leche-tigre', presentation: 'unica', quantity: 3 }])
  const second = await order(source, crypto.randomUUID(), [{ dish: 'jalea-arrecife', presentation: 'unica', quantity: 1 }])
  await source.query("update public.orders set status = 'preparing' where id = $1", [second.order_id])
  await source.query(`select public.create_reservation($1, 'Cliente Prueba', '900000000',
    (now() at time zone 'America/Lima')::date + 2, '13:00', 4)`, [crypto.randomUUID()])
  await source.query("update public.reservations set created_at = '2026-11-01T15:00:00Z'")
  await source.query("update public.dishes set available = false where code = 'leche-pantera'")
  await source.query('update public.reservation_policy set visit_minutes = 90')
  dump = await backup(source)
  restored = await createDatabase({ seed: false })
  await restore(restored, dump)
})

describe('respaldo y restauración (ensayo)', () => {
  test('restaura todas las filas de cada tabla', async () => {
    for (const table of dataTables) {
      const [a, b] = await Promise.all([source, restored].map((db) =>
        db.query(`select count(*)::int as total from public.${table}`).then(({ rows }) => rows[0].total)))
      assert.equal(b, a, table)
    }
    assert.equal(dump.dishes.length, 173)
  })

  test('conserva importes, estados, fechas y disponibilidad', async () => {
    const query = `select o.status, o.total_cents, (select sum(line_total_cents)::int from public.order_items i where i.order_id = o.id) as lines
      from public.orders o order by o.total_cents`
    assert.deepEqual((await restored.query(query)).rows, (await source.query(query)).rows)
    const { rows } = await restored.query(`select (select created_at from public.reservations limit 1) as created_at,
      (select available from public.dishes where code = 'leche-pantera') as available,
      (select visit_minutes from public.reservation_policy) as visit_minutes`)
    assert.equal(new Date(rows[0].created_at).toISOString(), '2026-11-01T15:00:00.000Z')
    assert.equal(rows[0].available, false)
    assert.equal(rows[0].visit_minutes, 90)
  })

  test('la base restaurada sigue operando: idempotencia, nuevos pedidos y transiciones', async () => {
    const retry = await order(restored, requestId, [{ dish: 'leche-tigre', presentation: 'unica', quantity: 1 }])
    assert.equal(retry.duplicate, true)
    const fresh = await order(restored, crypto.randomUUID(), [{ dish: 'leche-tigre', presentation: 'unica', quantity: 1 }])
    assert.equal(fresh.total_cents, 1750)
    await assert.rejects(restored.query("update public.orders set status = 'pending' where status = 'preparing'"), /invalid_status_transition/)
  })

  test('el respaldo contiene datos personales: solo en las tablas de pedidos y reservas', () => {
    const personal = /customer_name|phone|delivery_address/
    const withPersonalData = dataTables.filter((table) => dump[table].some((row) => Object.keys(row).some((key) => personal.test(key))))
    assert.deepEqual(withPersonalData, ['orders', 'reservations'])
  })
})
