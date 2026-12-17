// 17/12 (trabajo adicional) — Cuentas del equipo: crear cuenta, aprobación del gerente,
// gerente y trabajador, y recuperar contraseña.
// Supabase simulado (../dia-61/supabase-simulado.mjs + registro, recuperación y las funciones
// current_staff_access / set_staff_access): nada llega al proyecto real. Datos ficticios.
// Uso: `npm run build`, `npx vite preview --port 5199` y node docs/qa/dia-67/revisar-cuentas.mjs [url-base]
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createFakeSupabase } from '../dia-61/supabase-simulado.mjs'

const base = process.argv[2] ?? 'http://localhost:5199'
const out = fileURLToPath(new URL('./cuentas/', import.meta.url))
const results = []
const check = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail }); console.log(ok ? '✔' : '✘', name, detail) }
const errors = []

const team = () => [
  { user_id: '00000000-0000-4000-8000-0000000000ad', email: 'admin.prueba@example.com', full_name: 'Gerente de Prueba', phone: '900000001', requested_role: 'manager', role: 'manager', status: 'approved', created_at: '2026-12-01T15:00:00Z', reviewed_at: '2026-12-01T15:00:00Z' },
  { user_id: '11111111-0000-4000-8000-000000000001', email: 'luis.trabajador@example.com', full_name: 'Luis Ramos', phone: '912345678', requested_role: 'staff', role: 'staff', status: 'approved', created_at: '2026-12-10T15:00:00Z', reviewed_at: '2026-12-10T16:00:00Z' },
  { user_id: '11111111-0000-4000-8000-000000000002', email: 'ana.nueva@example.com', full_name: 'Ana Torres', phone: '987654321', requested_role: 'manager', role: null, status: 'pending', created_at: '2026-12-17T14:00:00Z', reviewed_at: null },
  { user_id: '11111111-0000-4000-8000-000000000003', email: 'pedro.nuevo@example.com', full_name: 'Pedro Salas', phone: '955111222', requested_role: 'staff', role: null, status: 'pending', created_at: '2026-12-17T14:30:00Z', reviewed_at: null },
  { user_id: '11111111-0000-4000-8000-000000000004', email: 'dino@example.com', full_name: 'Dino Paz', phone: '', requested_role: 'staff', role: null, status: 'rejected', created_at: '2026-12-12T14:30:00Z', reviewed_at: '2026-12-12T15:00:00Z' },
]

const browser = await chromium.launch({ channel: 'chrome' })

async function open({ access, width = 1280, height = 860, mobile = false }) {
  const fake = createFakeSupabase()
  const state = { access, team: team(), calls: [] }
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, locale: 'es-PE', timezoneId: 'America/Lima', reducedMotion: 'reduce' })
  await fake.install(ctx)
  await ctx.route(/^https:\/\/[a-z0-9-]+\.supabase\.co\/(auth\/v1\/(signup|recover|user)|rest\/v1\/(staff_members|rpc\/(current_staff_access|set_staff_access|delete_staff_member)))/, async (route) => {
    const r = route.request(); const path = new URL(r.url()).pathname
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
    if (r.method() === 'OPTIONS') return route.fallback()
    if (path === '/auth/v1/signup') {
      const body = r.postDataJSON(); state.calls.push({ signup: { email: body.email, data: body.data } })
      return json(200, { id: '22222222-0000-4000-8000-000000000009', aud: 'authenticated', role: 'authenticated', email: body.email, user_metadata: body.data, app_metadata: {}, identities: [{ id: 'x' }], created_at: new Date().toISOString() })
    }
    if (path === '/auth/v1/recover') { state.calls.push({ recover: r.postDataJSON().email }); return json(200, {}) }
    if (path === '/auth/v1/user' && r.method() === 'PUT') { state.calls.push({ newPassword: Boolean(r.postDataJSON().password) }) }
    if (path === '/auth/v1/user') return route.fallback()
    if (path === '/rest/v1/rpc/current_staff_access') return json(200, state.access)
    if (path === '/rest/v1/staff_members') return json(200, state.access.role === 'manager' ? state.team : [])
    if (path === '/rest/v1/rpc/set_staff_access') {
      const a = r.postDataJSON(); state.calls.push({ setAccess: a })
      const row = state.team.find((m) => m.user_id === a.p_user_id)
      Object.assign(row, { status: a.p_status, role: a.p_status === 'approved' ? a.p_role : row.role })
      return json(200, { user_id: row.user_id, status: row.status, role: row.role })
    }
    if (path === '/rest/v1/rpc/delete_staff_member') {
      const id = r.postDataJSON().p_user_id; state.calls.push({ delete: id })
      state.team = state.team.filter((m) => m.user_id !== id)
      return route.fulfill({ status: 204 })
    }
    return route.fallback()
  })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && !/40[01]|Failed to load resource/.test(m.text()) && errors.push(m.text()))
  return { ctx, page, fake, state }
}

async function login(page, fake) {
  await page.goto(base + '/admin/login', { waitUntil: 'networkidle' })
  await page.locator('#admin-email').fill(fake.credentials.email)
  await page.locator('#admin-password').fill(fake.credentials.password)
  await page.getByRole('button', { name: 'Entrar al panel' }).click()
}

// 1) Crear cuenta: errores, envío y pantalla final (escritorio y móvil).
for (const vp of [{ n: 'escritorio' }, { n: 'movil', width: 390, height: 844, mobile: true }]) {
  const { ctx, page, state } = await open({ access: { status: 'none', role: null, full_name: '' }, ...vp })
  await page.goto(base + '/admin/login', { waitUntil: 'networkidle' })
  await page.getByRole('link', { name: 'Crear cuenta' }).click()
  await page.getByRole('heading', { name: 'Crear cuenta' }).waitFor()
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  const errorCount = await page.locator('.admin-field-error').count()
  const focused = await page.evaluate(() => document.activeElement?.id)
  await page.screenshot({ path: out + `registro-errores-${vp.n}.png`, fullPage: true })
  check(`${vp.n}: el formulario vacío marca los 6 campos y enfoca el primero`, errorCount === 6 && focused === 'staff-name', `${errorCount} errores, foco en ${focused}`)
  await page.getByLabel('Nombre y apellido').fill('Ana Torres')
  await page.getByLabel('Teléfono').fill('987 654 321')
  await page.getByLabel('Correo electrónico').fill('ana.nueva@example.com')
  await page.getByLabel('Contraseña', { exact: true }).fill('cebiche2026')
  await page.getByLabel('Repite la contraseña').fill('cebiche2025')
  await page.getByText('Gerente', { exact: true }).click()
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  check(`${vp.n}: avisa si las contraseñas no coinciden`, await page.getByText('Las contraseñas no coinciden.').isVisible())
  await page.getByLabel('Repite la contraseña').fill('cebiche2026')
  await page.screenshot({ path: out + `registro-formulario-${vp.n}.png`, fullPage: true })
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await page.getByRole('heading', { name: 'Solicitud enviada' }).waitFor()
  await page.screenshot({ path: out + `registro-enviado-${vp.n}.png` })
  const sent = state.calls.find((c) => c.signup)?.signup
  check(`${vp.n}: se envía nombre, teléfono y tipo pedido como solicitud`, sent?.email === 'ana.nueva@example.com' && sent.data.full_name === 'Ana Torres' && sent.data.requested_role === 'manager' && sent.data.phone === '987 654 321', JSON.stringify(sent))
  check(`${vp.n}: la pantalla final dice que falta confirmar el correo y la aprobación del gerente`, await page.getByText(/el gerente debe aprobar tu cuenta/i).isVisible() && await page.getByText(/Te enviamos un correo/).isVisible())
  await ctx.close()
}

// 2) Cuenta pendiente: no entra.
{
  const { ctx, page, fake } = await open({ access: { status: 'pending', role: null, full_name: 'Ana Torres' } })
  await login(page, fake)
  const alert = await page.locator('.admin-login-error').textContent()
  await page.screenshot({ path: out + 'login-pendiente.png' })
  check('una cuenta pendiente no entra y ve el aviso de aprobación', /pendiente de aprobación/.test(alert) && page.url().endsWith('/admin/login'), alert)
  await ctx.close()
}

// 3) Gerente: sección Equipo, aprobar como trabajador y rechazar.
for (const vp of [{ n: 'escritorio' }, { n: 'movil', width: 390, height: 844, mobile: true }]) {
  const { ctx, page, fake, state } = await open({ access: { status: 'approved', role: 'manager', full_name: 'Gerente de Prueba' }, ...vp })
  await login(page, fake)
  await page.waitForURL(/\/admin\/?$/)
  const nav = page.getByRole('navigation', { name: 'Secciones' })
  await nav.getByRole('link', { name: 'Pedidos' }).waitFor()
  check(`${vp.n}: el gerente ve «Equipo» en el menú`, await nav.getByRole('link', { name: 'Equipo' }).count() === 1)
  await nav.getByRole('link', { name: 'Equipo' }).click()
  await page.locator('.admin-team-request').first().waitFor()
  await page.screenshot({ path: out + `equipo-gerente-${vp.n}.png`, fullPage: true })
  check(`${vp.n}: 2 solicitudes pendientes, 2 cuentas con acceso y 1 sin acceso`,
    await page.locator('.admin-team-request').count() === 2
    && await page.locator('section[aria-labelledby="admin-team-active"] tbody tr').count() === 2
    && await page.locator('section[aria-labelledby="admin-team-inactive"] tbody tr').count() === 1)
  check(`${vp.n}: el gerente no puede cambiar su propia cuenta`, await page.getByText('Otro gerente puede cambiar tu cuenta').isVisible())
  // Ana pidió gerente; se aprueba como trabajadora.
  const ana = page.locator('.admin-team-request', { hasText: 'Ana Torres' })
  check(`${vp.n}: el tipo propuesto es el que pidió la persona`, await ana.locator('select').inputValue() === 'manager')
  await ana.locator('select').selectOption('staff')
  await ana.getByRole('button', { name: 'Aprobar a Ana Torres' }).click()
  await page.getByText('Ana Torres ya puede entrar al panel como trabajador.').waitFor()
  await page.locator('.admin-team-request', { hasText: 'Pedro Salas' }).getByRole('button', { name: 'Rechazar a Pedro Salas' }).click()
  await page.locator('dialog[open]').waitFor()
  await page.screenshot({ path: out + `equipo-rechazar-${vp.n}.png` })
  await page.locator('dialog[open]').getByRole('button', { name: 'Rechazar', exact: true }).click()
  await page.getByText('Se rechazó la solicitud de Pedro Salas.').waitFor()
  await page.screenshot({ path: out + `equipo-revisado-${vp.n}.png`, fullPage: true })
  const calls = state.calls.filter((c) => c.setAccess).map((c) => c.setAccess)
  check(`${vp.n}: se aprueba con el tipo elegido por el gerente y se rechaza la otra`,
    calls.length === 2 && calls[0].p_status === 'approved' && calls[0].p_role === 'staff' && calls[1].p_status === 'rejected', JSON.stringify(calls))
  check(`${vp.n}: ya no quedan solicitudes pendientes`, await page.locator('.admin-team-request').count() === 0)
  // Eliminar: solo en «Sin acceso», con confirmación.
  check(`${vp.n}: las cuentas con acceso no tienen «Eliminar»`, await page.locator('section[aria-labelledby="admin-team-active"]').getByRole('button', { name: /^Eliminar/ }).count() === 0)
  await page.getByRole('button', { name: 'Eliminar la cuenta de Dino Paz' }).click()
  await page.locator('dialog[open]').waitFor()
  await page.screenshot({ path: out + `equipo-eliminar-${vp.n}.png` })
  await page.locator('dialog[open]').getByRole('button', { name: 'Eliminar definitivamente' }).click()
  await page.getByText('Se eliminó la cuenta de Dino Paz.').waitFor()
  check(`${vp.n}: elimina la cuenta rechazada y desaparece de la lista`,
    state.calls.some((c) => c.delete === '11111111-0000-4000-8000-000000000004') && await page.getByText('dino@example.com').count() === 0)
  await ctx.close()
}

// 4) Trabajador: sin «Equipo» y sin editar precios.
for (const vp of [{ n: 'escritorio' }, { n: 'movil', width: 390, height: 844, mobile: true }]) {
  const { ctx, page, fake } = await open({ access: { status: 'approved', role: 'staff', full_name: 'Luis Ramos' }, ...vp })
  await login(page, fake)
  await page.waitForURL(/\/admin\/?$/)
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Pedidos' }).waitFor()
  await page.screenshot({ path: out + `inicio-trabajador-${vp.n}.png` })
  check(`${vp.n}: el trabajador no ve «Equipo» y su cabecera dice Trabajador`,
    await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Equipo' }).count() === 0 && await page.locator('.admin-topbar-role').textContent().then((t) => t.includes('Trabajador')))
  await page.goto(base + '/admin/carta', { waitUntil: 'networkidle' })
  await page.locator('.admin-table tbody tr').first().waitFor()
  await page.screenshot({ path: out + `carta-trabajador-${vp.n}.png` })
  check(`${vp.n}: en la carta no hay «Nuevo plato» ni «Editar», pero sí «Desactivar»`,
    await page.getByRole('button', { name: 'Nuevo plato' }).count() === 0
    && await page.getByRole('button', { name: /^Editar / }).count() === 0
    && await page.getByRole('button', { name: /^Desactivar / }).count() > 0)
  await page.goto(base + '/admin/equipo', { waitUntil: 'networkidle' })
  check(`${vp.n}: si entra a /admin/equipo ve «Solo para el gerente»`, await page.getByRole('heading', { name: 'Solo para el gerente' }).isVisible())
  await ctx.close()
}

// 5) Recuperar contraseña y elegir una nueva desde el enlace.
{
  const { ctx, page, state } = await open({ access: { status: 'approved', role: 'staff', full_name: 'Luis Ramos' } })
  await page.goto(base + '/admin/login', { waitUntil: 'networkidle' })
  await page.getByRole('link', { name: '¿Olvidaste tu contraseña?' }).click()
  await page.getByRole('heading', { name: 'Recuperar contraseña' }).waitFor()
  await page.getByLabel('Correo electrónico').fill('luis.trabajador@example.com')
  await page.getByRole('button', { name: 'Enviar enlace' }).click()
  await page.getByText(/te llegará un correo/).waitFor()
  await page.screenshot({ path: out + 'recuperar-enviado.png' })
  check('pide el enlace de recuperación al correo indicado', state.calls.some((c) => c.recover === 'luis.trabajador@example.com'))
  // Token ficticio que no vence (el cliente lo decodifica para saber si debe renovarlo).
  const enc = (v) => Buffer.from(JSON.stringify(v)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  const jwt = `${enc({ alg: 'HS256', typ: 'JWT' })}.${enc({ sub: '11111111-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', exp: now + 3600, iat: now })}.firma-de-prueba`
  await page.goto(`${base}/admin/nueva-contrasena#access_token=${jwt}&refresh_token=r1&expires_in=3600&token_type=bearer&type=recovery`, { waitUntil: 'networkidle' })
  await page.locator('#admin-new-password').waitFor()
  check('el token desaparece de la barra de direcciones', !page.url().includes('access_token'))
  await page.locator('#admin-new-password').fill('nueva2026')
  await page.getByLabel('Repite la contraseña').fill('nueva2026')
  await page.getByRole('button', { name: 'Guardar contraseña' }).click()
  await page.getByText('Tu contraseña se cambió.').waitFor()
  await page.screenshot({ path: out + 'nueva-contrasena-lista.png' })
  check('guarda la nueva contraseña', state.calls.some((c) => c.newPassword))
  await page.goto('about:blank')
  await page.goto(`${base}/admin/nueva-contrasena#error=access_denied&error_code=otp_expired`, { waitUntil: 'networkidle' })
  check('un enlace vencido muestra cómo pedir otro', await page.getByText(/no es válido o ya venció/).isVisible())
  await ctx.close()
}

await browser.close()
writeFileSync(out + 'resultados.json', JSON.stringify({ fecha: new Date().toISOString(), resultados: results, errores: errors }, null, 2))
console.log({ aprobadas: results.filter((r) => r.ok).length, total: results.length, errores: errors })
