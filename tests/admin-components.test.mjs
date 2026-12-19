import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import { fileURLToPath } from 'node:url'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { requestAdminModalClose, syncAdminModal } from '../src/pages/admin/components/adminModalState.ts'

const vite = await createServer({
  configFile: false,
  // Ignora .env.local: las pruebas verifican el modo sin Supabase en cualquier PC
  envDir: fileURLToPath(new URL('./', import.meta.url)),
  plugins: [react()],
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
})

const [{ default: AdminTable }, { default: AdminButton }, { default: AdminModal }, { default: AdminDishManagementPage }, { default: AdminOrderManagementPage }, { default: AdminOrderDetail }, { default: AdminReservationManagementPage }, { AuthContext }] = await Promise.all([
  vite.ssrLoadModule('/src/pages/admin/components/AdminTable.tsx'),
  vite.ssrLoadModule('/src/pages/admin/components/AdminButton.tsx'),
  vite.ssrLoadModule('/src/pages/admin/components/AdminModal.tsx'),
  vite.ssrLoadModule('/src/pages/admin/AdminDishManagementPage.tsx'),
  vite.ssrLoadModule('/src/pages/admin/AdminOrderManagementPage.tsx'),
  vite.ssrLoadModule('/src/pages/admin/AdminOrderDetail.tsx'),
  vite.ssrLoadModule('/src/pages/admin/AdminReservationManagementPage.tsx'),
  vite.ssrLoadModule('/src/context/AuthContext.ts'),
])

after(async () => vite.close())

test('la tabla presenta el mensaje vacío en una fila anunciable', () => {
  const html = renderToStaticMarkup(React.createElement(AdminTable, {
    caption: 'Platos',
    columns: [{ key: 'name', header: 'Nombre', render: (row) => row.name }],
    rows: [],
    getRowKey: (row) => row.id,
    emptyMessage: 'No hay platos disponibles.',
  }))

  assert.match(html, /role="status"/)
  assert.match(html, /colSpan|colspan="1"/)
  assert.match(html, /No hay platos disponibles\./)
})

test('la tabla ofrece una región enfocada por teclado para desplazamiento', () => {
  const html = renderToStaticMarkup(React.createElement(AdminTable, {
    caption: 'Pedidos recientes',
    columns: [{ key: 'id', header: 'Código', render: (row) => row.id }],
    rows: [{ id: 'PED-1' }],
    getRowKey: (row) => row.id,
  }))

  assert.match(html, /role="region"/)
  assert.match(html, /tabindex="0"/)
  assert.match(html, /flecha/)
})

test('el botón sigue usando el comportamiento de teclado nativo', () => {
  const html = renderToStaticMarkup(React.createElement(AdminButton, { variant: 'secondary' }, 'Cancelar'))
  assert.match(html, /^<button/)
  assert.match(html, /type="button"/)
  assert.match(html, /admin-button--secondary/)
})

test('el modal publica un diálogo con nombre accesible y sincroniza su apertura', () => {
  const html = renderToStaticMarkup(React.createElement(AdminModal, {
    open: true, title: 'Editar plato', onClose() {}, children: 'Formulario',
  }))
  assert.match(html, /<dialog aria-labelledby=/)
  assert.match(html, /Cerrar ventana/)

  const calls = []
  const dialog = {
    open: false,
    showModal() { calls.push('show'); this.open = true },
    close() { calls.push('close'); this.open = false },
  }
  syncAdminModal(dialog, true)
  syncAdminModal(dialog, true)
  syncAdminModal(dialog, false)
  assert.deepEqual(calls, ['show', 'close'])
})

test('Escape cierra el diálogo cancelando la acción nativa', () => {
  let defaultPrevented = false
  let closeRequested = false
  requestAdminModalClose({ preventDefault() { defaultPrevented = true } }, () => { closeRequested = true })
  assert.equal(defaultPrevented, true)
  assert.equal(closeRequested, true)
})

test('Carta integra la gestión de ejemplo, edición y acciones de disponibilidad', () => {
  const html = renderToStaticMarkup(React.createElement(AdminDishManagementPage))
  assert.match(html, /Gestión de platos/)
  assert.match(html, /Nuevo plato/)
  assert.match(html, /Platos de demostración/)
  assert.match(html, /Editar/)
  assert.match(html, /Desactivar/)
  assert.match(html, /Nombre del plato/)
  assert.match(html, /Selecciona una categoría/)
  assert.match(html, /Precio de la primera presentación/)
  assert.match(html, /Confirmar desactivación/)
  assert.match(html, /Cancelar/)
})

test('Carta para un trabajador: solo disponibilidad, sin crear ni editar platos', async () => {
  const { AuthContext } = await vite.ssrLoadModule('/src/context/AuthContext.ts')
  const staff = { isAuthenticated: true, isLoading: false, role: 'staff', staffName: 'Luis', userId: 'u1', signIn: async () => 'signed-in', signUp: async () => ({ ok: true, needsConfirmation: true }), requestPasswordReset: async () => 'sent', signOut: async () => {} }
  const html = renderToStaticMarkup(React.createElement(AuthContext.Provider, { value: staff }, React.createElement(AdminDishManagementPage)))
  assert.match(html, /Tu cuenta es de <strong>trabajador<\/strong>/)
  assert.doesNotMatch(html, /Nuevo plato/)
  assert.doesNotMatch(html, />Editar</)
  assert.match(html, /Desactivar/)
})

test('Pedidos presenta la tabla entrante y el estado vacío sin confundir borradores con órdenes', () => {
  const html = renderToStaticMarkup(React.createElement(AdminOrderManagementPage))
  assert.match(html, /Órdenes entrantes/)
  assert.match(html, /Código/)
  assert.match(html, /Recibido/)
  assert.match(html, /Pedidos recibidos/)
  assert.match(html, /0 órdenes recibidas/)
  assert.match(html, /Aún no hay órdenes recibidas/)
  assert.match(html, /todavía son borradores/)
  assert.match(html, /aria-label="Vista de pedidos"/)
  assert.match(html, /aria-pressed="true" class="admin-button admin-button--primary" type="button">Tablero/)
  assert.match(html, /class="admin-orders-board" aria-label="Pedidos por estado"/)
  assert.match(html, /<div hidden="">/)
  assert.match(html, /Pendiente/)
  assert.match(html, /En preparación/)
  assert.match(html, /Entregado/)
  assert.doesNotMatch(html, /Delivery|Dirección/)
  assert.match(html, /No hay pedidos en este estado/)
})

test('el tablero muestra acciones para avanzar y omite acciones para pedidos entregados', () => {
  const initialOrders = [
    { id: 'PED-101', receivedAt: '2026-11-12T15:00:00.000Z', customerName: 'Ana', totalInCents: 2500, status: 'pending' },
    { id: 'PED-102', receivedAt: '2026-11-12T15:05:00.000Z', customerName: 'Luis', totalInCents: 3500, status: 'preparing' },
    { id: 'PED-103', receivedAt: '2026-11-12T15:10:00.000Z', customerName: 'Sol', totalInCents: 4500, status: 'delivered' },
  ]
  const html = renderToStaticMarkup(React.createElement(AdminOrderManagementPage, { initialOrders }))
  assert.match(html, /Iniciar preparación PED-101/)
  assert.match(html, /Marcar entregado PED-102/)
  assert.doesNotMatch(html, /Marcar entregado PED-103/)
})

test('el detalle del pedido presenta cliente, recojo, cantidades e importes sin dirección', () => {
  const order = {
    id: 'PED-301', receivedAt: '2026-11-13T15:00:00.000Z', customerName: 'Ana Pérez', customerPhone: '+51999999999',
    totalInCents: 9600, status: 'preparing',
    items: [{ id: 'jalea', name: 'Jalea Arrecife', presentation: 'Personal', quantity: 2, unitPriceInCents: 4800 }],
  }
  const html = renderToStaticMarkup(React.createElement(AdminOrderDetail, { order, onClose() {} }))
  assert.match(html, /Detalle PED-301/)
  assert.match(html, /Ana Pérez/)
  assert.match(html, /\+51999999999/)
  assert.match(html, /Recojo/)
  assert.match(html, /En tienda/)
  assert.doesNotMatch(html, /Dirección|Delivery/)
  assert.match(html, /Jalea Arrecife/)
  assert.match(html, /Personal/)
  assert.match(html, />2</)
  assert.match(html, /Productos del pedido/)
  assert.match(html, /Total del pedido/)
})

test('Reservas presenta estado vacío y puede mostrar fecha, hora y cantidad de personas', () => {
  const manager = { isAuthenticated: true, isLoading: false, role: 'manager', staffName: 'Ana', userId: 'u1', signIn: async () => 'signed-in', signUp: async () => ({ ok: true, needsConfirmation: true }), requestPasswordReset: async () => 'sent', signOut: async () => {} }
  const emptyHtml = renderToStaticMarkup(React.createElement(AuthContext.Provider, { value: manager }, React.createElement(AdminReservationManagementPage)))
  assert.match(emptyHtml, /Reservas entrantes/)
  assert.match(emptyHtml, /0 reservas mostradas/)
  assert.match(emptyHtml, /Aún no hay reservas recibidas/)
  assert.match(emptyHtml, /Eliminar todas las pasadas/)
  assert.match(emptyHtml, /Mes de reservas pasadas que se eliminarán/)

  const initialReservations = [{
    id: 'RES-201', date: '2026-11-20', time: '18:30', customerName: 'Ana Pérez', people: 6, status: 'confirmed',
  }]
  const populatedHtml = renderToStaticMarkup(React.createElement(AuthContext.Provider, { value: manager }, React.createElement(AdminReservationManagementPage, { initialReservations })))
  assert.match(populatedHtml, /RES-201/)
  assert.match(populatedHtml, /20 de noviembre de 2026/)
  assert.match(populatedHtml, /18:30/)
  assert.match(populatedHtml, /Ana Pérez/)
  assert.match(populatedHtml, />6</)
  assert.match(populatedHtml, /Confirmada/)
})

test('Reservas oculta la limpieza histórica a los trabajadores', () => {
  const worker = { isAuthenticated: true, isLoading: false, role: 'staff', staffName: 'Luis', userId: 'u2', signIn: async () => 'signed-in', signUp: async () => ({ ok: true, needsConfirmation: true }), requestPasswordReset: async () => 'sent', signOut: async () => {} }
  const html = renderToStaticMarkup(React.createElement(AuthContext.Provider, { value: worker }, React.createElement(AdminReservationManagementPage)))
  assert.doesNotMatch(html, /Eliminar todas las pasadas/)
  assert.doesNotMatch(html, /Mes de reservas pasadas/)
})
