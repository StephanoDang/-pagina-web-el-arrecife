// Día 65 — Mapa en «Nuestro local» y foto de comensales más grande.
// Uso: `npm run build`, `npx vite preview --port 5199` y node docs/qa/dia-65/revisar-mapa.mjs [url-base]
// El mapa de Google se sustituye por una página simple para no salir a internet: solo se comprueba
// que el iframe apunta a las coordenadas del local y que cabe en la sección.
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
const base = process.argv[2] ?? 'http://localhost:5199'
const out = fileURLToPath(new URL('./', import.meta.url))
const browser = await chromium.launch({ channel: 'chrome' })
for (const vp of [{ n: 'escritorio', w: 1280, h: 800 }, { n: 'tablet', w: 900, h: 1000 }, { n: 'movil', w: 390, h: 844, mobile: true }]) {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, isMobile: !!vp.mobile, hasTouch: !!vp.mobile })
  await ctx.route(/^https:\/\/maps\.google\.com\//, (route) => route.fulfill({ contentType: 'text/html', body: '<body style="margin:0;display:grid;place-items:center;height:100vh;background:#cfe3d4;font:16px sans-serif">[mapa de Google]</body>' }))
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message))
  await page.goto(base + '/', { waitUntil: 'networkidle' })
  const guests = page.locator('.photo-frame-guests'); await guests.scrollIntoViewIfNeeded(); await page.waitForTimeout(400)
  const gBox = await guests.boundingBox(); const img = await guests.locator('.is-current img').boundingBox()
  await page.screenshot({ path: out + `comensales-${vp.n}.png`, clip: { x: 0, y: Math.max(0, gBox.y - 40), width: vp.w, height: gBox.height + 80 } })
  const map = page.locator('.home-map'); await map.scrollIntoViewIfNeeded(); await page.waitForTimeout(600)
  const section = await page.locator('.home-location').boundingBox()
  await page.screenshot({ path: out + `local-${vp.n}.png`, clip: { x: 0, y: section.y, width: vp.w, height: section.height } })
  const src = await page.locator('.home-map iframe').getAttribute('src')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  console.log(vp.n, { marco: [Math.round(gBox.width), Math.round(gBox.height)], foto: [Math.round(img.width), Math.round(img.height)], src, overflow, errs })
  await ctx.close()
}
await browser.close()
