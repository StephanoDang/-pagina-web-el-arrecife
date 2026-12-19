import { useEffect, useRef, useState } from 'react'
import type { Dish, DishPresentation } from '../types/menu'
import { useCart } from '../hooks/useCart'
import { dishImageRatio, dishImageSizes, responsiveImage } from '../data/imageSources'
import MenuIcon from './MenuIcon'

const priceFormat = new Intl.NumberFormat('es-PE', {
  style: 'currency', currency: 'PEN',
})

export default function DishCard({
  dish,
  categoryId,
  categoryName,
}: {
  dish: Dish
  categoryId: string
  categoryName: string
}) {
  const { items, addItem } = useCart()
  const [addFeedback, setAddFeedback] = useState<{ presentationId: string; phase: 'loading' | 'added' } | null>(null)
  const addTimeout = useRef<number | null>(null)
  const headingId = `dish-${categoryId}-${dish.id}`
  const minimumPrice = Math.min(...dish.presentations.map((option) => option.priceInCents))
  const hasOptions = dish.presentations.length > 1
  const quantityOf = (presentation: DishPresentation) => items.find((item) =>
    item.dishId === dish.id && item.presentationId === presentation.id)?.quantity ?? 0
  const inCart = dish.presentations.reduce((total, presentation) => total + quantityOf(presentation), 0)

  useEffect(() => () => {
    if (addTimeout.current !== null) window.clearTimeout(addTimeout.current)
  }, [])

  function addPresentation(presentation: DishPresentation) {
    if (addFeedback?.phase === 'loading') return
    if (addTimeout.current !== null) window.clearTimeout(addTimeout.current)
    addItem(dish.id, presentation.id)
    setAddFeedback({ presentationId: presentation.id, phase: 'loading' })
    addTimeout.current = window.setTimeout(() => {
      setAddFeedback({ presentationId: presentation.id, phase: 'added' })
      addTimeout.current = window.setTimeout(() => {
        setAddFeedback(null)
        addTimeout.current = null
      }, 3000)
    }, 1200)
  }

  const priceRows = (
    <dl className="dish-prices">
      {dish.presentations.map((presentation) => {
        const label = presentation.name === 'Única' ? 'Precio' : presentation.name
        const quantity = quantityOf(presentation)
        const isAdding = addFeedback?.presentationId === presentation.id && addFeedback.phase === 'loading'
        const isAdded = addFeedback?.presentationId === presentation.id && addFeedback.phase === 'added'
        return (
          <div className="dish-price-row" key={presentation.id}>
            <dt>{label}</dt>
            <dd>
              <span className="dish-price">{priceFormat.format(presentation.priceInCents / 100)}</span>
              {dish.available && (
                <button type="button" className="dish-add"
                  aria-label={isAdding
                    ? `Agregando ${dish.name} a Tus platos`
                    : isAdded
                      ? `${dish.name} se agregó a Tus platos`
                    : `Añadir ${dish.name}${presentation.name === 'Única' ? '' : `, ${presentation.name}`} a Tus platos${quantity > 0 ? ` (ya tienes ${quantity})` : ''}`}
                  aria-busy={isAdding}
                  disabled={addFeedback?.phase === 'loading'}
                  onClick={() => addPresentation(presentation)}>
                  {isAdding
                    ? <span className="dish-add-spinner" aria-hidden="true" />
                    : isAdded ? <span className="dish-add-check" aria-hidden="true">✓</span> : <MenuIcon name="plus" />}
                  <span className="dish-add-label" aria-hidden="true">{isAdded ? 'Añadido' : 'Añadir'}</span>
                </button>
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
  return (
    <article className="dish-card" aria-labelledby={headingId}>
      {dish.image && (
        <img className="dish-image" {...responsiveImage(dish.image.src)} sizes={dishImageSizes} alt={dish.image.alt}
          width={dishImageRatio.width * 40} height={dishImageRatio.height * 40} loading="lazy" decoding="async" />
      )}
      <div className="dish-content">
        <p className="visually-hidden">{categoryName}</p>
        <h4 id={headingId}>{dish.name}</h4>
        {dish.description && <p className="dish-description">{dish.description}</p>}
        {!dish.available && <p className="dish-unavailable">No disponible por el momento</p>}
        <div className="dish-footer">
          {hasOptions ? (
            <details className="dish-options">
              <summary>
                <span className="dish-options-label">{dish.presentations.length} opciones<MenuIcon name="chevron" /></span>
                <span className="dish-from-price"><small>Desde</small>{priceFormat.format(minimumPrice / 100)}</span>
                <span className="visually-hidden"> de {dish.name}</span>
              </summary>
              {priceRows}
            </details>
          ) : priceRows}
          <p className="dish-in-cart" role="status" aria-live="polite">
            {inCart > 0 && (
              <>
                <MenuIcon name="plate" />{inCart} en Tus platos
                <span className="dish-in-cart-confirmation">Se agregó a Tus platos.</span>
              </>
            )}
          </p>
        </div>
      </div>
    </article>
  )
}
