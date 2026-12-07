import { Component, Suspense } from 'react'
import type { ReactNode } from 'react'

interface BoundaryProps { children: ReactNode; resetKey: string }
interface BoundaryState { failed: boolean; resetKey: string }

class PageErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state = { failed: false, resetKey: this.props.resetKey }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  // Al cambiar de página se vuelve a intentar, sin desmontar el resto del sitio.
  static getDerivedStateFromProps(props: BoundaryProps, state: BoundaryState) {
    return props.resetKey === state.resetKey ? null : { failed: false, resetKey: props.resetKey }
  }

  render() {
    if (!this.state.failed) return this.props.children
    // Suele ser una conexión caída o una versión nueva publicada mientras la página estaba abierta.
    return (
      <section className="page-loading" role="alert">
        <p>No se pudo cargar esta sección. Revisa tu conexión e inténtalo de nuevo.</p>
        <button type="button" className="site-primary-link" onClick={() => window.location.reload()}>
          Volver a cargar
        </button>
      </section>
    )
  }
}

/** Muestra un aviso mientras llega la página y un mensaje recuperable si no se pudo descargar. */
export default function PageLoader({ children, resetKey }: BoundaryProps) {
  return (
    <PageErrorBoundary resetKey={resetKey}>
      <Suspense fallback={<p className="page-loading" role="status">Cargando…</p>}>
        {children}
      </Suspense>
    </PageErrorBoundary>
  )
}
