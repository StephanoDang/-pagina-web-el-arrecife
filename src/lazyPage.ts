import { lazy } from 'react'
import type { ComponentType } from 'react'

/**
 * Página que se descarga al visitarla. `preload` adelanta la descarga sin mostrarla.
 * Si ya llegó cuando React la pinta por primera vez, se entrega al instante (React
 * acepta una promesa ya resuelta de forma síncrona) y no se muestra «Cargando…»: así se
 * evita también la espera mínima de ~300 ms que React 19 añade tras mostrar un aviso.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- mismo tipo que acepta React.lazy
export function lazyPage<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  let loaded: { default: T } | null = null
  const loadAndKeep = () => load().then((module) => (loaded = module))
  const Page = lazy(() => loaded
    ? { then: (resolve: (module: { default: T }) => void) => resolve(loaded!) } as Promise<{ default: T }>
    : loadAndKeep())
  return Object.assign(Page, {
    /** Resuelve siempre: si la descarga falla, la página mostrará el aviso al visitarla. */
    preload: (): Promise<void> => loadAndKeep().then(() => {}, () => {}),
  })
}

/**
 * Descarga páginas cuando el navegador queda libre tras la primera carga, para que
 * navegar a ellas sea inmediato. No lo hace si la persona activó el ahorro de datos.
 */
export function preloadWhenIdle(pages: readonly { preload: () => unknown }[]): () => void {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (connection?.saveData) return () => {}
  const run = () => pages.forEach((page) => page.preload())
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(run, { timeout: 4000 })
    return () => window.cancelIdleCallback(id)
  }
  const id = setTimeout(run, 2000)
  return () => clearTimeout(id)
}
