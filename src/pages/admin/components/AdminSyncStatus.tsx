import AdminButton from './AdminButton'
import type { RemoteCollectionStatus } from '../useRemoteCollection'
import './AdminComponents.css'

const timeFormat = new Intl.DateTimeFormat('es-PE', { timeStyle: 'short', timeZone: 'America/Lima' })
// «2:15 p. m.» ya termina en punto: no añadir otro al cerrar la frase.
const endSentence = (text: string) => text.endsWith('.') ? text : `${text}.`

/** Estado de sincronización con el servicio: cargando, error con reintento o última actualización. */
export default function AdminSyncStatus({ status, error, loadedAt, onRetry, message = '' }: {
  status: RemoteCollectionStatus
  error: string
  loadedAt: Date | null
  onRetry: () => void
  message?: string
}) {
  return (
    <div className={`admin-sync${status === 'error' ? ' is-error' : ''}`}>
      <p role="status" aria-live="polite">
        {status === 'loading' && 'Cargando datos del servicio…'}
        {status === 'ready' && loadedAt && `Datos compartidos actualizados a las ${endSentence(timeFormat.format(loadedAt))} Se actualizan solos cada 30 segundos.`}
        {status === 'error' && `${error}${loadedAt ? ` Se muestran los datos cargados a las ${endSentence(timeFormat.format(loadedAt))}` : ''}`}
      </p>
      {message && <p className="admin-sync-message" role="alert">{message}</p>}
      <AdminButton variant="secondary" onClick={onRetry} disabled={status === 'loading'}>
        {status === 'error' ? 'Reintentar' : 'Actualizar'}
      </AdminButton>
    </div>
  )
}
