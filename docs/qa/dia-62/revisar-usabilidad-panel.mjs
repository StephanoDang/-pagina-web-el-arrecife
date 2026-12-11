// Día 62 — Usabilidad del panel (formularios y tablas) con tareas del restaurante:
// crear, editar, buscar, desactivar y reactivar platos; procesar pedidos; confirmar y
// cancelar reservas; filtrar. Registra si cada tarea se completa, cuántas acciones
// necesita y lo observado, con capturas en escritorio (1280 × 800) y móvil (390 × 844).
// Uso: `npm run build`, `npx vite preview --port 5199` y
//   node docs/qa/dia-62/revisar-usabilidad-panel.mjs [url-base]
// Supabase simulado (../dia-61/supabase-simulado.mjs): datos ficticios, nada llega al proyecto real.
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createFakeSupabase } from '../dia-61/supabase-simulado.mjs'

const base = process.argv[2] ?? 'http://localhost:5199'
const outDir = dirname(fileURLToPath(import.meta.url))
const viewports = [
  { name: 'escritorio', width: 1280, height: 800, isMobile: false },
  { name: 'movil', width: 390, height: 844, isMobile: true },
]

const browser = await chromium.launch({ channel: 'chrome' })
const tareas = []
const medidas = []

for (const vp of viewports) {
  const fake = createFakeSupabase()
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.isMobile, locale: 'es-PE', timezoneId: 'America/Lima' })
  await fake.install(context)
  const page = await context.newPage()
  const errores = []
  page.on('pageerror', (e) => errores.push(e.message))
  const shot = (nombre) => page.screenshot({ path: join(outDir, `${nombre}-${vp.name}.png`), fullPage: false })
  const tarea = async (nombre, fn) => {
    let acciones = 0
    const act = async (p) => { acciones++; return p }
    try {
      const nota = await fn(act)
      tareas.push({ viewport: vp.name, tarea: nombre, completada: true, acciones, nota: nota ?? '' })
    } catch (e) {
      tareas.push({ viewport: vp.name, tarea: nombre, completada: false, acciones, nota: e.message.split('\n')[0] })
    }
  }
  // Desbordamiento horizontal de la página y de cada tabla (requiere desplazar la tabla).
  const medir = async (estado) => {
    medidas.push({ viewport: vp.name, estado, ...(await page.evaluate(() => ({
      desbordaPagina: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      tablas: [...document.querySelectorAll('.admin-table-scroll')].filter((t) => t.offsetParent).map((t) => ({ visible: t.clientWidth, contenido: t.scrollWidth })),
      controlesPequenos: [...document.querySelectorAll('.admin-main button, .admin-main select, .admin-main input, .admin-topbar button')]
        .filter((el) => el.offsetParent && (el.getBoundingClientRect().height < 43.5 || el.getBoundingClientRect().width < 43.5))
        .map((el) => `${(el.getAttribute('aria-label') || el.textContent || el.id).trim().slice(0, 30)} (${Math.round(el.getBoundingClientRect().width)}×${Math.round(el.getBoundingClientRect().height)})`).slice(0, 8),
    }))) })
  }

  await tarea('Iniciar sesión', async (act) => {
    await page.goto(base + '/admin/pedidos', { waitUntil: 'networkidle' })
    await act(page.locator('#admin-email').fill(fake.credentials.email))
    await act(page.locator('#admin-password').fill(fake.credentials.password))
    await act(page.getByRole('button', { name: 'Entrar al panel' }).click())
    await page.waitForURL('**/admin/pedidos')
    return 'Vuelve a la sección pedida antes del login (/admin/pedidos).'
  })
  await page.getByText('Datos compartidos actualizados').waitFor()
  await medir('pedidos (tablero)')
  await shot('pedidos-tablero')

  await tarea('Pedido pendiente → en preparación → entregado', async (act) => {
    const card = page.locator('.admin-orders-card', { hasText: 'Luis Mendoza' })
    await act(card.getByRole('button', { name: /Iniciar preparación/ }).click())
    await page.locator('.admin-orders-lane', { hasText: 'Luis Mendoza' }).getByRole('heading').filter({ hasText: /prepar/i }).waitFor()
    await act(page.locator('.admin-orders-card', { hasText: 'Luis Mendoza' }).getByRole('button', { name: /Marcar entregado/ }).click())
    await page.locator('.admin-orders-lane', { hasText: 'Luis Mendoza' }).getByRole('heading').filter({ hasText: /entreg/i }).waitFor()
    const estado = fake.state.orders.find((o) => o.customer_name === 'Luis Mendoza').status
    const aviso = await page.locator('.admin-sync-message').textContent().catch(() => '')
    return `Estado en el servicio: ${estado}. Aviso: «${aviso}». Sin confirmación ni opción de deshacer.`
  })

  await tarea('Ver el detalle de un pedido con delivery', async (act) => {
    await act(page.locator('.admin-orders-card', { hasText: 'Rosa Quispe' }).getByRole('button', { name: /Ver detalle/ }).click())
    const dialog = page.locator('dialog[open]')
    await dialog.waitFor()
    const texto = await dialog.textContent()
    await shot('pedido-detalle')
    await act(dialog.getByRole('button', { name: 'Cerrar', exact: true }).click())
    return ['Av. Túpac Amaru', '987654321', 'S/'].every((t) => texto.includes(t)) ? 'Muestra dirección, teléfono, productos y total.' : `Falta información: ${texto.slice(0, 120)}`
  })

  await tarea('Filtrar historial de pedidos por estado (tabla)', async (act) => {
    await act(page.getByRole('button', { name: 'Tabla', exact: true }).click())
    await act(page.locator('#admin-order-status-filter').selectOption('delivered'))
    const filas = await page.locator('.admin-table tbody tr').count()
    await medir('pedidos (tabla)')
    await shot('pedidos-tabla')
    return `${filas} filas entregadas (esperadas 2).`
  })

  await page.goto(base + '/admin/reservas', { waitUntil: 'networkidle' })
  await page.getByText('Datos compartidos actualizados').waitFor()
  await medir('reservas')
  await shot('reservas')
  await tarea('Confirmar una reserva pendiente', async (act) => {
    const fila = page.locator('.admin-table tbody tr', { hasText: 'Ana Lucía Paredes' })
    await act(fila.getByRole('button', { name: 'Confirmar' }).click())
    await fila.getByText('Confirmada').waitFor()
    return `Estado en el servicio: ${fake.state.reservations[0].status}.`
  })
  await tarea('Cancelar una reserva pendiente', async (act) => {
    const fila = page.locator('.admin-table tbody tr', { hasText: 'Jorge Salazar' })
    await act(fila.getByRole('button', { name: 'Cancelar' }).click())
    const dialog = page.locator('dialog[open]')
    const pide = await dialog.waitFor({ timeout: 1500 }).then(() => true, () => false)
    if (!pide) {
      await fila.getByText('Cancelada').waitFor()
      return 'Se cancela al primer clic, sin confirmación ni opción de deshacer.'
    }
    const texto = (await dialog.textContent()).replace(/\s+/g, ' ')
    await shot('reserva-cancelar')
    await act(dialog.getByRole('button', { name: 'Cancelar reserva' }).click())
    await fila.getByText('Cancelada').waitFor()
    return `Pide confirmación: «${texto.slice(0, 150)}». Estado en el servicio: ${fake.state.reservations[1].status}.`
  })
  await tarea('Filtrar reservas pendientes', async (act) => {
    await act(page.getByLabel('Filtrar reservas por estado').selectOption('pending'))
    const vacio = await page.locator('.admin-table-empty').textContent().catch(() => '')
    return `Sin pendientes: «${vacio}».`
  })

  await page.goto(base + '/admin/carta', { waitUntil: 'networkidle' })
  await page.getByText('Datos compartidos actualizados').waitFor()
  await medir('carta')
  await shot('carta')
  await tarea('Ir a la última página de la tabla de platos', async (act) => {
    let n = 0
    while (await page.getByRole('button', { name: 'Siguiente' }).isEnabled() && n++ < 20) await act(page.getByRole('button', { name: 'Siguiente' }).click())
    const rango = (await page.locator('.admin-dish-pagination [role="status"]').textContent()).trim()
    const filas = await page.locator('.admin-table tbody tr').count()
    return `Indicador «${rango}» con ${filas} filas visibles; ${n} clics en «Siguiente».`
  })
  await tarea('Crear plato con precio inválido y corregirlo', async (act) => {
    await act(page.getByRole('button', { name: 'Nuevo plato' }).click())
    const dialog = page.locator('dialog[open]')
    await act(dialog.locator('#admin-dish-name').fill('Cebiche de prueba QA'))
    await act(dialog.locator('#admin-dish-category').selectOption({ index: 3 }))
    await act(dialog.locator('#admin-dish-price').fill('25,5,0'))
    await act(dialog.getByRole('button', { name: 'Guardar plato' }).click())
    const error = (await dialog.locator('#admin-dish-price-error').textContent()).trim()
    const foco = await page.evaluate(() => document.activeElement?.id || document.activeElement?.textContent?.trim())
    await shot('plato-nuevo-error')
    await act(dialog.locator('#admin-dish-price').fill('25,50'))
    await act(dialog.getByRole('button', { name: 'Guardar plato' }).click())
    await dialog.waitFor({ state: 'detached' }).catch(() => page.locator('dialog[open]').waitFor({ state: 'hidden' }))
    const creado = fake.state.dishes.find((d) => d.name === 'Cebiche de prueba QA')
    return `Error mostrado: «${error}»; foco tras el error en «${foco}». Guardado con ${creado?.presentations[0].price_cents} céntimos.`
  })
  await tarea('Buscar y editar el plato creado', async (act) => {
    await page.locator('dialog[open]').waitFor({ state: 'hidden' }).catch(() => {})
    await act(page.locator('#admin-dish-search').fill('prueba QA'))
    await act(page.locator('.admin-table tbody tr', { hasText: 'Cebiche de prueba QA' }).getByRole('button', { name: 'Editar' }).click())
    const dialog = page.locator('dialog[open]')
    await act(dialog.locator('#admin-dish-name').fill('Cebiche de prueba QA editado'))
    await act(dialog.getByRole('button', { name: 'Guardar cambios' }).click())
    await page.locator('.admin-table tbody', { hasText: 'editado' }).waitFor({ timeout: 3000 }).catch(() => {})
    const filas = await page.locator('.admin-table tbody tr').allTextContents()
    return `Tras guardar, la búsqueda «prueba QA» muestra: ${filas.map((t) => t.slice(0, 40)).join(' | ')}`
  })
  await tarea('Desactivar y reactivar el plato', async (act) => {
    const fila = () => page.locator('.admin-table tbody tr', { hasText: 'Cebiche de prueba QA' })
    await act(fila().getByRole('button', { name: 'Desactivar' }).click())
    await shot('plato-desactivar')
    await act(page.locator('dialog[open]').getByRole('button', { name: 'Desactivar plato' }).click())
    await fila().getByText('Desactivado').waitFor()
    await act(fila().getByRole('button', { name: 'Reactivar' }).click())
    await fila().getByText('Disponible').waitFor()
    const aviso = await page.locator('.admin-dishes-announcement').textContent()
    return `Pide confirmación para desactivar; reactivar es directo. Aviso: «${aviso}».`
  })
  await tarea('Cerrar sesión', async (act) => {
    await act(page.getByRole('button', { name: 'Cerrar sesión' }).click())
    await page.waitForURL('**/admin/login')
  })
  await page.goto(base + '/admin', { waitUntil: 'networkidle' })
  tareas.push({ viewport: vp.name, tarea: 'Tras cerrar sesión, /admin pide login', completada: page.url().endsWith('/admin/login'), acciones: 0, nota: page.url() })
  if (errores.length) tareas.push({ viewport: vp.name, tarea: 'Errores de JavaScript', completada: false, acciones: 0, nota: errores.join(' | ') })
  await context.close()
}
await browser.close()

await writeFile(join(outDir, 'resultados.json'), JSON.stringify({ fecha: new Date().toISOString(), base, tareas, medidas }, null, 2))
for (const t of tareas) console.log(`${t.completada ? '✓' : '✗'} [${t.viewport}] ${t.tarea} (${t.acciones} acciones) ${t.nota}`)
for (const m of medidas) console.log(`· [${m.viewport}] ${m.estado}: desborda página ${m.desbordaPagina}; tablas ${JSON.stringify(m.tablas)}; controles < 44 px: ${m.controlesPequenos.join(', ') || 'ninguno'}`)
