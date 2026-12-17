// Día 67 — Capturas de la plataforma en funcionamiento (escritorio y móvil) para el informe.
// Todas las peticiones a *.supabase.co se responden con datos ficticios en memoria
// (../dia-61/supabase-simulado.mjs + eventos, promociones, Storage y las funciones
// create_order / create_reservation): no se lee ni se envía nada al proyecto real y no
// aparece ningún dato de clientes reales. El mapa de Google se sustituye por un recuadro local.
// Uso: `npm run build`, `npx vite preview --port 5199` y
//      node docs/qa/dia-67/tomar-capturas.mjs [url-base]
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createFakeSupabase } from '../dia-61/supabase-simulado.mjs'

const base = process.argv[2] ?? 'http://localhost:5199'
const out = fileURLToPath(new URL('../../capturas/', import.meta.url))
mkdirSync(out, { recursive: true })
const photo = (name) => fileURLToPath(new URL(`../../../src/assets/images/portada/${name}`, import.meta.url))
const limaDay = (offset = 0) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
const today = limaDay()

// Datos ficticios de eventos y promociones; los afiches son fotos de la portada.
const events = [
  { id: '9a000000-0000-4000-8000-000000000001', title: 'Noche de música criolla', description: 'Viernes y sábado con show en vivo desde la 1 p. m. Reserva tu mesa.', image_path: '2026-12/musica.jpg', link_path: '/reservas', starts_on: today, ends_on: limaDay(10), active: true },
]
const promotions = [
  { id: '9b000000-0000-4000-8000-000000000001', title: 'Dúo marino para dos', description: 'Arroz con mariscos + causa con lomo y dos chichas.', price: 59.9, image_path: '2026-12/duo.jpg', starts_on: today, ends_on: limaDay(7), active: true },
  { id: '9b000000-0000-4000-8000-000000000002', title: 'Seco de la casa', description: 'Con frejoles y arroz, de lunes a jueves.', price: 28, image_path: '2026-12/seco.jpg', starts_on: today, ends_on: limaDay(7), active: true },
  { id: '9b000000-0000-4000-8000-000000000003', title: '2×1 en chilcanos', description: 'Todos los días de 3 p. m. a 5 p. m.', price: null, image_path: '2026-12/guiso.jpg', starts_on: today, ends_on: limaDay(7), active: true },
]
const images = { 'musica.jpg': 'fachada.jpg', 'duo.jpg': 'plato-arroz-con-mariscos.jpg', 'seco.jpg': 'plato-seco.jpg', 'guiso.jpg': 'plato-guiso-con-frejoles.jpg' }

function extraRoutes() {
  return async (route) => {
    const r = route.request(); const url = new URL(r.url())
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body), headers: { 'access-control-allow-origin': '*' } })
    if (url.pathname.startsWith('/storage/v1/object/public/')) {
      const file = images[url.pathname.split('/').pop()] ?? 'fachada.jpg'
      return route.fulfill({ status: 200, contentType: 'image/jpeg', path: photo(file) })
    }
    if (url.pathname === '/rest/v1/events') return json(200, events)
    if (url.pathname === '/rest/v1/promotions') return json(200, promotions)
    if (url.pathname === '/rest/v1/rpc/create_order') {
      const order = { id: 'c0ffee00-0000-4000-8000-0000000000a1', received_at: new Date().toISOString() }
      return json(200, { order_id: order.id, status: 'pending', total_cents: 7600, received_at: order.received_at, duplicate: false })
    }
    if (url.pathname === '/rest/v1/rpc/create_reservation') {
      return json(200, { reservation_id: 'beef0000-0000-4000-8000-0000000000b2', status: 'pending', created_at: new Date().toISOString(), duplicate: false })
    }
    return route.fallback()
  }
}

const browser = await chromium.launch({ channel: 'chrome' })
const viewports = [
  { n: 'escritorio', width: 1440, height: 900, scale: 1 },
  { n: 'movil', width: 390, height: 844, scale: 2, mobile: true },
]
const errors = []
const shots = []

for (const vp of viewports) {
  const fake = createFakeSupabase()
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.scale, isMobile: vp.mobile, hasTouch: vp.mobile, locale: 'es-PE', timezoneId: 'America/Lima', reducedMotion: 'reduce' })
  await fake.install(ctx)
  await ctx.route(/^https:\/\/[a-z0-9-]+\.supabase\.co\/(storage|rest\/v1\/(events|promotions|rpc\/create_order|rpc\/create_reservation))/, extraRoutes())
  await ctx.route(/^https:\/\/(maps\.google\.com|www\.google\.com\/maps)\//, (route) => route.fulfill({ contentType: 'text/html', body: '<body style="margin:0;display:grid;place-items:center;height:100vh;background:#dfe9e1;font:15px Arial;color:#456">Mapa de Google (sustituido en la captura)</body>' }))
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(`${vp.n}: ${e.message}`))
  page.on('console', (msg) => msg.type() === 'error' && errors.push(`${vp.n}: ${msg.text()}`))
  const shot = async (name, opts = {}) => {
    const file = `${name}-${vp.n}.jpg`
    await page.waitForTimeout(350)
    await page.screenshot({ path: out + file, type: 'jpeg', quality: 85, ...opts })
    shots.push(file)
  }
  const settleImages = async () => {
    for (const img of await page.locator('img').all()) await img.scrollIntoViewIfNeeded().catch(() => {})
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForLoadState('networkidle')
  }

  // Portada: ventana del evento y página completa.
  await page.goto(base + '/', { waitUntil: 'networkidle' })
  await page.locator('dialog.event-popup').waitFor({ state: 'visible', timeout: 8000 })
  await shot('01-portada-evento')
  await page.keyboard.press('Escape')
  await settleImages()
  await shot('02-portada', { fullPage: true })

  // Carta y carrito.
  await page.goto(base + '/carta', { waitUntil: 'networkidle' })
  await page.locator('.dish-card').first().waitFor()
  await shot('03-carta')
  const add = page.locator('.dish-card:not(:has(details)) .dish-add')
  await add.nth(0).click(); await add.nth(0).click(); await add.nth(1).click()
  await page.locator('.cart-trigger').click()
  await page.locator('.cart-item').first().waitFor()
  await shot('04-carrito')
  await page.locator('.cart-close').click()

  // Pedido: formulario, resumen y pedido recibido.
  await page.goto(base + '/pedidos', { waitUntil: 'networkidle' })
  await page.getByLabel('Recojo en tienda').check()
  await page.getByLabel('Nombre').fill('Cliente de Prueba')
  await page.getByLabel('Teléfono').fill('+51 900 000 000')
  await shot('05-pedido-formulario')
  await page.locator('button.order-submit[type="submit"]').click()
  await page.locator('.order-summary').waitFor()
  await shot('06-pedido-resumen')
  await page.getByRole('button', { name: /Enviar pedido/ }).click()
  await page.getByText('Pedido recibido').first().waitFor({ timeout: 10000 })
  await shot('07-pedido-recibido')

  // Reserva: formulario y solicitud recibida.
  await page.goto(base + '/reservas', { waitUntil: 'networkidle' })
  await page.getByLabel('Nombre').fill('Cliente de Prueba')
  await page.getByLabel('Teléfono').fill('+51 900 000 000')
  await page.getByLabel('Fecha de la visita').fill(limaDay(1))
  await page.getByLabel('Hora de la visita').fill('13:00')
  await page.getByLabel('Número de personas').fill('4')
  await shot('08-reserva-formulario')
  await page.locator('.reservation-submit').click()
  await page.getByText(/RES-BEEF0000/).first().waitFor({ timeout: 10000 })
  await page.getByText(/RES-BEEF0000/).first().evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await shot('09-reserva-recibida')

  // Eventos y promociones.
  await page.goto(base + '/eventos', { waitUntil: 'networkidle' })
  await settleImages()
  await shot('10-eventos')
  await page.goto(base + '/promociones', { waitUntil: 'networkidle' })
  await page.locator('.promotion-card').first().waitFor()
  await settleImages()
  await shot('11-promociones')

  // Panel administrativo (cuenta ficticia admin.prueba@example.com).
  await page.goto(base + '/admin/login', { waitUntil: 'networkidle' })
  await page.locator('#admin-email').fill(fake.credentials.email)
  await shot('12-panel-login')
  await page.locator('#admin-password').fill(fake.credentials.password)
  await page.getByRole('button', { name: 'Entrar al panel' }).click()
  await page.waitForURL(/\/admin\/?$/)
  await page.waitForLoadState('networkidle')
  await shot('13-panel-inicio')
  const go = async (path, ready) => {
    await page.goto(base + path, { waitUntil: 'networkidle' })
    await ready()
  }
  await go('/admin/pedidos', () => page.locator('.admin-orders-card', { hasText: 'Rosa Quispe' }).waitFor())
  await shot('14-panel-pedidos')
  await page.locator('.admin-orders-card', { hasText: 'Rosa Quispe' }).getByRole('button', { name: /Ver detalle/ }).click()
  await page.locator('dialog[open]').waitFor()
  await shot('15-panel-pedido-detalle')
  await page.locator('dialog[open]').getByRole('button', { name: 'Cerrar', exact: true }).click()
  await go('/admin/reservas', () => page.getByText('Ana Lucía Paredes').first().waitFor())
  await shot('16-panel-reservas')
  await go('/admin/carta', () => page.locator('.admin-table tbody tr').first().waitFor())
  await shot('17-panel-carta')
  await go('/admin/eventos', () => page.getByText('Noche de música criolla').first().waitFor())
  await shot('18-panel-eventos')
  await go('/admin/promociones', () => page.getByText('Dúo marino para dos').first().waitFor())
  await shot('19-panel-promociones')

  const outside = fake.requests.filter((r) => !/^(GET|POST|PATCH|OPTIONS) \/(rest|auth|storage)\//.test(r))
  console.log(vp.n, { capturas: shots.filter((s) => s.endsWith(`${vp.n}.jpg`)).length, peticionesSimuladas: fake.requests.length, fueraDeLoPrevisto: outside })
  await ctx.close()
}
await browser.close()
writeFileSync(out + 'capturas.json', JSON.stringify({ fecha: new Date().toISOString(), capturas: shots, erroresConsola: errors }, null, 2))
console.log({ total: shots.length, errores: errors })
