import { Link } from 'react-router'
import PromotionCard from '../components/PromotionCard'
import { usePublicPromotions } from '../hooks/usePublicPromotions'
import './PromotionsPage.css'

/** Promociones vigentes del restaurante. Se crean desde el panel. */
export default function PromotionsPage() {
  const { state, retry } = usePublicPromotions()

  return (
    <section className="promotions-page site-container" aria-labelledby="promotions-title">
      <p className="promotions-eyebrow">Promociones</p>
      <h1 id="promotions-title">Promociones de la semana</h1>
      <p className="promotions-intro">Aprovecha nuestras ofertas en el local, para llevar o con tu reserva. Precios con IGV incluido.</p>

      {state.status === 'loading' && <p className="promotions-status" role="status">Cargando promociones…</p>}

      {state.status === 'error' && (
        <div className="promotions-message is-error" role="alert">
          <p>{state.message}</p>
          <button type="button" className="site-primary-link" onClick={retry}>Reintentar</button>
        </div>
      )}

      {state.status === 'ready' && state.promotions.length === 0 && (
        <div className="promotions-message">
          <p>Por ahora no hay promociones vigentes. Síguenos en redes sociales para enterarte de las próximas.</p>
          <Link className="site-primary-link" to="/carta">Ver la carta</Link>
        </div>
      )}

      {state.status === 'ready' && state.promotions.length > 0 && (
        <>
          <ul className="promotions-grid">
            {state.promotions.map((promotion) => <li key={promotion.id}><PromotionCard promotion={promotion} /></li>)}
          </ul>
          <div className="promotions-actions">
            <Link className="site-primary-link" to="/reservas">Reservar una mesa</Link>
            <Link className="site-primary-link is-outline" to="/pedidos">Hacer un pedido</Link>
          </div>
        </>
      )}
    </section>
  )
}
