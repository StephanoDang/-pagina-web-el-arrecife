// Día 59 — Persistencia del estado al recargar y errores de conexión.
// Uso: con `npx vite --port 5199` en marcha, `node docs/qa/dia-59/revisar-persistencia.mjs [url-base]`.
// Todas las peticiones a Supabase se cortan con page.route: simula una red caída y garantiza
// que no se envía ningún pedido ni reserva real. Requiere Google Chrome (channel 'chrome').
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const base = process.argv[2] ?? 'http://localhost:5199'
const outDir = dirname(fileURLToPath(import.meta.url))
const browser = await chromium.launch({ channel: 'chrome' })
const context = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const bloqueadas = []
await context.route(/supabase\.(co|in)|\/rest\/v1\/|\/auth\/v1\//, (route) => {
  bloqueadas.push(new URL(route.request().url()).pathname)
  return route.abort('internetdisconnected')
})
const pageErrors = []
const checks = []
const check = (caso, ok, detalle) => { checks.push({ caso, ok: Boolean(ok), detalle }); console.log(ok ? '✔' : '✘', caso, detalle ?? '') }
const watch = (p) => p.on('pageerror', (e) => pageErrors.push(e.message))

const page = await context.newPage()
watch(page)
const count = (p = page) => p.locator('.cart-trigger-count').textContent({ timeout: 500 }).then((t) => t.trim()).catch(() => '0')
const shot = (name) => page.screenshot({ path: join(outDir, `${name}.png`) })

// 1. Carrito tras recargar
await page.goto(`${base}/carta`, { waitUntil: 'networkidle' })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'networkidle' })
const avisoCarta = await page.locator('.menu-sync-error').textContent({ timeout: 20000 }).catch(() => null)
check('Carta sin conexión: aviso con «Reintentar» y carta de referencia visible',
  avisoCarta && await page.locator('.dish-card').count() > 0, avisoCarta?.trim())
const add = page.locator('.dish-card:not(:has(details)) .dish-add')
await add.nth(0).click(); await add.nth(0).click(); await add.nth(1).click()
const antes = await count()
await page.reload({ waitUntil: 'networkidle' })
check('Carrito conservado al recargar la carta', antes === '3' && await count() === '3', `${antes} → ${await count()}`)
await page.locator('.cart-trigger').click()
check('Panel del carrito con las mismas líneas tras recargar', await page.locator('.cart-item').count() === 2)
await page.locator('.cart-close').click()

// 2. Dos pestañas sincronizadas
const page2 = await context.newPage()
watch(page2)
await page2.goto(`${base}/carta`, { waitUntil: 'networkidle' })
check('Segunda pestaña abre con el mismo carrito', await count(page2) === '3')
await page.locator('.cart-trigger').click()
await page.locator('.cart-item').first().locator('.cart-step').last().click()
await page.locator('.cart-close').click()
await page2.waitForTimeout(300)
check('Cambio en una pestaña se refleja en la otra sin recargar', await count(page2) === '4', `pestaña 2: ${await count(page2)}`)
await page2.close()

// 3. Sin conexión: añadir y recuperar
await context.setOffline(true)
await add.nth(2).click()
await context.setOffline(false)
await page.reload({ waitUntil: 'networkidle' })
check('Producto añadido sin conexión se conserva al volver y recargar', await count() === '5', await count())

// 4. Pedido: fallo de envío y recarga
await page.goto(`${base}/pedidos`, { waitUntil: 'networkidle' })
await page.getByLabel('Recojo en tienda').check()
await page.getByLabel('Nombre').fill('Cliente de Prueba QA')
await page.getByLabel('Teléfono').fill('+51 900 000 000')
await page.locator('button.order-submit[type="submit"]').click()
await page.locator('.order-summary').waitFor()
await page.getByRole('button', { name: /Enviar pedido/ }).click()
const errorPedido = await page.locator('#order-send-status.order-error').textContent({ timeout: 10000 }).catch(() => null)
const submissionId = await page.evaluate(() => localStorage.getItem('el-arrecife:order-submission:v1'))
check('Pedido con red caída: error reintentable, sin «Pedido recibido»',
  errorPedido?.includes('reintentar') && !(await page.getByText('Pedido recibido').count()), errorPedido?.trim())
await shot('pedido-error-375x812')
await page.reload({ waitUntil: 'networkidle' })
const recuperado = await page.locator('.order-status').first().textContent()
check('Tras recargar: resumen y datos de contacto recuperados',
  recuperado.includes('recuperado') && await page.getByLabel('Nombre').inputValue() === 'Cliente de Prueba QA' && await count() === '5', recuperado.trim())
check('El reintento usa el mismo identificador de envío (no duplica)',
  submissionId && submissionId === await page.evaluate(() => localStorage.getItem('el-arrecife:order-submission:v1')), submissionId)
await shot('pedido-recuperado-375x812')

// 5. Reserva: fallo de envío y recarga
await page.goto(`${base}/reservas`, { waitUntil: 'networkidle' })
const manana = await page.evaluate(() => {
  const lima = new Date(Date.now() - 5 * 3600_000 + 86_400_000)
  return lima.toISOString().slice(0, 10)
})
await page.getByLabel('Nombre').fill('Cliente de Prueba QA')
await page.getByLabel('Teléfono').fill('+51 900 000 000')
await page.getByLabel('Fecha de la visita').fill(manana)
await page.getByLabel('Hora de la visita').fill('13:00')
await page.getByLabel('Número de personas').fill('4')
await page.locator('.reservation-submit').click()
const errorReserva = await page.locator('.reservation-error[role="alert"]').last().textContent({ timeout: 10000 }).catch(() => null)
const pendiente = await page.evaluate(() => JSON.parse(localStorage.getItem('el-arrecife:reservation-pending:v1') ?? 'null'))
check('Reserva con red caída: error reintentable y solicitud guardada', errorReserva?.includes('reintentar') && pendiente?.requestId, errorReserva?.trim())
await page.reload({ waitUntil: 'networkidle' })
const valores = await Promise.all(['Nombre', 'Teléfono', 'Fecha de la visita', 'Hora de la visita', 'Número de personas'].map((l) => page.getByLabel(l).inputValue()))
const aviso = await page.locator('.reservation-status').first().textContent()
check('Tras recargar: formulario de reserva relleno y aviso de solicitud sin confirmar',
  valores.join('|') === `Cliente de Prueba QA|+51 900 000 000|${manana}|13:00|4` && aviso.includes('Recuperamos'), valores.join(' | '))
await shot('reserva-recuperada-375x812')
await page.locator('.reservation-submit').click()
await page.locator('.reservation-error[role="alert"]').last().waitFor({ timeout: 10000 })
const pendiente2 = await page.evaluate(() => JSON.parse(localStorage.getItem('el-arrecife:reservation-pending:v1') ?? 'null'))
check('Reintento tras recargar con el mismo request_id', pendiente2?.requestId === pendiente?.requestId, pendiente2?.requestId)

// 6. Datos locales dañados
await page.goto(`${base}/carta`, { waitUntil: 'networkidle' })
await page.evaluate(() => {
  localStorage.setItem('el-arrecife:cart:v1', '{roto')
  localStorage.setItem('el-arrecife:reservation-pending:v1', '{"version":1,"requestId":"x"}')
})
await page.reload({ waitUntil: 'networkidle' })
const errs = pageErrors.length
await page.goto(`${base}/reservas`, { waitUntil: 'networkidle' })
check('Carrito o reserva dañados en el navegador no rompen la web',
  pageErrors.length === errs && await page.getByLabel('Nombre').inputValue() === '', `errores de página: ${pageErrors.length}`)

await browser.close()
const report = {
  fecha: new Date().toISOString(), navegador: 'Google Chrome (Playwright, channel chrome), 375 × 812 táctil', base,
  correctas: checks.filter((c) => c.ok).length, total: checks.length, checks,
  peticionesSupabaseBloqueadas: bloqueadas.length, rutasBloqueadas: [...new Set(bloqueadas)], erroresDePagina: pageErrors,
}
await writeFile(join(outDir, 'resultados.json'), JSON.stringify(report, null, 2))
console.log(`${report.correctas}/${report.total} correctas; ${bloqueadas.length} peticiones a Supabase bloqueadas; errores de página: ${pageErrors.length}`)
