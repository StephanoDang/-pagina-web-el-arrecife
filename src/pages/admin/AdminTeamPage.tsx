import { useMemo, useRef, useState } from 'react'
import { supabase } from '../../config/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import { deleteRemoteStaff, fetchStaffMembers, setRemoteStaffAccess } from '../../data/remote/staffRemote'
import { groupStaff, staffRoleLabels, staffStatusLabels, type StaffMember, type StaffRole } from '../../data/staff'
import { useRemoteCollection } from './useRemoteCollection'
import AdminButton from './components/AdminButton'
import AdminModal from './components/AdminModal'
import AdminSyncStatus from './components/AdminSyncStatus'
import AdminTable, { type AdminTableColumn } from './components/AdminTable'
import './AdminDishManagementPage.css'
import './AdminTeamPage.css'

const client = supabase
const loadStaff = client ? () => fetchStaffMembers(client) : null
const noStaff: StaffMember[] = []
const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Lima' })
const formatDate = (iso: string | null) => (iso ? dateFormat.format(new Date(iso)) : '—')

type PendingAction = { member: StaffMember; status: 'rejected' | 'disabled' | 'deleted' }

export default function AdminTeamPage() {
  const { role, userId } = useAuth()
  const collection = useRemoteCollection(role === 'manager' ? loadStaff : null, noStaff)
  const { items, setItems, fetchNow } = collection
  const groups = useMemo(() => groupStaff(items), [items])
  // Tipo de cuenta elegido para cada solicitud; por defecto, el que pidió la persona.
  const [chosenRoles, setChosenRoles] = useState<Record<string, StaffRole>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [confirming, setConfirming] = useState<PendingAction | null>(null)
  // El botón pulsado desaparece al cambiar la lista: el foco pasa al mensaje del resultado.
  const feedbackRef = useRef<HTMLDivElement>(null)

  if (role !== 'manager') {
    return (
      <section className="admin-overview" aria-labelledby="admin-team-title">
        <p className="admin-eyebrow">EQUIPO</p>
        <h2 id="admin-team-title">Solo para el gerente</h2>
        <p className="admin-section-description">Las cuentas del equipo las aprueba, administra y elimina el gerente.</p>
      </section>
    )
  }

  const roleFor = (member: StaffMember) => chosenRoles[member.userId] ?? member.role ?? member.requestedRole

  async function changeAccess(member: StaffMember, status: 'approved' | 'rejected' | 'disabled', nextRole: StaffRole | null = null) {
    if (!client || busyId) return
    setBusyId(member.userId)
    setMessage('')
    setErrorMessage('')
    const result = await setRemoteStaffAccess(client, member.userId, status, nextRole)
    setBusyId(null)
    queueMicrotask(() => feedbackRef.current?.focus())
    if (!result.ok) {
      setErrorMessage(result.error.message)
      await fetchNow()
      return
    }
    setItems((current) => current.map((item) => item.userId === member.userId
      ? { ...item, status, role: status === 'approved' ? nextRole : item.role, reviewedAt: new Date().toISOString() }
      : item))
    const roleText = nextRole ? staffRoleLabels[nextRole].toLowerCase() : ''
    setMessage(status === 'approved'
      ? `${member.fullName} ya puede entrar al panel como ${roleText}.`
      : status === 'rejected' ? `Se rechazó la solicitud de ${member.fullName}.` : `${member.fullName} ya no puede entrar al panel.`)
  }

  async function deleteMember(member: StaffMember) {
    if (!client || busyId) return
    setBusyId(member.userId)
    setMessage('')
    setErrorMessage('')
    const result = await deleteRemoteStaff(client, member.userId)
    setBusyId(null)
    queueMicrotask(() => feedbackRef.current?.focus())
    if (!result.ok) {
      setErrorMessage(result.error.message)
      await fetchNow()
      return
    }
    setItems((current) => current.filter((item) => item.userId !== member.userId))
    setMessage(`Se eliminó la cuenta de ${member.fullName}.`)
  }

  const roleSelect = (member: StaffMember, label: string, onChange: (next: StaffRole) => void, disabled = false) => (
    <select
      className="admin-team-select"
      aria-label={`${label} de ${member.fullName}`}
      value={roleFor(member)}
      disabled={disabled || busyId !== null}
      onChange={(event) => onChange(event.target.value as StaffRole)}
    >
      <option value="staff">{staffRoleLabels.staff}</option>
      <option value="manager">{staffRoleLabels.manager}</option>
    </select>
  )

  const activeColumns: AdminTableColumn<StaffMember>[] = [
    { key: 'name', header: 'Nombre', render: (m) => <><strong>{m.fullName}</strong>{m.userId === userId && <span className="admin-team-you"> (tú)</span>}</> },
    { key: 'contact', header: 'Contacto', render: (m) => <span className="admin-team-contact">{m.email}<br />{m.phone || '—'}</span> },
    {
      key: 'role',
      header: 'Tipo de cuenta',
      render: (m) => m.userId === userId
        ? staffRoleLabels[m.role ?? 'manager']
        : roleSelect(m, 'Tipo de cuenta', (next) => { void changeAccess(m, 'approved', next) }),
    },
    {
      key: 'actions',
      header: 'Acciones',
      render: (m) => m.userId === userId
        ? <span className="admin-team-muted">Otro gerente puede cambiar tu cuenta</span>
        : <AdminButton variant="danger" disabled={busyId !== null} onClick={() => setConfirming({ member: m, status: 'disabled' })} aria-label={`Desactivar la cuenta de ${m.fullName}`}>Desactivar</AdminButton>,
    },
  ]

  const inactiveColumns: AdminTableColumn<StaffMember>[] = [
    { key: 'name', header: 'Nombre', render: (m) => <strong>{m.fullName}</strong> },
    { key: 'contact', header: 'Contacto', render: (m) => <span className="admin-team-contact">{m.email}<br />{m.phone || '—'}</span> },
    { key: 'status', header: 'Estado', render: (m) => <span className={`admin-team-status is-${m.status}`}>{staffStatusLabels[m.status]}</span> },
    {
      key: 'actions',
      header: 'Acciones',
      render: (m) => (
        <div className="admin-team-actions">
          {roleSelect(m, 'Tipo de cuenta', (next) => setChosenRoles((c) => ({ ...c, [m.userId]: next })))}
          <AdminButton variant="secondary" disabled={busyId !== null} onClick={() => { void changeAccess(m, 'approved', roleFor(m)) }}>Dar acceso</AdminButton>
          <AdminButton variant="danger" disabled={busyId !== null} onClick={() => setConfirming({ member: m, status: 'deleted' })} aria-label={`Eliminar la cuenta de ${m.fullName}`}>Eliminar</AdminButton>
        </div>
      ),
    },
  ]

  return (
    <section className="admin-team-page" aria-labelledby="admin-team-title">
      <header className="admin-dishes-heading">
        <div>
          <p className="admin-eyebrow">GERENCIA · EQUIPO</p>
          <h2 id="admin-team-title">Cuentas del equipo</h2>
          <p>Quien crea una cuenta no puede entrar hasta que la apruebes aquí. Al aprobarla eliges si será <strong>gerente</strong> (edita la carta y los precios y aprueba cuentas) o <strong>trabajador</strong> (pedidos, reservas, eventos y promociones; en la carta solo marca platos agotados).</p>
        </div>
      </header>

      {collection.connected ? (
        <AdminSyncStatus status={collection.status} error={collection.error} loadedAt={collection.loadedAt} onRetry={() => { void collection.refresh() }} />
      ) : (
        <p className="admin-dishes-notice">Las cuentas del equipo solo se gestionan con el servicio conectado.</p>
      )}
      <div ref={feedbackRef} tabIndex={-1} className="admin-team-feedback">
        {message && <p className="admin-dishes-announcement" role="status">{message}</p>}
        {errorMessage && <p className="admin-team-error" role="alert">{errorMessage}</p>}
      </div>

      <section className="admin-team-block" aria-labelledby="admin-team-pending">
        <h3 id="admin-team-pending">Solicitudes pendientes <span className="admin-team-count">{groups.pending.length}</span></h3>
        {groups.pending.length === 0 ? (
          <p className="admin-team-empty">No hay solicitudes por revisar. Cuando alguien cree una cuenta en «Crear cuenta», aparecerá aquí.</p>
        ) : (
          <ul className="admin-team-requests">
            {groups.pending.map((member) => (
              <li key={member.userId} className="admin-team-request">
                <div className="admin-team-request-info">
                  <strong>{member.fullName}</strong>
                  <span>{member.email}</span>
                  <span>{member.phone || 'Sin teléfono'}</span>
                  <span className="admin-team-muted">Pidió: {staffRoleLabels[member.requestedRole]} · {formatDate(member.createdAt)}</span>
                </div>
                <div className="admin-team-request-actions">
                  <label className="admin-team-label" htmlFor={`approve-role-${member.userId}`}>Aprobar como</label>
                  <select
                    id={`approve-role-${member.userId}`}
                    className="admin-team-select"
                    value={roleFor(member)}
                    disabled={busyId !== null}
                    onChange={(event) => setChosenRoles((c) => ({ ...c, [member.userId]: event.target.value as StaffRole }))}
                  >
                    <option value="staff">{staffRoleLabels.staff}</option>
                    <option value="manager">{staffRoleLabels.manager}</option>
                  </select>
                  <AdminButton disabled={busyId !== null} onClick={() => { void changeAccess(member, 'approved', roleFor(member)) }} aria-label={`Aprobar a ${member.fullName}`}>
                    {busyId === member.userId ? 'Guardando…' : 'Aprobar'}
                  </AdminButton>
                  <AdminButton variant="danger" disabled={busyId !== null} onClick={() => setConfirming({ member, status: 'rejected' })} aria-label={`Rechazar a ${member.fullName}`}>Rechazar</AdminButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="admin-team-block" aria-labelledby="admin-team-active">
        <h3 id="admin-team-active">Equipo con acceso <span className="admin-team-count">{groups.active.length}</span></h3>
        <AdminTable caption="Cuentas aprobadas: gerentes y trabajadores" columns={activeColumns} rows={groups.active} getRowKey={(m) => m.userId} emptyMessage="Aún no hay cuentas aprobadas." />
      </section>

      {groups.inactive.length > 0 && (
        <section className="admin-team-block" aria-labelledby="admin-team-inactive">
          <h3 id="admin-team-inactive">Sin acceso <span className="admin-team-count">{groups.inactive.length}</span></h3>
          <AdminTable caption="Cuentas rechazadas o desactivadas" columns={inactiveColumns} rows={groups.inactive} getRowKey={(m) => m.userId} />
        </section>
      )}

      <AdminModal
        open={confirming !== null}
        title={confirming?.status === 'rejected' ? 'Rechazar solicitud' : confirming?.status === 'deleted' ? 'Eliminar cuenta' : 'Desactivar cuenta'}
        onClose={() => setConfirming(null)}
        footer={(
          <>
            <AdminButton variant="secondary" onClick={() => setConfirming(null)}>Cancelar</AdminButton>
            <AdminButton variant="danger" onClick={() => {
              const action = confirming
              setConfirming(null)
              if (action?.status === 'deleted') void deleteMember(action.member)
              else if (action) void changeAccess(action.member, action.status)
            }}>{confirming?.status === 'rejected' ? 'Rechazar' : confirming?.status === 'deleted' ? 'Eliminar definitivamente' : 'Desactivar'}</AdminButton>
          </>
        )}
      >
        <p className="admin-dish-confirmation">
          {confirming?.status === 'rejected'
            ? <><strong>{confirming.member.fullName}</strong> no podrá entrar al panel. Podrás darle acceso más adelante desde «Sin acceso».</>
            : confirming?.status === 'deleted'
              ? <>Se borrará la cuenta de <strong>{confirming.member.fullName}</strong> ({confirming.member.email}). <strong>No se puede deshacer.</strong> Los pedidos, reservas, eventos y promociones no cambian. Si vuelve a registrarse con el mismo correo, quedará pendiente de tu aprobación.</>
              : <><strong>{confirming?.member.fullName}</strong> dejará de poder ver o cambiar datos de inmediato, y su panel se cerrará al volver a la pestaña o recargar. Podrás reactivarla después.</>}
        </p>
      </AdminModal>
    </section>
  )
}
