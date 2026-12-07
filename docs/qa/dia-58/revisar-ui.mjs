// Día 58 — Ajustes de UI en pantallas pequeñas: añadir a la carta, controles del carrito,
// tamaños táctiles y legibilidad.
// Uso: con `npx vite --port 5199` en marcha, `node docs/qa/dia-58/revisar-ui.mjs [url-base]`.
// Requiere Google Chrome instalado (Playwright con channel 'chrome'). No envía pedidos.
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const base = process.argv[2] ?? 'http://localhost:5199'
const outDir = dirname(fileURLToPath(import.meta.url))

const viewports = [
  { name: '320x568', width: 320, height: 568 },
  { name: '360x800', width: 360, height: 800 },
  { name: '375x812', width: 375, height: 812 },
  { name: '390x844', width: 390, height: 844 },
  { name: '414x896', width: 414, height: 896 },
  { name: '667x375-horizontal', width: 667, height: 375 },
  { name: '768x1024', width: 768, height: 1024 },
]

// Controles visibles de menos de 44 × 44 px y textos visibles de menos de 12 px dentro de `root`.
const audit = (rootSelector) => {
  const root = document.querySelector(rootSelector) ?? document.body
  const vw = document.documentElement.clientWidth
  const visible = (el) => {
    const r = el.getBoundingClientRect()
    const s = getComputedStyle(el)
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('.visually-hidden, [aria-hidden="true"]')
  }
  const name = (el) => (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50)
  const pequenos = []
  for (const el of root.querySelectorAll('button, a[href], summary, input, select, textarea')) {
    if (!visible(el)) continue
    const r = el.getBoundingClientRect()
    // Los enlaces dentro de un párrafo se rigen por la excepción de texto en línea de WCAG 2.5.8.
    if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') continue
    if (r.width < 44 - 0.5 || r.height < 44 - 0.5) {
      pequenos.push({ el: el.tagName.toLowerCase() + (el.className ? `.${String(el.className).split(' ')[0]}` : ''), texto: name(el), ancho: Math.round(r.width), alto: Math.round(r.height) })
    }
  }
  const textos = new Map()
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (!node.textContent.trim() || !node.parentElement || !visible(node.parentElement)) continue
    const size = parseFloat(getComputedStyle(node.parentElement).fontSize)
    if (size < 12) textos.set(node.textContent.trim().slice(0, 40), size)
  }
  return {
    sinDesbordamiento: document.documentElement.scrollWidth <= vw,
    controlesPequenos: pequenos.slice(0, 20),
    textosMenoresDe12px: [...textos].map(([texto, px]) => ({ texto, px })).slice(0, 20),
  }
}

const browser = await chromium.launch({ channel: 'chrome' })
const results = []
const flujo = []
const consoleErrors = []

for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  })
  const page = await context.newPage()
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('ERR_NAME_NOT_RESOLVED')) consoleErrors.push({ viewport: vp.name, text: m.text() }) })
  page.on('pageerror', (e) => consoleErrors.push({ viewport: vp.name, text: e.message }))
  const shoot = async (shot) => {
    if (vp.width === 320 || vp.name.includes('horizontal')) await page.screenshot({ path: join(outDir, `${shot}-${vp.name}.png`) })
  }
  const record = async (estado, root, shot) => {
    await page.waitForTimeout(200)
    results.push({ viewport: vp.name, estado, ...(await page.evaluate(audit, root)) })
    if (shot) await shoot(shot)
  }
  const cartCount = () => page.locator('.cart-trigger-count').textContent().catch(() => '0')

  await page.goto(`${base}/carta`, { waitUntil: 'networkidle' })
  await page.evaluate(() => localStorage.clear())
  await page.reload({ waitUntil: 'networkidle' })
  await record('carta: encabezado', '.menu-page', 'carta')
  const lineaDecorativa = await page.evaluate(() => getComputedStyle(document.querySelector('.menu-hero'), '::after').display)

  // Plato de presentación única: añadir dos veces.
  const single = page.locator('.dish-card:not(:has(details)) .dish-add').first()
  await single.scrollIntoViewIfNeeded()
  await single.click()
  await single.click()
  const cardStatus = await page.locator('.dish-card:not(:has(details))').first().locator('.dish-in-cart').textContent()
  await record('carta: plato con «2 en tu carrito»', '.menu-results', 'carta-anadido')

  // Plato con varias presentaciones: abrir opciones y añadir la última.
  const multi = page.locator('.dish-card:has(details)').first()
  await multi.locator('summary').scrollIntoViewIfNeeded()
  await multi.locator('summary').click()
  await multi.locator('.dish-add').last().click()
  await record('carta: opciones abiertas con botones', '.menu-results', 'carta-opciones')
  const despuesDeAnadir = await cartCount()

  // Panel del carrito: +1, −1, eliminar.
  await page.locator('.cart-trigger').click()
  await page.waitForTimeout(300)
  await record('carrito: dos líneas', '#cart-drawer', 'carrito')
  const first = page.locator('.cart-item').first()
  await first.locator('.cart-step').last().click()
  const trasMas = await first.locator('.cart-quantity').textContent()
  await first.locator('.cart-step').first().click()
  await first.locator('.cart-step').first().click()
  const trasMenos = await first.locator('.cart-quantity').textContent()
  const menosDesactivado = await first.locator('.cart-step').first().isDisabled()
  await first.locator('.cart-remove').click()
  await page.waitForTimeout(200)
  const lineas = await page.locator('.cart-item').count()
  const focoTrasEliminar = await page.evaluate(() => document.activeElement?.className ?? '')
  await record('carrito: tras eliminar una línea', '#cart-drawer', 'carrito-editado')
  const continuar = await page.locator('#cart-drawer a[href="/pedidos"]').count()
  flujo.push({
    viewport: vp.name, lineaDecorativaHero: lineaDecorativa, estadoTarjeta: cardStatus?.trim(),
    unidadesTrasAnadir: despuesDeAnadir?.trim(), cantidadTrasMas: trasMas?.replace('Cantidad: ', '').trim(),
    cantidadTrasMenos: trasMenos?.replace('Cantidad: ', '').trim(), menosDesactivadoEn1: menosDesactivado,
    lineasTrasEliminar: lineas, focoTrasEliminar, enlaceContinuar: continuar === 1,
  })
  await context.close()
}

await browser.close()

const fallos = results.filter((r) => !r.sinDesbordamiento || r.controlesPequenos.length || r.textosMenoresDe12px.length)
const report = {
  fecha: new Date().toISOString(), navegador: 'Google Chrome (Playwright, channel chrome)', base,
  comprobaciones: results.length, correctas: results.length - fallos.length,
  fallos, flujo, erroresConsola: consoleErrors, resultados: results,
}
await writeFile(join(outDir, 'resultados.json'), JSON.stringify(report, null, 2))
console.log(JSON.stringify({ comprobaciones: report.comprobaciones, correctas: report.correctas, fallos, flujo, erroresConsola: consoleErrors }, null, 2))
