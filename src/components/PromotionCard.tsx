import { supabase } from '../config/supabaseClient'
import { formatEventRange } from '../data/events'
import { formatPromotionPrice, type Promotion } from '../data/promotions'
import { promotionImageUrl } from '../data/remote/promotionRemote'
import './PromotionCard.css'

export default function PromotionCard({ promotion, headingLevel = 2 }: { promotion: Promotion; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  const imageUrl = supabase ? promotionImageUrl(supabase, promotion.imagePath) : ''
  return (
    <article className="promotion-card">
      <div className="promotion-card-media">
        <img src={imageUrl} alt={`Imagen de la promoción ${promotion.title}`} loading="lazy" decoding="async" />
        {promotion.priceInCents !== null && (
          <p className="promotion-card-price"><span className="visually-hidden">Precio de promoción: </span>{formatPromotionPrice(promotion.priceInCents)}</p>
        )}
      </div>
      <div className="promotion-card-body">
        <p className="promotion-card-dates">{formatEventRange(promotion)}</p>
        <Heading className="promotion-card-title">{promotion.title}</Heading>
        {promotion.description && <p className="promotion-card-description">{promotion.description}</p>}
      </div>
    </article>
  )
}
