// Día 57 — QA responsive de la carta pública y el checkout.
// Uso: con `npx vite --port 5199` en marcha, `node docs/qa/dia-57/revisar-responsive.mjs [url-base]`.
// Requiere Google Chrome instalado (Playwright con channel 'chrome'). No envía pedidos.
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const base = process.argv[2] ?? 'http://localhost:5199'
const outDir = dirname(fileURLToPath(import.meta.url))

const viewports = [
  { name: '320x568', width: 320, height: 568, mobile: true },
  { name: '360x800', width: 360, height: 800, mobile: true },
  { name: '375x812', width: 375, height: 812, mobile: true },
  { name: '390x844', width: 390, height: 844, mobile: true },
  { name: '414x896', width: 414, height: 896, mobile: true },
  { name: '667x375-horizontal', width: 667, height: 375, mobile: true },
  { name: '768x1024', width: 768, height: 1024, mobile: true },
]

// Mide el desbordamiento horizontal y lista los elementos visibles que salen del viewport.
const measure = () => {
  const vw = document.documentElement.clientWidth
  const offenders = []
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) continue
    const s = getComputedStyle(el)
    if (s.visibility === 'hidden' || s.display === 'none') continue
    // Ignora contenido recortado intencionadamente por un ancestro con overflow.
    let clipped = false
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ps = getComputedStyle(p)
      if (/(hidden|auto|scroll|clip)/.test(ps.overflowX)) {
        const pr = p.getBoundingClientRect()
        if (pr.right <= vw + 0.5 && pr.left >= -0.5) { clipped = true; break }
      }
    }
    if (clipped) continue
    if (r.right > vw + 0.5 || r.left < -0.5) {
      const id = el.id ? `#${el.id}` : ''
      const cls = typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/).join('.')}` : ''
      offenders.push({ el: `${el.tagName.toLowerCase()}${id}${cls}`, left: Math.round(r.left), right: Math.round(r.right), text: (el.textContent ?? '').trim().slice(0, 40) })
    }
  }
  return {
    viewport: [innerWidth, innerHeight],
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: vw,
    sinDesbordamiento: document.documentElement.scrollWidth <= vw,
    elementosFuera: offenders.slice(0, 15),
  }
}

// Prepara un carrito realista (nombres largos, varias presentaciones) usando los módulos de la web.
const seedCart = async () => {
  const { createOrderDraft, ORDER_DRAFT_KEY } = await import('/src/data/orderDraft.ts')
  const { getMenuSnapshot } = await import('/src/data/menuStore.ts')
  const dishes = getMenuSnapshot().filter((d) => d.available)
  const longest = [...dishes].sort((a, b) => b.name.length - a.name.length)
  const multi = dishes.filter((d) => d.presentations.length > 1)
  const picks = [longest[0], longest[1], multi[0], multi[1], dishes[0]].filter(Boolean)
  const seen = new Set()
  const items = []
  for (const d of picks) {
    const p = d.presentations[d.presentations.length - 1]
    const key = `${d.id}:${p.id}`
    if (seen.has(key)) continue
    seen.add(key)
    items.push({ dishId: d.id, presentationId: p.id, quantity: items.length === 0 ? 12 : 1 })
  }
  const draft = createOrderDraft(items, {
    name: 'María Fernanda de los Ángeles Rodríguez Villanueva',
    phone: '+51 (987) 654-321',
    deliveryMethod: 'delivery',
    address: 'Av. Prolongación Ejército de los Libertadores 1234, Urb. Santa Rosa de Lima, distrito de prueba',
  })
  localStorage.setItem(ORDER_DRAFT_KEY, JSON.stringify(draft))
  return { productos: items.length, nombreMasLargo: longest[0]?.name }
}

const browser = await chromium.launch({ channel: 'chrome' })
const results = []
const consoleErrors = []
let seedInfo = null

for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 2, isMobile: vp.mobile, hasTouch: vp.mobile,
  })
  const page = await context.newPage()
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push({ viewport: vp.name, url: page.url(), text: m.text() }) })
  page.on('pageerror', (e) => consoleErrors.push({ viewport: vp.name, url: page.url(), text: e.message }))
  const record = async (estado, shot) => {
    await page.waitForTimeout(250)
    const m = await page.evaluate(measure)
    results.push({ viewport: vp.name, estado, ...m })
    if (shot && (vp.width === 320 || vp.name.includes('horizontal'))) {
      await page.screenshot({ path: join(outDir, `${shot}-${vp.name}.png`), fullPage: false })
    }
  }

  // 1. Carta pública
  await page.goto(`${base}/carta`, { waitUntil: 'networkidle' })
  await record('carta: carga inicial', 'carta')
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2))
  await record('carta: mitad de la página', 'carta-mitad')
  const options = page.locator('details.dish-options summary').first()
  if (await options.count()) {
    await options.scrollIntoViewIfNeeded()
    await options.click()
    await record('carta: opciones de un plato abiertas', 'carta-opciones')
  }
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await record('carta: final de la página', null)

  // 2. Checkout con carrito vacío
  await page.evaluate(() => localStorage.clear())
  await page.goto(`${base}/pedidos`, { waitUntil: 'networkidle' })
  await record('checkout: carrito vacío', null)
  await page.locator('.order-submit').first().click()
  await record('checkout: errores de validación', 'checkout-errores')

  // 3. Checkout con carrito lleno (borrador local con datos ficticios largos)
  const info = await page.evaluate(seedCart)
  seedInfo ??= info
  await page.reload({ waitUntil: 'networkidle' })
  await record('checkout: formulario delivery relleno', 'checkout-delivery')
  await page.locator('.order-submit').first().click()
  await page.waitForTimeout(300)
  const summary = page.locator('.order-summary').first()
  if (await summary.count()) await summary.scrollIntoViewIfNeeded()
  await record('checkout: resumen de la orden', 'checkout-resumen')
  await page.getByLabel(/recojo/i).first().check().catch(() => {})
  await record('checkout: recojo seleccionado', null)

  // 4. Panel del carrito con productos
  await page.locator('.cart-trigger').click()
  await page.waitForTimeout(300)
  const drawer = page.locator('#cart-drawer')
  const drawerBox = await drawer.boundingBox()
  await record('carrito: panel abierto', 'carrito')
  results.at(-1).panel = drawerBox && { ancho: Math.round(drawerBox.width), dentro: drawerBox.x >= 0 && drawerBox.x + drawerBox.width <= vp.width + 0.5 }

  await context.close()
}

await browser.close()

const fallos = results.filter((r) => !r.sinDesbordamiento || r.elementosFuera.length > 0 || (r.panel && !r.panel.dentro))
const report = {
  fecha: new Date().toISOString(),
  navegador: 'Google Chrome (Playwright, channel chrome)',
  base,
  carrito: seedInfo,
  comprobaciones: results.length,
  correctas: results.length - fallos.length,
  fallos: fallos.map((f) => ({ viewport: f.viewport, estado: f.estado, scrollWidth: f.scrollWidth, elementosFuera: f.elementosFuera })),
  erroresConsola: consoleErrors,
  resultados: results,
}
await writeFile(join(outDir, 'resultados.json'), JSON.stringify(report, null, 2))
console.log(JSON.stringify({ comprobaciones: report.comprobaciones, correctas: report.correctas, fallos: report.fallos, erroresConsola: consoleErrors.length, carrito: seedInfo }, null, 2))
