import { Link } from 'react-router'
import { calculateCartTotals } from '../../data/cartTotals'
import type { Dish } from '../../types/menu'
import type { CartItem } from '../../types/cart'
import { priceFormat } from './orderFormat'

export default function OrderCartSummary({ items, menuDishes }: { items: readonly CartItem[]; menuDishes: readonly Dish[] }) {
  const { subtotalsInCents, totalInCents } = calculateCartTotals(items)

  return (
    <section className="order-cart-summary" aria-labelledby="order-cart-title">
      <h2 id="order-cart-title">Platos a pedir</h2>
      {items.length === 0 ? (
        <p>Aún no agregaste platos. <Link to="/carta">Ver la carta</Link>.</p>
      ) : (
        <>
          <ul className="order-cart-items">
            {items.map((item, index) => {
              const dish = menuDishes.find((candidate) => candidate.id === item.dishId)
              const presentation = dish?.presentations.find((option) => option.id === item.presentationId)
              return (
                <li key={JSON.stringify([item.dishId, item.presentationId])}>
                  <div>
                    <strong>{dish?.name ?? 'Producto no disponible'}</strong>
                    {presentation && presentation.name !== 'Única' && <span>{presentation.name}</span>}
                    <span>Cantidad: {item.quantity}</span>
                    {dish && !dish.available && <span className="order-cart-unavailable">No disponible</span>}
                  </div>
                  <strong>{subtotalsInCents[index] === null
                    ? 'No disponible'
                    : priceFormat.format(subtotalsInCents[index] / 100)}</strong>
                </li>
              )
            })}
          </ul>
          <p className="order-cart-total">
            <span>Total</span>
            <strong>{totalInCents === null ? 'No disponible' : priceFormat.format(totalInCents / 100)}</strong>
          </p>
          <p className="order-cart-tax">IGV incluido.</p>
        </>
      )}
    </section>
  )
}
