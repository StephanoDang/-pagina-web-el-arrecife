// Día 60 — Carga de imágenes y lazy loading: comparación antes / después.
//
// Uso (desde la raíz del proyecto):
//   1. Compilar cada versión en modo local (sin Supabase) en su propia carpeta:
//        VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npx vite build --outDir <carpeta>
//      («antes» se compiló desde el commit cc9e819; «después», con los cambios del día 60.)
//   2. node --experimental-strip-types docs/qa/dia-60/medir-carga.mjs <carpeta-antes> <carpeta-después>
//   El script sirve cada carpeta él mismo (sin servidor aparte), como un alojamiento estático
//   que devuelve index.html en cualquier ruta.
//
// Fotos simuladas: el restaurante aún no entrega fotos. A los 173 platos se les pone una
// URL de Cloudinary ficticia y el script responde como lo haría Cloudinary: sin
// transformaciones, la foto original (2400 × 1350 JPEG); con `w_N` y `f_auto,q_auto`, una
// WebP de N px. Las imágenes se generan con un lienzo (degradados y formas difuminadas con
// grano), así que su peso es parecido al de una foto real, no idéntico.
//
// Red simulada: todas las respuestas pasan por un único enlace de 1,6 Mbit/s con 150 ms de
// latencia (aprox. 4G lenta / 3G rápida). El JS, el CSS y el HTML se cuentan comprimidos
// con gzip, como los sirve un alojamiento estático. Caché vacía en cada caso.
// Requiere Google Chrome (channel 'chrome').
import { chromium } from 'playwright'
import { gzipSync } from 'node:zlib'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { menuDishes } from '../../../src/data/menu.ts'

if (process.argv.length < 4) throw new Error('Uso: medir-carga.mjs <carpeta-antes> <carpeta-después>')
const folders = { antes: resolve(process.argv[2]), despues: resolve(process.argv[3]) }
const versions = { antes: 'http://antes.arrecife.qa', despues: 'http://despues.arrecife.qa' }
const mimeTypes = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' }
async function staticFile(version, pathname) {
  const root = folders[version]
  const file = normalize(join(root, decodeURIComponent(pathname)))
  if (file.startsWith(root) && extname(file)) {
    try {
      return { body: await readFile(file), contentType: mimeTypes[extname(file)] ?? 'application/octet-stream' }
    } catch { /* ruta de la app: se responde con index.html */ }
  }
  return { body: await readFile(join(root, 'index.html')), contentType: 'text/html' }
}
const outDir = dirname(fileURLToPath(import.meta.url))
const network = { kbps: 1600, rttMs: 150 }
const devices = {
  movil: { viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  escritorio: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 },
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const simulatedMenu = menuDishes.map((dish) => ({
  ...dish,
  image: { src: `https://res.cloudinary.com/arrecife-qa/image/upload/v1/platos/${dish.id}.jpg`, alt: `Foto simulada de ${dish.name}` },
}))

const browser = await chromium.launch({ channel: 'chrome' })

// --- Generador de fotos simuladas (con caché por ancho y formato) ---
const generator = await browser.newPage()
const generated = new Map()
async function simulatedPhoto(width, format) {
  const key = `${width}:${format}`
  if (!generated.has(key)) {
    generated.set(key, generator.evaluate(async ({ width, format }) => {
      let seed = 20261207
      const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32)
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = Math.round(width * 9 / 16)
      const ctx = canvas.getContext('2d')
      const scale = width / 2400
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
      gradient.addColorStop(0, '#d9c7a3'); gradient.addColorStop(0.5, '#f2efe8'); gradient.addColorStop(1, '#5b6e7a')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      for (let index = 0; index < 90; index += 1) {
        ctx.filter = `blur(${Math.round((4 + random() * 30) * scale)}px)`
        ctx.fillStyle = `hsl(${Math.round(random() * 360)} ${30 + Math.round(random() * 50)}% ${30 + Math.round(random() * 50)}%)`
        ctx.beginPath()
        ctx.ellipse(random() * canvas.width, random() * canvas.height, (40 + random() * 380) * scale, (30 + random() * 260) * scale, random() * Math.PI, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.filter = 'none'
      // Grano parecido al de una foto: es lo que más pesa al comprimir.
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
      for (let index = 0; index < pixels.data.length; index += 4) {
        const noise = (random() - 0.5) * 18
        pixels.data[index] += noise; pixels.data[index + 1] += noise; pixels.data[index + 2] += noise
      }
      ctx.putImageData(pixels, 0, 0)
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, format === 'webp' ? 'image/webp' : 'image/jpeg', format === 'webp' ? 0.72 : 0.9))
      const bytes = new Uint8Array(await blob.arrayBuffer())
      let binary = ''
      for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000))
      return btoa(binary)
    }, { width, format }).then((base64) => Buffer.from(base64, 'base64')))
  }
  return generated.get(key)
}

function cloudinaryResponse(url) {
  const transformations = url.pathname.split('/upload/')[1].split('/').filter((segment) => /^[a-z]{1,3}_/.test(segment)).join(',')
  const width = Number(/(?:^|,)w_(\d+)/.exec(transformations)?.[1] ?? 2400)
  const format = /(?:^|,)f_auto/.test(transformations) ? 'webp' : 'jpeg'
  return { width: Math.min(width, 2400), format }
}

// --- Medición de un caso ---
async function measure(version, deviceName, scenario) {
  const base = versions[version]
  const context = await browser.newContext({ ...devices[deviceName], serviceWorkers: 'block' })
  const requests = []
  const requested = []
  let linkFreeAt = 0
  const started = Date.now()
  // Enlace compartido: cada respuesta espera la latencia y su turno en el ancho de banda.
  // Al terminar el caso se cortan las descargas que sigan en cola.
  let closed = false
  const transfer = async (bytes) => {
    const now = Date.now()
    const begin = Math.max(now + network.rttMs, linkFreeAt)
    linkFreeAt = begin + (bytes * 8) / network.kbps
    while (!closed && Date.now() < linkFreeAt) await sleep(Math.min(100, linkFreeAt - Date.now()))
    if (closed) throw new Error('caso terminado')
  }
  await context.addInitScript((menu) => {
    localStorage.setItem('el-arrecife.menu.v1', JSON.stringify(menu))
    window.__lcp = 0
    window.__cls = 0
    new PerformanceObserver((list) => { for (const entry of list.getEntries()) window.__lcp = entry.startTime }).observe({ type: 'largest-contentful-paint', buffered: true })
    new PerformanceObserver((list) => { for (const entry of list.getEntries()) {
      if (entry.hadRecentInput) continue
      window.__cls += entry.value
      window.__shifts = [...(window.__shifts ?? []), { valor: Number(entry.value.toFixed(4)), ms: Math.round(entry.startTime),
        nodos: entry.sources.map((source) => source.node?.className || source.node?.nodeName || '?').slice(0, 4) }]
    } }).observe({ type: 'layout-shift', buffered: true })
  }, simulatedMenu)
  await context.route('**/*', (route) => handle(route).catch(() => route.abort().catch(() => {})))
  async function handle(route) {
    const url = new URL(route.request().url())
    const at = Date.now() - started
    if (url.hostname === 'res.cloudinary.com') {
      const { width, format } = cloudinaryResponse(url)
      const body = await simulatedPhoto(width, format)
      requested.push({ width, bytes: body.length, at })
      await transfer(body.length)
      requests.push({ type: 'imagen', path: url.pathname, bytes: body.length, width, format, at, end: Date.now() - started })
      return route.fulfill({ status: 200, contentType: `image/${format}`, body })
    }
    if (url.origin !== new URL(base).origin) return route.abort('blockedbyclient')
    const { body, contentType } = await staticFile(version, url.pathname)
    const text = /javascript|css|html|json|svg/.test(contentType)
    const bytes = text ? gzipSync(body).length : body.length
    await transfer(bytes)
    const type = /javascript/.test(contentType) ? 'js' : /css/.test(contentType) ? 'css' : /html/.test(contentType) ? 'html' : 'otro'
    requests.push({ type, path: url.pathname, bytes, at, end: Date.now() - started })
    return route.fulfill({ status: 200, contentType, body })
  }

  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const result = { version, dispositivo: deviceName, caso: scenario }
  const snapshot = (list) => ({
    peticiones: list.length,
    kB: Math.round(list.reduce((sum, item) => sum + item.bytes, 0) / 1024),
  })
  const byType = () => Object.fromEntries(['html', 'js', 'css', 'imagen'].map((type) => [type, snapshot(requests.filter((item) => item.type === type))]))

  if (scenario === 'portada') {
    await page.goto(base + '/', { waitUntil: 'load' })
    result.cargaMs = Date.now() - started
    result.alCargar = byType()
    await page.waitForTimeout(6000)
    result.trasEsperar6s = byType()
    result.lcpMs = Math.round(await page.evaluate(() => window.__lcp))
  } else if (scenario === 'carta') {
    await page.goto(base + '/carta', { waitUntil: 'domcontentloaded' })
    await page.locator('.dish-card').first().waitFor({ timeout: 60000 })
    result.primerPlatoVisibleMs = Date.now() - started
    result.cronologia = requests.filter((item) => item.type !== 'imagen').map(({ path, bytes, at, end }) => `${at}–${end} ms ${path} (${Math.round(bytes / 1024)} kB)`)
    await page.waitForLoadState('load')
    result.cargaMs = Date.now() - started
    await page.waitForTimeout(1500)
    result.lcpMs = Math.round(await page.evaluate(() => window.__lcp))
    result.sinDesplazar = byType()
    result.fotosPedidasSinDesplazar = { fotos: requested.length, kB: Math.round(requested.reduce((sum, item) => sum + item.bytes, 0) / 1024) }
    // Recorre toda la carta como alguien que la lee hasta el final.
    const height = await page.evaluate(() => document.documentElement.scrollHeight)
    for (let y = 0; y < height; y += 600) {
      await page.mouse.wheel(0, 600)
      await page.waitForTimeout(120)
    }
    await page.waitForTimeout(3000)
    result.trasRecorrer = byType()
    // Lo que pide la página al leerla entera, haya terminado o no de llegar con esta red.
    result.fotosPedidasAlRecorrer = { fotos: requested.length, kB: Math.round(requested.reduce((sum, item) => sum + item.bytes, 0) / 1024) }
    result.anchosPedidos = Object.fromEntries([...new Set(requested.map((item) => item.width))].sort((a, b) => a - b)
      .map((width) => [width, requested.filter((item) => item.width === width).length]))
    result.cls = Number((await page.evaluate(() => window.__cls)).toFixed(4))
    result.desplazamientos = await page.evaluate(() => window.__shifts ?? [])
    const images = await page.$$eval('img.dish-image', (list) => list.map((img) => ({
      shown: Math.round(img.getBoundingClientRect().width * devicePixelRatio),
      // Con srcset, naturalWidth viene corregido por densidad: el ancho real sale de la URL.
      natural: Number(img.currentSrc.match(/w_(\d+)/)?.[1] ?? 2400),
      complete: img.complete && img.naturalWidth > 0,
    })))
    const loaded = images.filter((image) => image.complete)
    result.fotosEnPagina = images.length
    result.fotosCargadas = loaded.length
    result.anchoDescargadoSobreNecesario = loaded.length
      ? Number((loaded.reduce((sum, image) => sum + image.natural / image.shown, 0) / loaded.length).toFixed(2)) : null
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(300)
    await page.screenshot({ path: join(outDir, `carta-${version}-${deviceName}.png`) })
  } else if (scenario === 'navegacion') {
    await page.goto(base + '/', { waitUntil: 'load' })
    await page.waitForTimeout(6000)
    const before = requests.length
    const clickAt = Date.now()
    await page.locator('a[href="/carta"]:visible').first().click()
    await page.locator('.dish-card').first().waitFor({ timeout: 60000 })
    result.portadaACartaMs = Date.now() - clickAt
    result.peticionesAlNavegar = requests.slice(before).filter((item) => item.type !== 'imagen').map((item) => item.path)
  }
  result.erroresDePagina = errors
  closed = true
  await context.close()
  return result
}

const results = []
const repetitions = 3
const timeKeys = ['cargaMs', 'lcpMs', 'primerPlatoVisibleMs', 'portadaACartaMs', 'cls']
function medians(runs) {
  return Object.fromEntries(timeKeys.filter((key) => key in runs[0]).map((key) => {
    const values = runs.map((run) => run[key]).sort((a, b) => a - b)
    return [key, values[Math.floor(values.length / 2)]]
  }))
}

// Filtros opcionales para repetir un solo caso: [dispositivo] [caso]
const [onlyDevice, onlyScenario, onlyVersion] = process.argv.slice(4)
for (const deviceName of Object.keys(devices).filter((name) => !onlyDevice || name === onlyDevice)) {
  for (const scenario of ['portada', 'carta', 'navegacion'].filter((name) => !onlyScenario || name === onlyScenario)) {
    for (const version of Object.keys(versions).filter((name) => !onlyVersion || name === onlyVersion)) {
      // Tres repeticiones por caso: se guarda la primera completa y la mediana de los tiempos.
      const runs = []
      for (let run = 0; run < repetitions; run += 1) runs.push(await measure(version, deviceName, scenario))
      const result = { ...runs[0], medianas: medians(runs) }
      results.push(result)
      console.log(JSON.stringify(result))
    }
  }
}
await browser.close()
if (!onlyDevice) await writeFile(join(outDir, 'resultados.json'), JSON.stringify({ red: network, dispositivos: devices, resultados: results }, null, 2) + '\n')
