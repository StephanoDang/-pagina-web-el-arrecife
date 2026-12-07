import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dishImageWidths, responsiveImage } from '../src/data/imageSources.ts'

const base = 'https://res.cloudinary.com/arrecife/image/upload/'

test('una URL de Cloudinary recibe versiones por ancho en formato y calidad automáticos', () => {
  const image = responsiveImage(`${base}v1712345/platos/cebiche.jpg`)
  assert.equal(image.src, `${base}f_auto,q_auto,c_limit,w_640/v1712345/platos/cebiche.jpg`)
  const candidates = image.srcSet.split(', ')
  assert.equal(candidates.length, dishImageWidths.length)
  assert.equal(candidates[0], `${base}f_auto,q_auto,c_limit,w_320/v1712345/platos/cebiche.jpg 320w`)
  assert.equal(candidates.at(-1), `${base}f_auto,q_auto,c_limit,w_1280/v1712345/platos/cebiche.jpg 1280w`)
})

test('las transformaciones que ya trae la URL se aplican antes del redimensionado', () => {
  const image = responsiveImage(`${base}c_fill,g_auto,ar_16:9/e_sharpen/v2/platos/jalea.jpg`, [480], 480)
  assert.equal(image.src, `${base}c_fill,g_auto,ar_16:9/e_sharpen/f_auto,q_auto,c_limit,w_480/v2/platos/jalea.jpg`)
  assert.equal(image.srcSet, `${image.src} 480w`)
})

test('sin versión ni carpetas también funciona', () => {
  assert.equal(responsiveImage(`${base}arroz.png`, [320], 320).src, `${base}f_auto,q_auto,c_limit,w_320/arroz.png`)
})

test('otras URL, URL con parámetros y rutas locales se usan tal cual', () => {
  for (const src of [
    'https://example.com/foto.jpg',
    '/fotos/plato.webp',
    `${base}v1/plato.jpg?_a=123`,
    'https://res.cloudinary.com/arrecife/video/upload/v1/clip.mp4',
    'http://res.cloudinary.com/arrecife/image/upload/v1/plato.jpg',
  ]) {
    assert.deepEqual(responsiveImage(src), { src }, src)
  }
})

test('sin anchos no se genera srcset', () => {
  assert.deepEqual(responsiveImage(`${base}v1/plato.jpg`, []), { src: `${base}v1/plato.jpg` })
})
