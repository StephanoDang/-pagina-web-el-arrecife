import { useCallback, useEffect, useRef, useState } from 'react'
import type { RemoteResult } from '../../data/remote/remoteError'

export const ADMIN_REFRESH_MS = 30_000

export type RemoteCollectionStatus = 'local' | 'loading' | 'ready' | 'error'

/**
 * Lista administrativa conectada: carga inicial, recarga periódica y al volver a la
 * pestaña (para ver cambios de otras sesiones) y estado de error con reintento.
 * Sin `load` (sin credenciales) conserva los datos locales de demostración.
 */
export function useRemoteCollection<T>(load: (() => Promise<RemoteResult<T[]>>) | null, initial: T[]) {
  const [items, setItems] = useState(initial)
  const [status, setStatus] = useState<RemoteCollectionStatus>(load ? 'loading' : 'local')
  const [error, setError] = useState('')
  const [loadedAt, setLoadedAt] = useState<Date | null>(null)
  const active = useRef(true)

  const fetchNow = useCallback(async () => {
    if (!load) return
    const result = await load()
    if (!active.current) return
    if (result.ok) {
      setItems(result.data)
      setStatus('ready')
      setError('')
      setLoadedAt(new Date())
    } else {
      // Se conservan los últimos datos cargados; nunca se vacía la lista por un fallo.
      setStatus('error')
      setError(result.error.message)
    }
  }, [load])

  const refresh = useCallback(() => {
    if (!load) return Promise.resolve()
    setStatus('loading')
    return fetchNow()
  }, [load, fetchNow])

  useEffect(() => {
    active.current = true
    if (!load) return
    // Carga inicial: el estado se actualiza al llegar la respuesta, no durante el efecto.
    queueMicrotask(() => { void fetchNow() })
    const onFocus = () => { void fetchNow() }
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') void fetchNow()
    }, ADMIN_REFRESH_MS)
    window.addEventListener('focus', onFocus)
    return () => {
      active.current = false
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [load, fetchNow])

  return { items, setItems, status, error, loadedAt, refresh, fetchNow, connected: Boolean(load) }
}
