import { useMemo, useState } from 'react'
import { supabase } from '../../config/supabaseClient'
import { fetchAdminOrders, updateRemoteOrderStatus } from '../../data/remote/adminRemote'
import { useRemoteCollection } from './useRemoteCollection'
import AdminSyncStatus from './components/AdminSyncStatus'
import AdminButton from './components/AdminButton'
import AdminTable, { type AdminTableColumn } from './components/AdminTable'
import AdminOrderDetail from './AdminOrderDetail'
import { adminOrderStatuses, adminOrderStatusLabels, filterAdminOrders, formatAdminOrderId, groupAdminOrdersByStatus, sortAdminOrders, transitionAdminOrderStatus, type AdminOrder, type AdminOrderFilters, type AdminOrderStatus } from './adminOrders'
import './AdminOrderManagementPage.css'

const receivedOrders: AdminOrder[] = []
const client = supabase
const loadOrders = client ? () => fetchAdminOrders(client) : null
const currencyFormat = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })
const dateFormat = new Intl.DateTimeFormat('es-PE', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Lima',
})

export default function AdminOrderManagementPage({ initialOrders = receivedOrders }: { initialOrders?: AdminOrder[] } = {}) {
  const [view, setView] = useState<'table' | 'board'>('board')
  const collection = useRemoteCollection(loadOrders, initialOrders)
  const { items, setItems: setOrders, connected } = collection
  const orders = useMemo(() => sortAdminOrders(items), [items])
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null)
  const [filters, setFilters] = useState<AdminOrderFilters>({ fromDate: '', toDate: '', status: 'all' })
  const ordersByStatus = useMemo(() => groupAdminOrdersByStatus(orders), [orders])
  const filteredOrders = useMemo(() => filterAdminOrders(orders, filters), [orders, filters])
  const columns = useMemo<AdminTableColumn<AdminOrder>[]>(() => [
    { key: 'id', header: 'Código', render: (order) => <strong>{formatAdminOrderId(order.id)}</strong> },
    { key: 'receivedAt', header: 'Recibido', render: (order) => dateFormat.format(new Date(order.receivedAt)) },
    { key: 'customer', header: 'Cliente', render: (order) => order.customerName },
    { key: 'delivery', header: 'Entrega', render: (order) => order.deliveryMethod === 'delivery' ? 'Delivery' : 'Recojo en tienda' },
    { key: 'total', header: 'Total', render: (order) => currencyFormat.format(order.totalInCents / 100) },
    { key: 'detail', header: 'Detalle', render: (order) => <AdminButton aria-label={`Ver detalle ${formatAdminOrderId(order.id)}`} onClick={() => setSelectedOrder(order)} variant="secondary">Ver detalle</AdminButton> },
  ], [])

  async function advanceOrder(order: AdminOrder) {
    const currentIndex = adminOrderStatuses.indexOf(order.status)
    const nextStatus = adminOrderStatuses[currentIndex + 1] as AdminOrderStatus | undefined
    if (!nextStatus) return
    if (!client) {
      setOrders((current) => transitionAdminOrderStatus(current, order.id, nextStatus))
      return
    }
    // Conectado: el estado cambia en pantalla solo cuando el servicio lo confirma.
    setPendingOrderId(order.id)
    setActionMessage('')
    const result = await updateRemoteOrderStatus(client, order, nextStatus)
    if (result.ok) {
      setOrders((current) => transitionAdminOrderStatus(current, order.id, nextStatus))
      setActionMessage(`${formatAdminOrderId(order.id)}: ${adminOrderStatusLabels[nextStatus]}.`)
    } else {
      setActionMessage(`${formatAdminOrderId(order.id)}: ${result.error.message}`)
    }
    setPendingOrderId(null)
    if (!result.ok && result.error.kind === 'conflict') await collection.fetchNow()
  }

  return (
    <section className="admin-orders-page" aria-labelledby="admin-orders-title">
      <header className="admin-orders-heading">
        <div>
          <p className="admin-eyebrow">VENTAS · PEDIDOS</p>
          <h2 id="admin-orders-title">Órdenes entrantes</h2>
          <p>Consulta el código, la fecha de recepción, el cliente, la forma de entrega y el importe de cada orden.</p>
        </div>
        <p className="admin-orders-count" role="status">{orders.length} {orders.length === 1 ? 'orden recibida' : 'órdenes recibidas'}</p>
      </header>

      {connected ? (
        <AdminSyncStatus status={collection.status} error={collection.error} loadedAt={collection.loadedAt} onRetry={collection.refresh} message={actionMessage} />
      ) : (
        <p className="admin-orders-notice">Sin servicio conectado: los resúmenes creados en la página pública todavía son borradores y no aparecen como órdenes recibidas. Los cambios de estado son temporales en esta demostración.</p>
      )}

      <div className="admin-orders-view-switch" role="group" aria-label="Vista de pedidos">
        <AdminButton aria-pressed={view === 'table'} onClick={() => setView('table')} variant={view === 'table' ? 'primary' : 'secondary'}>Tabla</AdminButton>
        <AdminButton aria-pressed={view === 'board'} onClick={() => setView('board')} variant={view === 'board' ? 'primary' : 'secondary'}>Tablero</AdminButton>
      </div>

      <div hidden={view !== 'table'}>
        <div className="admin-order-filter-row" aria-label="Filtros del historial de pedidos">
          <div>
            <label htmlFor="admin-order-from-date">Desde</label>
            <input id="admin-order-from-date" type="date" value={filters.fromDate} max={filters.toDate || undefined} onChange={(event) => setFilters((current) => ({ ...current, fromDate: event.target.value }))} />
          </div>
          <div>
            <label htmlFor="admin-order-to-date">Hasta</label>
            <input id="admin-order-to-date" type="date" value={filters.toDate} min={filters.fromDate || undefined} onChange={(event) => setFilters((current) => ({ ...current, toDate: event.target.value }))} />
          </div>
          <div>
            <label htmlFor="admin-order-status-filter">Estado</label>
            <select id="admin-order-status-filter" value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value as AdminOrderFilters['status'] }))}>
              <option value="all">Todos los estados</option>
              {adminOrderStatuses.map((status) => <option key={status} value={status}>{adminOrderStatusLabels[status]}</option>)}
            </select>
          </div>
          <p role="status">{filteredOrders.length} {filteredOrders.length === 1 ? 'pedido' : 'pedidos'}</p>
        </div>
        <AdminTable
          caption="Pedidos recibidos"
          columns={columns}
          emptyMessage={orders.length === 0
            ? 'Aún no hay órdenes recibidas. Cuando se conecte la recepción de pedidos, aparecerán aquí.'
            : 'No hay pedidos que coincidan con estos filtros.'}
          getRowKey={(order) => order.id}
          rows={filteredOrders}
        />
      </div>
      <div className="admin-orders-board" hidden={view !== 'board'} aria-label="Pedidos por estado">
        {adminOrderStatuses.map((status) => {
          const laneOrders = ordersByStatus[status]
          return (
            <section className="admin-orders-lane" key={status} aria-labelledby={`admin-orders-${status}`}>
              <header className="admin-orders-lane-heading">
                <h3 id={`admin-orders-${status}`}>{adminOrderStatusLabels[status]}</h3>
                <span aria-label={`${laneOrders.length} pedidos`}>{laneOrders.length}</span>
              </header>
              {laneOrders.length === 0 ? (
                <p className="admin-orders-lane-empty">No hay pedidos en este estado.</p>
              ) : (
                <ul className="admin-orders-lane-list">
                  {laneOrders.map((order) => (
                    <li className="admin-orders-card" key={order.id}>
                      <strong>{formatAdminOrderId(order.id)}</strong>
                      <span>{order.customerName}</span>
                      <small>{dateFormat.format(new Date(order.receivedAt))} · {currencyFormat.format(order.totalInCents / 100)}</small>
                      {order.status !== 'delivered' && (
                        <AdminButton
                          aria-label={`${order.status === 'pending' ? 'Iniciar preparación' : 'Marcar entregado'} ${formatAdminOrderId(order.id)}`}
                          disabled={pendingOrderId === order.id}
                          onClick={() => { void advanceOrder(order) }}
                          variant="secondary"
                        >
                          {order.status === 'pending' ? 'Iniciar preparación' : 'Marcar entregado'}
                        </AdminButton>
                      )}
                      <AdminButton aria-label={`Ver detalle ${formatAdminOrderId(order.id)}`} onClick={() => setSelectedOrder(order)} variant="secondary">Ver detalle</AdminButton>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>
      <AdminOrderDetail order={selectedOrder} onClose={() => setSelectedOrder(null)} />
    </section>
  )
}
