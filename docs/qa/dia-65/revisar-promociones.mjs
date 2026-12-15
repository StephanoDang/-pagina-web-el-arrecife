// Día 65 (trabajo adicional) — Promociones, fotos de la portada y logo.
// 1) Crea una promoción desde /admin/promociones (imagen, título, precio, fechas).
// 2) Revisa la franja de la portada, la página /promociones, el logo y las fotos.
// 3) Mide que el encabezado no se desborde en varios anchos de pantalla.
// Uso: `npm run build`, `npx vite preview --port 5199` y node docs/qa/dia-65/revisar-promociones.mjs [url-base]
// Supabase simulado (../dia-61/supabase-simulado.mjs + tablas promotions/events y Storage en memoria).
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import { createFakeSupabase } from '../dia-61/supabase-simulado.mjs'
const base = process.argv[2] ?? 'http://localhost:5199'
const out = fileURLToPath(new URL('./', import.meta.url))
const flyer = fileURLToPath(new URL('../../../src/assets/images/portada/plato-arroz-con-mariscos.jpg', import.meta.url))
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
const promotions = [
  { id: crypto.randomUUID(), title: 'Dúo marino para dos', description: 'Cebiche + chicharrón de pescado y dos chichas.', price: 59.9, image_path: '2026-12/duo.jpg', starts_on: today, ends_on: today, active: true },
  { id: crypto.randomUUID(), title: '2×1 en chilcanos', description: 'De lunes a jueves, todo el día.', price: null, image_path: '2026-12/chilcano.jpg', starts_on: today, ends_on: today, active: true },
]
const log = []
async function extra(route) {
  const r = route.request(); const url = new URL(r.url()); const m = r.method()
  const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body), headers: { 'access-control-allow-origin': '*' } })
  if (url.pathname.startsWith('/storage/v1/object/public/')) return route.fulfill({ status: 200, contentType: 'image/jpeg', path: flyer })
  if (url.pathname.startsWith('/storage/v1/object/promotion-images/') && m === 'POST') { log.push('upload ' + url.pathname.split('/promotion-images/')[1]); return json(200, { Key: 'x' }) }
  if (url.pathname === '/rest/v1/events') return json(200, [])
  if (url.pathname === '/rest/v1/promotions') {
    if (m === 'GET') return json(200, promotions.filter((p) => url.searchParams.get('active') !== 'eq.true' || (p.active && p.starts_on <= today && today <= p.ends_on)))
    if (m === 'POST') { const row = { id: crypto.randomUUID(), ...r.postDataJSON() }; log.push('insert ' + JSON.stringify(r.postDataJSON())); promotions.push(row); return json(201, [row]) }
  }
  return route.fallback()
}
const browser = await chromium.launch({ channel: 'chrome' })
async function context(width, height, mobile = false) {
  const fake = createFakeSupabase()
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, locale: 'es-PE', timezoneId: 'America/Lima' })
  await fake.install(ctx); await ctx.route(/^https:\/\/[a-z0-9-]+\.supabase\.co\/(storage|rest\/v1\/(events|promotions))/, extra)
  return { ctx, fake }
}
const errs = []
const watch = (page) => { page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (msg) => msg.type() === 'error' && errs.push(msg.text())) }

// 1) Panel.
{
  const { ctx, fake } = await context(1280, 900)
  const page = await ctx.newPage(); watch(page)
  await page.goto(base + '/admin/promociones', { waitUntil: 'networkidle' })
  await page.locator('#admin-email').fill(fake.credentials.email); await page.locator('#admin-password').fill(fake.credentials.password)
  await page.getByRole('button', { name: 'Entrar al panel' }).click()
  await page.getByRole('button', { name: 'Nueva promoción' }).click()
  await page.locator('#admin-promotion-price').fill('0')
  await page.getByRole('button', { name: 'Guardar promoción' }).click()
  const priceError = await page.locator('#admin-promotion-price-error').textContent()
  await page.locator('#admin-promotion-image').setInputFiles(flyer)
  await page.locator('#admin-promotion-title').fill('Arroz con mariscos + chicha')
  await page.locator('#admin-promotion-description').fill('Solo este fin de semana.')
  await page.locator('#admin-promotion-price').fill('35,90')
  await page.screenshot({ path: out + 'promo-form.png' })
  await page.getByRole('button', { name: 'Guardar promoción' }).click()
  await page.getByText('Hoy se muestran 3 promociones en la web.').waitFor()
  await page.screenshot({ path: out + 'promo-panel.png' })
  console.log('panel:', { priceError, log })
  await ctx.close()
}

// 2) Portada y página pública.
for (const vp of [{ n: 'escritorio', w: 1280, h: 800 }, { n: 'movil', w: 390, h: 844, mobile: true }]) {
  const { ctx } = await context(vp.w, vp.h, vp.mobile)
  const page = await ctx.newPage(); watch(page)
  await page.goto(base + '/', { waitUntil: 'networkidle' })
  await page.locator('.home-promotions').waitFor()
  for (const img of await page.locator('img').all()) await img.scrollIntoViewIfNeeded()
  await page.waitForTimeout(600)
  await page.screenshot({ path: out + `portada-${vp.n}.png`, fullPage: true })
  const broken = await page.evaluate(() => [...document.images].filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.src))
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Promociones' }).click()
  await page.locator('.promotion-card').first().waitFor()
  await page.waitForTimeout(400)
  await page.screenshot({ path: out + `promociones-${vp.n}.png`, fullPage: true })
  const cards = await page.locator('.promotion-card').count()
  console.log(vp.n, { broken, cards })
  await ctx.close()
}

// 3) Encabezado en varios anchos.
for (const width of [1440, 1280, 1100, 1024, 900, 800, 701, 700, 414, 390, 360, 320]) {
  const { ctx } = await context(width, 800, width <= 700)
  const page = await ctx.newPage()
  await page.goto(base + '/carta', { waitUntil: 'networkidle' })
  const m = await page.evaluate(() => {
    const header = document.querySelector('.header-content')
    const nav = document.querySelector('.nav-list')
    const overflow = header.scrollWidth > header.clientWidth + 1 || document.documentElement.scrollWidth > window.innerWidth
    return { overflow, navScrolls: nav.scrollWidth > nav.clientWidth + 1, height: Math.round(header.getBoundingClientRect().height) }
  })
  if ([1100, 900, 701, 360].includes(width)) await page.screenshot({ path: out + `header-${width}.png`, clip: { x: 0, y: 0, width, height: 140 } })
  console.log('header', width, m)
  await ctx.close()
}
await browser.close()
console.log('errores:', errs)
