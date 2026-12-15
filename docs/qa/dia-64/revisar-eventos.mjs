// Día 64 (trabajo adicional) — Eventos: crear un evento desde el panel y ver su ventana en la portada.
// Comprueba que la ventana sale con el afiche, que el foco va a «Cerrar», que Esc la cierra y que no
// vuelve a salir en la misma pestaña. Capturas en escritorio (1280 × 800) y móvil (390 × 844).
// Uso: `npm run build`, `npx vite preview --port 5199` y node docs/qa/dia-64/revisar-eventos.mjs [url-base]
// Supabase simulado (../dia-61/supabase-simulado.mjs + tabla events y Storage en memoria): nada llega al
// proyecto real. supabase-js sube el afiche como multipart, así que el simulador sirve como afiche la foto
// del carrusel `tragos.jpg`.
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import { createFakeSupabase } from '../dia-61/supabase-simulado.mjs'
const base = process.argv[2] ?? 'http://localhost:5199'
const out = fileURLToPath(new URL('./', import.meta.url))
const flyer = fileURLToPath(new URL('../../../src/assets/images/tragos.jpg', import.meta.url))
const browser = await chromium.launch({ channel: 'chrome' })
const events = []; const files = new Map(); const log = []
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
async function extra(route) {
  const r = route.request(); const url = new URL(r.url()); const m = r.method()
  const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body), headers: { 'access-control-allow-origin': '*' } })
  if (url.pathname.startsWith('/storage/v1/object/public/event-images/')) {
    const f = files.get(url.pathname.split('/event-images/')[1]); return f ? route.fulfill({ status: 200, contentType: 'image/jpeg', path: flyer }) : route.fulfill({ status: 404 })
  }
  if (url.pathname.startsWith('/storage/v1/object/event-images/') && m === 'POST') {
    const p = url.pathname.split('/event-images/')[1]; files.set(p, { type: r.headers()['content-type'], body: r.postDataBuffer() }); log.push(`upload ${p} ${r.headers()['content-type']} ${r.postDataBuffer().length}B`)
    return json(200, { Key: 'event-images/' + p })
  }
  if (url.pathname === '/storage/v1/object/event-images' && m === 'DELETE') { log.push('remove ' + r.postData()); return json(200, []) }
  if (url.pathname === '/rest/v1/events') {
    if (m === 'GET') return json(200, events.filter((e) => url.searchParams.get('active') !== 'eq.true' || (e.active && e.starts_on <= today && today <= e.ends_on)))
    if (m === 'POST') { const row = { id: crypto.randomUUID(), ...r.postDataJSON() }; events.push(row); return json(201, [row]) }
    if (m === 'PATCH') { const id = url.searchParams.get('id').slice(3); const e = events.find((x) => x.id === id); Object.assign(e, r.postDataJSON()); return json(200, [e]) }
  }
  return route.fallback()
}
for (const vp of [{ n: 'escritorio', w: 1280, h: 800 }, { n: 'movil', w: 390, h: 844, mobile: true }]) {
  const fake = createFakeSupabase()
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, isMobile: !!vp.mobile, hasTouch: !!vp.mobile, locale: 'es-PE', timezoneId: 'America/Lima' })
  await fake.install(ctx); await ctx.route(/^https:\/\/[a-z0-9-]+\.supabase\.co\/(storage|rest\/v1\/events)/, extra)
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
  if (vp.n === 'escritorio') {
    await page.goto(base + '/admin/eventos', { waitUntil: 'networkidle' })
    await page.locator('#admin-email').fill(fake.credentials.email); await page.locator('#admin-password').fill(fake.credentials.password)
    await page.getByRole('button', { name: 'Entrar al panel' }).click()
    await page.getByRole('button', { name: 'Nuevo evento' }).click()
    await page.getByRole('button', { name: 'Guardar evento' }).click()
    await page.locator('#admin-event-image').setInputFiles(flyer)
    await page.locator('#admin-event-title').fill('Noche de salsa con orquesta en vivo')
    await page.locator('#admin-event-description').fill('Este sábado desde las 8 p. m. Reserva tu mesa con anticipación.')
    await page.screenshot({ path: out + 'form-lleno.png' })
    await page.getByRole('button', { name: 'Guardar evento' }).click()
    await page.getByText('Hoy se muestra:').waitFor()
    await page.screenshot({ path: out + 'panel-lista.png' })
  }
  const home = await ctx.newPage(); home.on('pageerror', (e) => errs.push(e.message))
  await home.goto(base + '/', { waitUntil: 'networkidle' })
  const dlg = home.locator('dialog.event-popup'); await dlg.waitFor({ state: 'visible', timeout: 8000 })
  await home.waitForTimeout(400); await home.screenshot({ path: out + `popup-${vp.n}.png` })
  const focused = await home.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName)
  await home.keyboard.press('Escape'); await home.waitForTimeout(200)
  const closed = !(await dlg.isVisible())
  await home.reload({ waitUntil: 'networkidle' }); await home.waitForTimeout(1500)
  const again = await home.locator('dialog.event-popup[open]').count()
  console.log(vp.n, { focused, closedWithEsc: closed, reappearsSameTab: again > 0, errs })
  await ctx.close()
}
console.log(log); await browser.close()
