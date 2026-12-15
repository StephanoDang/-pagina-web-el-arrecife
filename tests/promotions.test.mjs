import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  buildPromotionRow,
  currentPromotions,
  formatPromotionPrice,
  mapRemotePromotions,
  parsePromotionPrice,
  promotionToFormValues,
  validateAdminPromotionForm,
} from '../src/data/promotions.ts'

function promotion(id, startsOn, endsOn, active = true) {
  return { id, title: id, description: '', priceInCents: null, imagePath: '2026-12/a.webp', startsOn, endsOn, active }
}

const validForm = { title: '2×1 en chilcanos', description: '', price: '', startsOn: '2026-12-20', endsOn: '2026-12-21', active: true }

describe('promociones vigentes', () => {
  test('solo las activas dentro de sus fechas, la que empezó más tarde primero', () => {
    const list = [promotion('larga', '2026-12-01', '2026-12-31'), promotion('nueva', '2026-12-14', '2026-12-15'),
      promotion('futura', '2026-12-20', '2026-12-20'), promotion('oculta', '2026-12-14', '2026-12-14', false)]
    assert.deepEqual(currentPromotions(list, '2026-12-14').map((item) => item.id), ['nueva', 'larga'])
    assert.deepEqual(currentPromotions(list, '2027-01-01'), [])
  })
})

describe('precio de promoción', () => {
  test('acepta enteros, punto o coma decimal y el prefijo S/', () => {
    assert.equal(parsePromotionPrice('45'), 4500)
    assert.equal(parsePromotionPrice('45.5'), 4550)
    assert.equal(parsePromotionPrice('45,50'), 4550)
    assert.equal(parsePromotionPrice(' S/ 9999.99 '), 999999)
    assert.equal(parsePromotionPrice(''), null)
  })

  test('rechaza cero, negativos, más de dos decimales y montos desde S/ 10 000', () => {
    for (const text of ['0', '-5', '45.555', '10000', 'abc', '1.000,50']) assert.equal(parsePromotionPrice(text), undefined, text)
  })

  test('se muestra en soles', () => {
    assert.match(formatPromotionPrice(4550), /S\/\s?45\.50/)
  })
})

describe('datos de Supabase', () => {
  test('convierte el precio numérico a céntimos y descarta filas incompletas', () => {
    const rows = [
      { id: 'a', title: 'A', description: 'x', price: 45.5, image_path: '2026-12/a.webp', starts_on: '2026-12-01', ends_on: '2026-12-02', active: true },
      { id: 'b', title: 'B', price: '19.90', image_path: '2026-12/b.webp', starts_on: '2026-12-01', ends_on: '2026-12-02' },
      { id: 'c', title: 'C', price: null, image_path: '2026-12/c.webp', starts_on: '2026-12-01', ends_on: '2026-12-02', active: false },
      { id: 'd', title: 'D', price: 10, image_path: '../d.exe', starts_on: '2026-12-01', ends_on: '2026-12-02' },
      { id: 'e', title: 'E', price: 10, image_path: '2026-12/e.webp', starts_on: '2026-02-30', ends_on: '2026-12-02' },
    ]
    const mapped = mapRemotePromotions(rows)
    assert.deepEqual(mapped.map((item) => [item.id, item.priceInCents, item.active]), [['a', 4550, true], ['b', 1990, true], ['c', null, false]])
    assert.deepEqual(mapRemotePromotions(null), [])
  })
})

describe('formulario del panel', () => {
  test('un formulario completo con imagen no tiene errores', () => {
    assert.deepEqual(validateAdminPromotionForm(validForm, true), {})
    assert.deepEqual(validateAdminPromotionForm({ ...validForm, price: '35.90' }, true), {})
  })

  test('pide nombre, imagen, precio válido y fechas en orden', () => {
    const errors = validateAdminPromotionForm({ ...validForm, title: '  ', price: '0', endsOn: '2026-12-19' }, false)
    assert.ok(errors.title)
    assert.ok(errors.price)
    assert.ok(errors.endsOn)
    assert.equal(errors.image, 'Sube la imagen de la promoción.')
    assert.match(validateAdminPromotionForm(validForm, true, { type: 'image/gif', size: 10 }).image, /^La imagen debe ser/)
  })

  test('la fila guarda el precio en soles o null, y el formulario lo recupera', () => {
    assert.equal(buildPromotionRow({ ...validForm, price: '45,5', title: ' Dúo marino ' }, '2026-12/a.webp').price, 45.5)
    const row = buildPromotionRow(validForm, '2026-12/a.webp')
    assert.equal(row.price, null)
    assert.equal(row.image_path, '2026-12/a.webp')
    assert.equal(promotionToFormValues({ ...promotion('a', '2026-12-01', '2026-12-02'), priceInCents: 4550 }).price, '45.50')
  })
})
