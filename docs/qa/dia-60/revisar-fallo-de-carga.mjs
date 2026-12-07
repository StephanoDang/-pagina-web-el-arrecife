// Día 60 — Página descargada aparte que no llega (red caída o versión nueva publicada).
// Uso: node docs/qa/dia-60/revisar-fallo-de-carga.mjs <carpeta-compilada>
// Sirve la compilación desde el propio script y bloquea el archivo de la carta.
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'

const root = resolve(process.argv[2] ?? 'dist')
const outDir = dirname(fileURLToPath(import.meta.url))
const base = 'http://arrecife.qa'
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' }
let blockMenu = true
const checks = []
const check = (caso, ok, detalle) => { checks.push({ caso, ok: Boolean(ok), detalle }); console.log(ok ? '✔' : '✘', caso, detalle ?? '') }

const browser = await chromium.launch({ channel: 'chrome' })
const context = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
await context.route('**/*', async (route) => {
  const url = new URL(route.request().url())
  if (url.origin !== base) return route.abort()
  if (blockMenu && /\/assets\/MenuPage-/.test(url.pathname)) return route.abort('internetdisconnected')
  const file = normalize(join(root, decodeURIComponent(url.pathname)))
  const path = file.startsWith(root) && extname(file) ? file : join(root, 'index.html')
  try {
    return route.fulfill({ status: 200, contentType: types[extname(path)] ?? 'application/octet-stream', body: await readFile(path) })
  } catch {
    return route.fulfill({ status: 200, contentType: 'text/html', body: await readFile(join(root, 'index.html')) })
  }
})
const page = await context.newPage()
const errors = []
page.on('pageerror', (error) => errors.push(error.message))

await page.goto(`${base}/`, { waitUntil: 'load' })
await page.locator('a[href="/carta"]:visible').first().click()
const alert = page.locator('.page-loading[role="alert"]')
await alert.waitFor({ timeout: 10000 }).catch(() => {})
check('Sin la carta: aviso «No se pudo cargar esta sección» con botón para volver a cargar',
  await alert.isVisible() && await alert.getByRole('button', { name: 'Volver a cargar' }).isVisible(), (await alert.textContent().catch(() => ''))?.trim())
check('El encabezado y el pie siguen visibles (el fallo no deja la página en blanco)',
  await page.locator('.site-header').isVisible() && await page.locator('.site-footer').count() === 1)
await page.screenshot({ path: join(outDir, 'fallo-de-carga-375x812.png') })

await page.locator('a[href="/"]:visible').first().click()
await page.waitForTimeout(300)
check('Al ir a otra página el aviso desaparece y la portada se muestra', !(await alert.isVisible()) && await page.locator('.photo-slot').count() > 0)

blockMenu = false
await page.locator('a[href="/carta"]:visible').first().click()
await page.waitForTimeout(500)
const cards = await page.locator('.dish-card').count()
// La importación fallida queda en caché del navegador: puede hacer falta recargar.
if (cards === 0 && await alert.isVisible()) {
  await alert.getByRole('button', { name: 'Volver a cargar' }).click()
  await page.locator('.dish-card').first().waitFor({ timeout: 10000 }).catch(() => {})
}
check('Con la conexión de vuelta la carta se recupera (navegando o con «Volver a cargar»)',
  await page.locator('.dish-card').count() > 0, cards > 0 ? 'al navegar' : 'tras «Volver a cargar»')
check('Sin errores de JavaScript no controlados', errors.length === 0, errors.join(' | '))

await browser.close()
console.log(`${checks.filter((item) => item.ok).length}/${checks.length} correctas`)
process.exitCode = checks.every((item) => item.ok) ? 0 : 1
