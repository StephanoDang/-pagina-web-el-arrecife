import { useSyncExternalStore } from 'react'
import { menuCategories, menuDishes } from './menu.ts'
import { validateMenu } from './validateMenu.ts'
import type { Dish } from '../types/menu.ts'
import type { RemoteResult } from './remote/remoteError.ts'

export const MENU_STORAGE_KEY = 'el-arrecife.menu.v1'
/** Intervalo de actualización mientras hay una vista abierta (modo conectado). */
export const MENU_REFRESH_MS = 60_000

/**
 * local: sin servicio configurado; la carta vive en LocalStorage de este navegador.
 * remote: la carta se lee de Supabase. Mientras carga o si falla se muestra la carta
 * de referencia incluida en la web, avisando de que puede no estar actualizada.
 */
export type MenuSyncState =
  | { mode: 'local' }
  | { mode: 'remote'; status: 'loading' | 'ready' | 'error'; message: string; loadedAt: string | null }

type MenuLoader = () => Promise<RemoteResult<Dish[]>>

const listeners = new Set<() => void>()
let loader: MenuLoader | null = null
let syncState: MenuSyncState = { mode: 'local' }
let snapshot = loadMenu()
let inFlight: Promise<RemoteResult<Dish[]>> | null = null
let refreshTimer: ReturnType<typeof setInterval> | null = null

function loadMenu(): Dish[] {
  if (typeof window === 'undefined') return menuDishes
  try {
    const stored = window.localStorage.getItem(MENU_STORAGE_KEY)
    if (!stored) return menuDishes
    const parsed: unknown = JSON.parse(stored)
    if (!Array.isArray(parsed)) return menuDishes
    validateMenu(menuCategories, parsed as Dish[])
    return parsed as Dish[]
  } catch {
    return menuDishes
  }
}

function notify() {
  listeners.forEach((listener) => listener())
}

function handleFocus() {
  void refreshMenu()
}

function startRemoteTimers() {
  if (!loader || refreshTimer !== null || typeof window === 'undefined') return
  window.addEventListener('focus', handleFocus)
  refreshTimer = setInterval(() => {
    if (typeof document === 'undefined' || document.visibilityState !== 'hidden') void refreshMenu()
  }, MENU_REFRESH_MS)
}

function stopRemoteTimers() {
  if (refreshTimer === null) return
  clearInterval(refreshTimer)
  refreshTimer = null
  if (typeof window !== 'undefined') window.removeEventListener('focus', handleFocus)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (loader) startRemoteTimers()
  else if (typeof window !== 'undefined') window.addEventListener('storage', handleStorage)
  return () => {
    listeners.delete(listener)
    if (listeners.size > 0) return
    stopRemoteTimers()
    if (typeof window !== 'undefined') window.removeEventListener('storage', handleStorage)
  }
}

function handleStorage(event: StorageEvent) {
  if (loader || (event.key !== MENU_STORAGE_KEY && event.key !== null)) return
  snapshot = loadMenu()
  notify()
}

/**
 * Activa el modo conectado. Se llama una vez al iniciar la app cuando hay
 * credenciales; deja de usar la copia local para no mezclar cambios de demostración.
 */
export function configureMenuSource(nextLoader: MenuLoader | null) {
  stopRemoteTimers()
  loader = nextLoader
  inFlight = null
  if (loader) {
    snapshot = menuDishes
    syncState = { mode: 'remote', status: 'loading', message: 'Actualizando la carta…', loadedAt: null }
    if (listeners.size > 0) startRemoteTimers()
    void refreshMenu()
  } else {
    snapshot = loadMenu()
    syncState = { mode: 'local' }
  }
  notify()
}

/** Vuelve a leer la carta del servicio. Las llamadas simultáneas comparten la misma petición. */
export function refreshMenu(): Promise<RemoteResult<Dish[]>> | null {
  if (!loader) return null
  if (inFlight) return inFlight
  const currentLoader = loader
  if (syncState.mode === 'remote' && syncState.status === 'error') {
    syncState = { ...syncState, status: 'loading', message: 'Actualizando la carta…' }
    notify()
  }
  inFlight = currentLoader().then((result) => {
    if (loader !== currentLoader) return result
    if (result.ok) {
      snapshot = result.data
      syncState = { mode: 'remote', status: 'ready', message: '', loadedAt: new Date().toISOString() }
    } else {
      // Se conserva la última carta válida; el pedido se revalida en el servidor.
      syncState = {
        mode: 'remote', status: 'error',
        message: 'No se pudo actualizar la carta. Se muestran los últimos precios cargados; el restaurante confirma los importes al recibir el pedido.',
        loadedAt: syncState.mode === 'remote' ? syncState.loadedAt : null,
      }
    }
    notify()
    return result
  }).finally(() => {
    if (loader === currentLoader) inFlight = null
  })
  return inFlight
}

export function getMenuSnapshot(): Dish[] {
  return snapshot
}

export function getMenuSyncState(): MenuSyncState {
  return syncState
}

/** Solo para el modo local de demostración. En modo conectado los cambios van al servicio. */
export function setMenuDishes(update: Dish[] | ((current: Dish[]) => Dish[])) {
  if (loader) throw new Error('La carta está conectada: guarda los cambios en el servicio.')
  const next = typeof update === 'function' ? update(snapshot) : update
  validateMenu(menuCategories, next)
  snapshot = next
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(MENU_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Sin almacenamiento disponible, los cambios se mantienen solo en esta sesión.
  }
  notify()
}

export function useMenuDishes(): Dish[] {
  return useSyncExternalStore(subscribe, getMenuSnapshot, () => menuDishes)
}

const localState: MenuSyncState = { mode: 'local' }
export function useMenuSyncState(): MenuSyncState {
  return useSyncExternalStore(subscribe, getMenuSyncState, () => localState)
}
