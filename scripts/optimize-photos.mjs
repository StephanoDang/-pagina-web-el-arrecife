// Reduce las fotos del restaurante para la web y genera los iconos del logo.
// Uso: node scripts/optimize-photos.mjs
// Lee los originales de src/assets/images (tal como los entregó el restaurante) y escribe:
//   - src/assets/images/portada/*.jpg  → fotos de la portada (JPEG 82 %, lado mayor limitado)
//   - src/assets/images/logo/logo-*.png → logo del encabezado
//   - public/*.png                      → icono de la pestaña y del acceso directo del celular
// Usa Chrome por medio de Playwright para no añadir dependencias de imágenes al proyecto.
import { chromium } from 'playwright'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const images = join(root, 'src/assets/images')

/** [origen, destino, lado mayor máximo, formato] */
const jobs = [
  ['comensales/comensales_1.jpeg', 'portada/comensales-familia.jpg', 1100, 'jpeg'],
  ['comensales/comensales_2.jpeg', 'portada/comensales-mesa-redonda.jpg', 1100, 'jpeg'],
  ['comensales/comensales_3.jpeg', 'portada/comensales-grupo.jpg', 1100, 'jpeg'],
  ['fachada/fachada.jpeg', 'portada/fachada.jpg', 1100, 'jpeg'],
  ['platos/platos (2).jpeg', 'portada/plato-seco.jpg', 1000, 'jpeg'],
  ['platos/platos (3).jpeg', 'portada/plato-arroz-con-mariscos.jpg', 1000, 'jpeg'],
  ['platos/platos (4).jpeg', 'portada/plato-guiso-con-frejoles.jpg', 1000, 'jpeg'],
  ['platos/platos (5).jpeg', 'portada/plato-causa-con-lomo.jpg', 1000, 'jpeg'],
  ['logo/Logo El Arrecife sin borde (1).png', 'logo/logo-160.png', 160, 'png'],
]
const icons = [
  ['logo/Logo El Arrecife sin borde (1).png', join(root, 'public/favicon.png'), 64],
  ['logo/Logo El Arrecife sin borde (1).png', join(root, 'public/apple-touch-icon.png'), 180],
]

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()

async function resize(source, maxSide, format) {
  const bytes = await readFile(join(images, source))
  const mime = format === 'png' ? 'image/png' : 'image/jpeg'
  const dataUrl = `data:${source.endsWith('.png') ? 'image/png' : 'image/jpeg'};base64,${bytes.toString('base64')}`
  const base64 = await page.evaluate(async ({ dataUrl, maxSide, mime }) => {
    const image = new Image()
    image.src = dataUrl
    await image.decode()
    const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    const context = canvas.getContext('2d')
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL(mime, 0.82).split(',')[1]
  }, { dataUrl, maxSide, mime })
  return Buffer.from(base64, 'base64')
}

async function save(path, buffer) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, buffer)
  console.log(`${path.replace(root, '')} ${(buffer.length / 1024).toFixed(0)} KB`)
}

for (const [source, target, maxSide, format] of jobs) await save(join(images, target), await resize(source, maxSide, format))
for (const [source, target, size] of icons) await save(target, await resize(source, size, 'png'))
await browser.close()
