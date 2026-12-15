// Día 65 (trabajo adicional) — Página pública /eventos, enlace «Eventos» del menú y cierre automático
// de la ventana de la portada. Capturas en escritorio (1280 × 800) y móvil (390 × 844).
// Uso: `npm run build`, `npx vite preview --port 5199` y node docs/qa/dia-65/revisar-pagina-eventos.mjs [url-base]
// Supabase simulado (../dia-61/supabase-simulado.mjs + tabla events en memoria): nada llega al proyecto real.
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import { createFakeSupabase } from '../dia-61/supabase-simulado.mjs'
const base = process.argv[2] ?? 'http://localhost:5199'
const out = fileURLToPath(new URL('./', import.meta.url))
const flyer = fileURLToPath(new URL('../../../src/assets/images/tragos.jpg', import.meta.url))
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
const events = [{
  id: crypto.randomUUID(), title: 'Noche de salsa con orquesta en vivo', description: 'Este sábado desde las 8 p. m.',
  image_path: 'eventos/afiche-prueba.jpg', link_path: '/reservas', starts_on: today, ends_on: today, active: true,
}]
async function extra(route) {
  const url = new URL(route.request().url())
  if (url.pathname.startsWith('/storage/v1/object/public/event-images/')) return route.fulfill({ status: 200, contentType: 'image/jpeg', path: flyer })
  if (url.pathname === '/rest/v1/events') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(events), headers: { 'access-control-allow-origin': '*' } })
  return route.fallback()
}
const browser = await chromium.launch({ channel: 'chrome' })
const results = []
for (const vp of [{ n: 'escritorio', w: 1280, h: 800 }, { n: 'movil', w: 390, h: 844, mobile: true }]) {
  const fake = createFakeSupabase()
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, isMobile: !!vp.mobile, hasTouch: !!vp.mobile, locale: 'es-PE', timezoneId: 'America/Lima' })
  await fake.install(ctx); await ctx.route(/^https:\/\/[a-z0-9-]+\.supabase\.co\/(storage|rest\/v1\/events)/, extra)
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
  // Portada: la ventana sale y se cierra sola sin tocar nada.
  await page.goto(base + '/', { waitUntil: 'networkidle' })
  const dlg = page.locator('dialog.event-popup'); await dlg.waitFor({ state: 'visible', timeout: 8000 })
  await page.waitForTimeout(500); await page.screenshot({ path: out + `popup-${vp.n}.png` })
  const openedAt = Date.now(); await dlg.waitFor({ state: 'hidden', timeout: 9000 }); const closedAfter = Date.now() - openedAt
  // Menú → Eventos.
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Eventos' }).click()
  await page.getByRole('heading', { level: 2, name: events[0].title }).waitFor()
  await page.locator('.events-card-image').evaluate((img) => img.decode())
  await page.screenshot({ path: out + `eventos-${vp.n}.png`, fullPage: true })
  const navOverflow = await page.locator('.header-content').evaluate((el) => el.scrollWidth > el.clientWidth)
  const active = await page.locator('.nav-link-active').textContent()
  results.push({ viewport: vp.n, autoCloseMs: closedAfter, activeLink: active, navOverflow, errors: errs })
  await ctx.close()
}
await browser.close()
console.log(JSON.stringify(results, null, 2))
