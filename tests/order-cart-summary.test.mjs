import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { menuDishes } from '../src/data/menu.ts'
const vite = await createServer({
  configFile: false,
  envDir: fileURLToPath(new URL('./', import.meta.url)),
  plugins: [react()],
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
})
const [{ default: OrderCartSummary }, { default: DishCard }, { CartContext }] = await Promise.all([
  vite.ssrLoadModule('/src/pages/order/OrderCartSummary.tsx'),
  vite.ssrLoadModule('/src/components/DishCard.tsx'),
  vite.ssrLoadModule('/src/context/CartContext.ts'),
])

after(async () => vite.close())

function render(items) {
  return renderToStaticMarkup(React.createElement(MemoryRouter, null,
    React.createElement(OrderCartSummary, { items, menuDishes })))
}

test('muestra en el resumen lateral los platos, cantidades y total del carrito', () => {
  const dish = menuDishes.find((item) => item.id === 'leche-tigre')
  const html = render([{ dishId: dish.id, presentationId: 'unica', quantity: 2 }])

  assert.match(html, /Platos a pedir/)
  assert.match(html, /Leche de Tigre/)
  assert.match(html, /Cantidad: 2/)
  assert.match(html, /Total/)
  assert.match(html, /IGV incluido/)
})

test('enlaza a la carta cuando el carrito está vacío', () => {
  const html = render([])

  assert.match(html, /Aún no agregaste platos/)
  assert.match(html, /href="\/carta"/)
})

test('cada plato seleccionado muestra su cantidad y la confirmación de agregado', () => {
  const dish = menuDishes.find((item) => item.id === 'leche-tigre')
  const value = {
    items: [{ dishId: dish.id, presentationId: 'unica', quantity: 3 }],
    addItem() {},
    setQuantity() {},
    removeItem() {},
    clear() {},
  }
  const html = renderToStaticMarkup(React.createElement(CartContext.Provider, { value },
    React.createElement(DishCard, { dish, categoryId: 'leches', categoryName: 'Leches' })))

  assert.match(html, /3 en Tus platos/)
  assert.match(html, /Se agregó a Tus platos\./)
})
