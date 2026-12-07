import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CART_STORAGE_KEY, loadCart, parseStoredCart, saveCart, serializeCart } from '../src/data/cartStorage.ts'

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, value) },
  }
}

const items = [
  { dishId: 'ceviche-clasico', presentationId: 'personal', quantity: 2 },
  { dishId: 'chicha-morada', presentationId: 'jarra', quantity: 1 },
]

test('el carrito guardado se recupera igual tras recargar', () => {
  const storage = memoryStorage()
  assert.equal(saveCart(items, storage), true)
  assert.deepEqual(loadCart(() => [], storage), items)
})

test('un carrito vacío guardado no se reemplaza por el borrador antiguo', () => {
  const storage = memoryStorage()
  saveCart([], storage)
  assert.deepEqual(loadCart(() => items, storage), [])
})

test('sin carrito guardado se usan las líneas del borrador anterior', () => {
  const draftLines = items.map((item) => ({ ...item, name: 'x', unitPriceInCents: 100 }))
  assert.deepEqual(loadCart(() => draftLines, memoryStorage()), items)
})

test('datos corruptos o de otra versión no rompen la carga', () => {
  for (const raw of ['{', 'null', '[]', '{"version":2,"items":[]}', '{"version":1,"items":{}}']) {
    assert.equal(parseStoredCart(raw), null, raw)
    assert.deepEqual(loadCart(() => [], memoryStorage({ [CART_STORAGE_KEY]: raw })), [])
  }
})

test('se descartan solo las líneas inválidas o repetidas', () => {
  const raw = JSON.stringify({
    version: 1,
    items: [
      items[0],
      { ...items[0], quantity: 9 },
      { dishId: 'a', presentationId: 'b', quantity: 0 },
      { dishId: 'a', presentationId: 'b', quantity: 1.5 },
      { dishId: 'a', presentationId: 'b', quantity: '2' },
      { dishId: '', presentationId: 'b', quantity: 1 },
      'texto',
      items[1],
    ],
  })
  assert.deepEqual(parseStoredCart(raw), items)
})

test('productos que ya no están en la carta se conservan para avisar en el panel', () => {
  const unknown = [{ dishId: 'plato-retirado', presentationId: 'unica', quantity: 1 }]
  assert.deepEqual(parseStoredCart(serializeCart(unknown)), unknown)
})

test('si el navegador bloquea el almacenamiento, el carrito sigue en memoria sin errores', () => {
  const blocked = {
    getItem: () => { throw new Error('SecurityError') },
    setItem: () => { throw new Error('QuotaExceededError') },
  }
  assert.deepEqual(loadCart(() => items, blocked), items)
  assert.equal(saveCart(items, blocked), false)
  assert.equal(saveCart(items, null), false)
})

test('solo se guardan los campos del carrito', () => {
  const storage = memoryStorage()
  saveCart([{ ...items[0], name: 'Ceviche', extra: true }], storage)
  assert.deepEqual(JSON.parse(storage.data.get(CART_STORAGE_KEY)), { version: 1, items: [items[0]] })
})
