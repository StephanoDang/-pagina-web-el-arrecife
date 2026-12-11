// Día 61 — Auditoría de accesibilidad con axe-core (el motor de las auditorías de Lighthouse)
// en las páginas públicas y en el panel, incluidos estados interactivos (modales, errores,
// carrito, vistas del panel), más comprobaciones de teclado: enlace de salto, foco visible,
// foco dentro de los modales y vuelta del foco al cerrarlos.
// Uso: `npm run build`, `npx vite preview --port 5199` y
//   AXE_PATH=<ruta a axe-core/axe.min.js> node docs/qa/dia-61/auditar-accesibilidad.mjs [url-base]
// Supabase se simula (supabase-simulado.mjs): no se envía nada al proyecto real.
import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createFakeSupabase } from './supabase-simulado.mjs'

const base = process.argv[2] ?? 'http://localhost:5199'
const outDir = dirname(fileURLToPath(import.meta.url))
if (!process.env.AXE_PATH) throw new Error('Indica AXE_PATH con la ruta de axe-core/axe.min.js')
const axeSource = await readFile(process.env.AXE_PATH, 'utf8')

const viewports = [
  { name: 'escritorio', width: 1280, height: 800, isMobile: false },
  { name: 'movil', width: 390, height: 844, isMobile: true },
]

const browser = await chromium.launch({ channel: 'chrome' })
const results = []
const teclado = []

async function axe(page, viewport, estado) {
  await page.waitForTimeout(250)
  await page.addScriptTag({ content: axeSource })
  const r = await page.evaluate(async () => {
    // Mismas etiquetas que Lighthouse: WCAG 2.0/2.1/2.2 A y AA y buenas prácticas.
    const res = await window.axe.run(document, { resultTypes: ['violations', 'incomplete'], rules: { 'target-size': { enabled: true } } })
    const pack = (list) => list.map((v) => ({ id: v.id, impacto: v.impact, nodos: v.nodes.map((n) => ({ selector: n.target.join(' '), resumen: n.failureSummary?.split('\n').slice(0, 3).join(' ') })) }))
    return { violaciones: pack(res.violations), revisar: pack(res.incomplete.filter((v) => v.id === 'color-contrast')) }
  })
  results.push({ viewport, estado, ...r })
}

// Indicador de foco: contorno o sombra distintos de los del elemento sin foco.
const focoVisible = () => {
  const el = document.activeElement
  if (!el || el === document.body) return { elemento: 'body', visible: false }
  // El indicador puede estar en el propio control o en su contenedor (:focus-within).
  const marcado = (node) => { const s = getComputedStyle(node); return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none' }
  const visible = marcado(el) || (el.parentElement !== null && el.parentElement.matches(':focus-within') && marcado(el.parentElement))
  return { elemento: `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} «${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40)}»`, visible }
}

for (const vp of viewports) {
  const fake = createFakeSupabase()
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.isMobile, locale: 'es-PE', timezoneId: 'America/Lima' })
  await fake.install(context)
  const page = await context.newPage()

  // --- Público ---
  for (const [ruta, estado] of [['/', 'inicio'], ['/carta', 'carta'], ['/pedidos', 'pedido vacío'], ['/reservas', 'reserva'], ['/no-existe', 'página no encontrada']]) {
    await page.goto(base + ruta, { waitUntil: 'networkidle' })
    await axe(page, vp.name, estado)
  }

  // Enlace de salto (solo teclado: en escritorio).
  if (!vp.isMobile) {
    await page.goto(base + '/carta', { waitUntil: 'networkidle' })
    await page.keyboard.press('Tab')
    const primero = await page.evaluate(focoVisible)
    await page.keyboard.press('Enter')
    const destino = await page.evaluate(() => document.activeElement?.id)
    teclado.push({ prueba: 'Web pública: primer Tab y enlace de salto', resultado: `${primero.elemento}, foco visible: ${primero.visible}; tras Enter, foco en #${destino}`, correcto: primero.visible && destino === 'contenido' })
    const sinFoco = []
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab')
      const f = await page.evaluate(focoVisible)
      if (!f.visible) sinFoco.push(f.elemento)
    }
    teclado.push({ prueba: 'Web pública: 25 Tab por la carta con indicador de foco', resultado: sinFoco.length ? `Sin indicador: ${[...new Set(sinFoco)].join(', ')}` : 'Todos con indicador', correcto: sinFoco.length === 0 })
  }

  // Carta con opciones y carrito con productos.
  await page.goto(base + '/carta', { waitUntil: 'networkidle' })
  const anadir = page.locator('.dish-card button', { hasText: /Añadir|\+/ }).first()
  if (await anadir.count()) {
    await anadir.click()
    await page.locator('.cart-trigger').first().click()
    await axe(page, vp.name, 'carrito abierto con producto')
    await page.keyboard.press('Escape')
  }

  // Formularios con errores.
  await page.goto(base + '/pedidos', { waitUntil: 'networkidle' })
  const enviarPedido = page.locator('form button[type="submit"]').first()
  if (await enviarPedido.count()) { await enviarPedido.click(); await axe(page, vp.name, 'pedido con errores') }
  await page.goto(base + '/reservas', { waitUntil: 'networkidle' })
  await page.locator('form button[type="submit"]').first().click()
  await axe(page, vp.name, 'reserva con errores')

  // --- Panel ---
  await page.goto(base + '/admin/login', { waitUntil: 'networkidle' })
  await page.locator('#admin-email').fill('x@example.com')
  await page.locator('#admin-password').fill('incorrecta')
  await page.getByRole('button', { name: 'Entrar al panel' }).click()
  await page.getByRole('alert').waitFor()
  await axe(page, vp.name, 'login con error')
  await page.locator('#admin-email').fill(fake.credentials.email)
  await page.locator('#admin-password').fill(fake.credentials.password)
  await page.getByRole('button', { name: 'Entrar al panel' }).click()
  await page.waitForURL('**/admin')
  await axe(page, vp.name, 'panel: resumen')

  if (!vp.isMobile) {
    await page.goto(base + '/admin', { waitUntil: 'networkidle' })
    await page.keyboard.press('Tab')
    const primero = await page.evaluate(focoVisible)
    await page.keyboard.press('Enter')
    await page.waitForTimeout(150)
    const destino = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName)
    teclado.push({ prueba: 'Panel: primer Tab y enlace «Saltar al contenido»', resultado: `${primero.elemento}, foco visible: ${primero.visible}; tras Enter, foco en ${destino}; URL ${new URL(page.url()).pathname}${new URL(page.url()).hash}`, correcto: primero.visible && destino === 'admin-main' })
  }

  await page.goto(base + '/admin/pedidos', { waitUntil: 'networkidle' })
  await page.getByText('Datos compartidos actualizados').waitFor()
  await axe(page, vp.name, 'panel: pedidos (tablero)')
  await page.getByRole('button', { name: 'Tabla', exact: true }).click()
  await axe(page, vp.name, 'panel: pedidos (tabla)')
  const verDetalle = page.locator('.admin-table').getByRole('button', { name: /Ver detalle/ }).first()
  await verDetalle.focus()
  await page.keyboard.press('Enter')
  await page.locator('dialog[open]').waitFor()
  const enModal = await page.evaluate(() => Boolean(document.activeElement?.closest('dialog[open]')))
  await axe(page, vp.name, 'panel: detalle de pedido')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  const vuelve = await page.evaluate(() => document.activeElement?.textContent?.trim())
  if (!vp.isMobile) teclado.push({ prueba: 'Panel: detalle de pedido con teclado', resultado: `foco dentro del modal: ${enModal}; Escape cierra y el foco vuelve a «${vuelve}»`, correcto: enModal && /Ver detalle/.test(vuelve ?? '') })

  await page.goto(base + '/admin/reservas', { waitUntil: 'networkidle' })
  await page.getByText('Datos compartidos actualizados').waitFor()
  await axe(page, vp.name, 'panel: reservas')

  await page.goto(base + '/admin/carta', { waitUntil: 'networkidle' })
  await page.getByText('Datos compartidos actualizados').waitFor().catch(() => {})
  await axe(page, vp.name, 'panel: carta')
  const nuevo = page.getByRole('button', { name: 'Nuevo plato' })
  await nuevo.focus()
  await page.keyboard.press('Enter')
  await page.locator('dialog[open]').waitFor()
  await page.getByRole('button', { name: 'Guardar plato' }).click()
  await axe(page, vp.name, 'panel: nuevo plato con errores')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  const vuelveNuevo = await page.evaluate(() => document.activeElement?.textContent?.trim())
  if (!vp.isMobile) teclado.push({ prueba: 'Panel: modal «Nuevo plato» con teclado', resultado: `Escape cierra y el foco vuelve a «${vuelveNuevo}»`, correcto: vuelveNuevo === 'Nuevo plato' })
  await page.locator('.admin-table').getByRole('button', { name: /Desactivar/ }).first().click()
  await page.locator('dialog[open]').waitFor()
  await axe(page, vp.name, 'panel: confirmar desactivación')

  if (vp.name === 'escritorio') {
    await page.keyboard.press('Escape')
    await page.screenshot({ path: join(outDir, 'panel-carta-escritorio.png') })
  }
  await context.close()
}
await browser.close()

const resumen = {}
for (const r of results) for (const v of r.violaciones) {
  resumen[v.id] ??= { impacto: v.impacto, estados: new Set(), nodos: new Set() }
  resumen[v.id].estados.add(`${r.viewport}: ${r.estado}`)
  v.nodos.forEach((n) => resumen[v.id].nodos.add(n.selector))
}
const salida = {
  fecha: new Date().toISOString(), base, estadosRevisados: results.length,
  resumen: Object.fromEntries(Object.entries(resumen).map(([id, v]) => [id, { impacto: v.impacto, estados: [...v.estados], nodos: [...v.nodos].slice(0, 15) }])),
  teclado, detalle: results,
}
await writeFile(join(outDir, 'resultados.json'), JSON.stringify(salida, null, 2))
console.log(`Estados revisados: ${results.length}`)
for (const [id, v] of Object.entries(salida.resumen)) console.log(`✗ ${id} (${v.impacto}) en ${v.estados.length} estados: ${v.nodos.slice(0, 4).join(' | ')}`)
if (!Object.keys(salida.resumen).length) console.log('✓ axe: 0 violaciones')
for (const t of teclado) console.log(`${t.correcto ? '✓' : '✗'} ${t.prueba}: ${t.resultado}`)
const revisar = results.filter((r) => r.revisar.length).map((r) => `${r.viewport}: ${r.estado} (${r.revisar[0].nodos.length})`)
if (revisar.length) console.log(`Contraste a revisar a mano (fondos con imagen/degradado): ${revisar.join('; ')}`)
