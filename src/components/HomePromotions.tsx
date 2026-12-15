import { Link } from 'react-router'
import PromotionCard from './PromotionCard'
import { usePublicPromotions } from '../hooks/usePublicPromotions'
import './HomePromotions.css'

/** Cuántas promociones caben en la franja de la portada; el resto está en /promociones. */
const homeLimit = 3

/** Franja de la portada con las promociones vigentes. Si no hay ninguna, no se muestra. */
export default function HomePromotions() {
  const { state } = usePublicPromotions()
  if (state.status !== 'ready' || state.promotions.length === 0) return null
  const shown = state.promotions.slice(0, homeLimit)

  return (
    <section className="home-promotions" aria-labelledby="home-promotions-title">
      <div className="home-promotions-heading">
        <h2 className="home-title" id="home-promotions-title">Promociones</h2>
        <Link className="home-promotions-all" to="/promociones">
          {state.promotions.length > homeLimit ? `Ver las ${state.promotions.length} promociones` : 'Ver promociones'}
        </Link>
      </div>
      <ul className="home-promotions-list">
        {shown.map((promotion) => <li key={promotion.id}><PromotionCard promotion={promotion} headingLevel={3} /></li>)}
      </ul>
    </section>
  )
}
