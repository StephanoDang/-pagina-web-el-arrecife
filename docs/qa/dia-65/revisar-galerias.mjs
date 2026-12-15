// Día 65 — Galerías de la portada: foto entera en su proporción, sin fondo ni recuadro visible.
// Captura cada galería en escritorio (1280 × 800) y móvil (390 × 844), y comprueba los tiempos.
// Uso: `npm run build`, `npx vite preview --port 5199` y node docs/qa/dia-65/revisar-galerias.mjs [url-base]
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
const base = process.argv[2] ?? 'http://localhost:5199'
const out = fileURLToPath(new URL('./', import.meta.url))
const browser = await chromium.launch({ channel: 'chrome' })
for (const vp of [{ n: 'escritorio', w: 1280, h: 800 }, { n: 'movil', w: 390, h: 844, mobile: true }]) {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, isMobile: !!vp.mobile, hasTouch: !!vp.mobile })
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message))
  await page.goto(base + '/', { waitUntil: 'networkidle' })
  const galleries = page.locator('.photo-rotator')
  for (let i = 0; i < await galleries.count(); i++) {
    const gallery = galleries.nth(i)
    await gallery.scrollIntoViewIfNeeded(); await page.waitForTimeout(400)
    const box = await gallery.boundingBox()
    await page.screenshot({ path: out + `galeria-${i + 1}-${vp.n}.png`, clip: { x: 0, y: box.y - 40, width: vp.w, height: box.height + 120 } })
  }
  // Tiempos: comensales (1.ª) cambia a los 10 s; platos (2.ª) a los 5 s.
  const current = () => page.evaluate(() => [...document.querySelectorAll('.photo-rotator')].map((g) => [...g.querySelectorAll('.photo-rotator-slide')].findIndex((s) => s.classList.contains('is-current'))))
  const start = await current(); await page.waitForTimeout(5600); const at5 = await current(); await page.waitForTimeout(5000); const at10 = await current()
  console.log(vp.n, { start, at5, at10, errs })
  await ctx.close()
}
await browser.close()
