import { useMemo, useState } from 'react'
import { supabase } from '../../config/supabaseClient'
import { deletePastReservations, fetchAdminReservations, updateRemoteReservationStatus } from '../../data/remote/adminRemote'
import { useAuth } from '../../context/AuthContext'
import { useRemoteCollection } from './useRemoteCollection'
import AdminSyncStatus from './components/AdminSyncStatus'
import AdminTable, { type AdminTableColumn } from './components/AdminTable'
import AdminButton from './components/AdminButton'
import AdminModal from './components/AdminModal'
import { formatReservationCode } from '../../data/publicCodes'
import {
  filterAdminReservations,
  formatAdminReservationMonth,
  formatAdminReservationDate,
  getAdminReservationCurrentMonth,
  sortAdminReservations,
  updateAdminReservationStatus,
  type AdminReservation,
  type AdminReservationFilters,
} from './adminReservations'
import './AdminReservationManagementPage.css'

const incomingReservations: AdminReservation[] = []
const client = supabase
const loadReservations = client ? () => fetchAdminReservations(client) : null

const reservationStatusLabels = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  cancelled: 'Cancelada',
} satisfies Record<AdminReservation['status'], string>

export default function AdminReservationManagementPage({ initialReservations = incomingReservations }: { initialReservations?: AdminReservation[] } = {}) {
  const collection = useRemoteCollection(loadReservations, initialReservations)
  const { items: reservationState, setItems: setReservationState, connected, fetchNow } = collection
  const { role } = useAuth()
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState('')
  const [filters, setFilters] = useState<AdminReservationFilters>({ weekday: 'all', status: 'all' })
  const [cleanupMonth, setCleanupMonth] = useState(getAdminReservationCurrentMonth)
  const [pendingCleanup, setPendingCleanup] = useState<{ month?: string } | null>(null)
  const [isCleaning, setIsCleaning] = useState(false)
  // Cancelar no se puede deshacer desde el panel: se pide confirmación, como al desactivar un plato.
  const [reservationPendingCancel, setReservationPendingCancel] = useState<AdminReservation | null>(null)
  const reservations = useMemo(
    () => sortAdminReservations(filterAdminReservations(reservationState, filters)),
    [reservationState, filters],
  )
  const canCleanReservations = role === 'manager'

  async function changeStatus(reservation: AdminReservation, status: 'confirmed' | 'cancelled') {
    if (!client) {
      setReservationState((current) => updateAdminReservationStatus(current, reservation.id, status))
      return
    }
    // Conectado: solo se muestra el nuevo estado cuando el servicio lo confirma.
    setPendingId(reservation.id)
    setActionMessage('')
    const result = await updateRemoteReservationStatus(client, reservation, status)
    if (result.ok) {
      setReservationState((current) => updateAdminReservationStatus(current, reservation.id, status))
      setActionMessage(`Reserva de ${reservation.customerName}: ${reservationStatusLabels[status].toLowerCase()}.`)
    } else {
      setActionMessage(`Reserva de ${reservation.customerName}: ${result.error.message}`)
    }
    setPendingId(null)
    if (!result.ok && result.error.kind === 'conflict') await fetchNow()
  }

  function confirmCancellation() {
    if (!reservationPendingCancel) return
    const reservation = reservationPendingCancel
    setReservationPendingCancel(null)
    void changeStatus(reservation, 'cancelled')
  }

  async function confirmCleanup() {
    if (!client || !pendingCleanup || !connected || !canCleanReservations) return
    const month = pendingCleanup.month
    setPendingCleanup(null)
    setIsCleaning(true)
    setActionMessage('')
    const result = await deletePastReservations(client, month)
    if (result.ok) {
      setPendingCleanup(null)
      setActionMessage(result.data === 1
        ? 'Se eliminó 1 reserva pasada.'
        : `Se eliminaron ${result.data} reservas pasadas.`)
      await fetchNow()
    } else {
      setActionMessage(`No se pudieron eliminar las reservas: ${result.error.message}`)
    }
    setIsCleaning(false)
  }

  // Sin memo: las acciones usan funciones que cambian en cada render.
  const columns: AdminTableColumn<AdminReservation>[] = [
    { key: 'id', header: 'Código', render: (reservation) => <strong title={reservation.id}>{formatReservationCode(reservation.id)}</strong> },
    { key: 'date', header: 'Fecha de visita', render: (reservation) => formatAdminReservationDate(reservation.date) },
    { key: 'time', header: 'Hora', render: (reservation) => reservation.time },
    { key: 'customer', header: 'Cliente', render: (reservation) => reservation.customerPhone
      ? <>{reservation.customerName}<br /><small>{reservation.customerPhone}</small></> : reservation.customerName },
    { key: 'people', header: 'Personas', render: (reservation) => reservation.people },
    { key: 'status', header: 'Estado', render: (reservation) => reservationStatusLabels[reservation.status] },
    { key: 'actions', header: 'Acciones', render: (reservation) => reservation.status === 'pending' ? (
      <div className="admin-reservation-actions">
        <AdminButton aria-label={`Confirmar reserva de ${reservation.customerName}`} disabled={pendingId === reservation.id} onClick={() => { void changeStatus(reservation, 'confirmed') }}>Confirmar</AdminButton>
        <AdminButton aria-label={`Cancelar reserva de ${reservation.customerName}`} disabled={pendingId === reservation.id} variant="secondary" onClick={() => setReservationPendingCancel(reservation)}>Cancelar</AdminButton>
      </div>
    ) : <span>Sin acciones disponibles</span> },
  ]

  return (
    <section className="admin-reservations-page" aria-labelledby="admin-reservations-title">
      <header className="admin-reservations-heading">
        <div>
          <p className="admin-eyebrow">ATENCIÓN · RESERVAS</p>
          <h2 id="admin-reservations-title">Reservas entrantes</h2>
          <p>Revisa la fecha, hora y cantidad de personas de cada reserva recibida.</p>
        </div>
        <p className="admin-reservations-count" role="status">{reservations.length} {reservations.length === 1 ? 'reserva mostrada' : 'reservas mostradas'}</p>
      </header>

      {connected ? (
        <AdminSyncStatus status={collection.status} error={collection.error} loadedAt={collection.loadedAt} onRetry={collection.refresh} message={actionMessage} />
      ) : (
        <p className="admin-reservations-notice">Sin servicio conectado: las solicitudes de reserva se guardan como borradores en el navegador del cliente y no llegan a este panel.</p>
      )}

      <div className="admin-reservation-filters" aria-label="Filtros de reservas">
        <label>
          Día de la semana
          <select
            aria-label="Filtrar reservas por día de la semana"
            onChange={(event) => setFilters((current) => ({ ...current, weekday: event.target.value as AdminReservationFilters['weekday'] }))}
            value={filters.weekday}
          >
            <option value="all">Todos los días</option>
            <option value="1">Lunes</option>
            <option value="2">Martes</option>
            <option value="3">Miércoles</option>
            <option value="4">Jueves</option>
            <option value="5">Viernes</option>
            <option value="6">Sábado</option>
            <option value="0">Domingo</option>
          </select>
        </label>
        <label>
          Estado
          <select
            aria-label="Filtrar reservas por estado"
            onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value as AdminReservationFilters['status'] }))}
            value={filters.status}
          >
            <option value="all">Todos los estados</option>
            <option value="pending">Pendiente</option>
            <option value="confirmed">Confirmada</option>
            <option value="cancelled">Cancelada</option>
          </select>
        </label>
      </div>

      {canCleanReservations && (
        <section className="admin-reservation-cleanup" aria-labelledby="admin-reservation-cleanup-title">
          <div>
            <h3 id="admin-reservation-cleanup-title">Eliminar reservas pasadas</h3>
            <p>Solo se eliminan reservas con fecha anterior a hoy en Perú. Las de hoy y las futuras se conservan.</p>
          </div>
          <div className="admin-reservation-cleanup-actions">
            <label>
              Mes
              <input
                aria-label="Mes de reservas pasadas que se eliminarán"
                max={getAdminReservationCurrentMonth()}
                onChange={(event) => setCleanupMonth(event.target.value)}
                type="month"
                value={cleanupMonth}
              />
            </label>
            <AdminButton disabled={!connected || isCleaning || !cleanupMonth} onClick={() => setPendingCleanup({ month: cleanupMonth })} variant="danger">
              Eliminar las pasadas del mes
            </AdminButton>
            <AdminButton disabled={!connected || isCleaning} onClick={() => setPendingCleanup({})} variant="danger">
              Eliminar todas las pasadas
            </AdminButton>
          </div>
        </section>
      )}

      <AdminTable
        caption="Reservas recibidas"
        columns={columns}
        emptyMessage={reservationState.length === 0
          ? 'Aún no hay reservas recibidas. Cuando se conecte su recepción, aparecerán aquí.'
          : 'No hay reservas que coincidan con los filtros seleccionados.'}
        getRowKey={(reservation) => reservation.id}
        rows={reservations}
      />

      <AdminModal
        footer={(
          <>
            <AdminButton onClick={() => setReservationPendingCancel(null)} variant="secondary">Volver</AdminButton>
            <AdminButton onClick={confirmCancellation} variant="danger">Cancelar reserva</AdminButton>
          </>
        )}
        onClose={() => setReservationPendingCancel(null)}
        open={reservationPendingCancel !== null}
        title="Confirmar cancelación"
      >
        <p className="admin-reservation-confirmation">
          ¿Quieres cancelar la reserva de <strong>{reservationPendingCancel?.customerName}</strong>
          {reservationPendingCancel && <> para el {formatAdminReservationDate(reservationPendingCancel.date)} a las {reservationPendingCancel.time}</>}?
          No se puede deshacer desde el panel. Avisa a la persona por teléfono si es necesario.
        </p>
      </AdminModal>

      <AdminModal
        footer={(
          <>
            <AdminButton disabled={isCleaning} onClick={() => setPendingCleanup(null)} variant="secondary">Volver</AdminButton>
            <AdminButton disabled={isCleaning} onClick={() => { void confirmCleanup() }} variant="danger">
              {isCleaning ? 'Eliminando…' : 'Confirmar eliminación'}
            </AdminButton>
          </>
        )}
        onClose={() => { if (!isCleaning) setPendingCleanup(null) }}
        open={pendingCleanup !== null}
        title="Confirmar eliminación de reservas"
      >
        <p className="admin-reservation-confirmation">
          {pendingCleanup?.month
            ? <>Se eliminarán permanentemente las reservas anteriores a hoy de <strong>{formatAdminReservationMonth(pendingCleanup.month)}</strong>.</>
            : 'Se eliminarán permanentemente todas las reservas anteriores a hoy.'}
          {' '}Las reservas de hoy y las futuras no se eliminarán. Esta acción no se puede deshacer.
        </p>
      </AdminModal>
    </section>
  )
}
