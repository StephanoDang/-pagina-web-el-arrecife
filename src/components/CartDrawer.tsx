import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { useMenuDishes } from '../data/menuStore'
import { calculateCartTotals, cartTaxPolicy } from '../data/cartTotals'
import { useCart } from '../hooks/useCart'
import MenuIcon from './MenuIcon'
import './CartDrawer.css'

const priceFormat = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })

export default function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const { items, setQuantity, removeItem } = useCart()
  const menuDishes = useMenuDishes()
  const { subtotalsInCents, baseInCents, igvInCents, totalInCents } = calculateCartTotals(items)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (!open) {
      if (dialog.open) dialog.close()
      return
    }

    if (!dialog.open) {
      dialog.showModal()
      closeButtonRef.current?.focus({ preventScroll: true })
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  return (
    <dialog ref={dialogRef} id="cart-drawer" className="cart-drawer"
      aria-labelledby="cart-title" onClose={onClose}
      onKeyDown={(event) => {
        if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return
        const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )).filter((element) => element.getClientRects().length > 0 && element.tabIndex >= 0)
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (!first || !last) return
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        const bounds = event.currentTarget.getBoundingClientRect()
        if (event.clientX < bounds.left || event.clientX > bounds.right
          || event.clientY < bounds.top || event.clientY > bounds.bottom) {
          event.currentTarget.close()
        }
      }}>
      <div className="cart-drawer-content">
        <header className="cart-drawer-header">
          <div>
            <p className="cart-eyebrow">El Arrecife de Mamafé</p>
            <h2 id="cart-title">Tus platos</h2>
          </div>
          <button ref={closeButtonRef} type="button" className="cart-close" aria-label="Cerrar Tus platos"
            onClick={() => dialogRef.current?.close()}>
            <MenuIcon name="close" />
          </button>
        </header>
        <div className="cart-drawer-body" role="region" aria-label="Tus platos seleccionados" tabIndex={0}>
          {items.length === 0 ? (
            <div className="cart-empty">
              <span className="cart-empty-symbol"><MenuIcon name="plate" /></span>
              <h3>Aún no agregaste platos</h3>
              <p>Explora la carta y encuentra tu próximo favorito.</p>
            </div>
          ) : (
            <ul className="cart-items">
              {items.map((item, index) => {
                const dish = menuDishes.find((candidate) => candidate.id === item.dishId)
                const presentation = dish?.presentations.find((option) => option.id === item.presentationId)
                const itemName = `${dish?.name ?? 'producto no disponible'}${presentation && presentation.name !== 'Única' ? `, ${presentation.name}` : ''}`
                return (
                  <li className="cart-item" key={JSON.stringify([item.dishId, item.presentationId])}>
                    <div className="cart-item-details">
                      <h3>{dish?.name ?? 'Producto no disponible'}</h3>
                      {presentation?.name !== 'Única' && <p>{presentation?.name ?? 'Presentación no disponible'}</p>}
                      {presentation && <p className="cart-unit-price">{priceFormat.format(presentation.priceInCents / 100)} por unidad</p>}
                      <p>Subtotal: {subtotalsInCents[index] === null ? 'No disponible' : priceFormat.format(subtotalsInCents[index] / 100)}</p>
                      {dish && !dish.available && <p className="cart-item-unavailable">No disponible por el momento</p>}
                    </div>
                    <div className="cart-item-controls" role="group" aria-label={`Cantidad de ${itemName}`}>
                      <div className="cart-stepper">
                        <button type="button" className="cart-step" disabled={item.quantity <= 1}
                          aria-label={`Quitar una unidad de ${itemName}`}
                          onClick={() => setQuantity(item.dishId, item.presentationId, item.quantity - 1)}>
                          <MenuIcon name="minus" />
                        </button>
                        <span className="cart-quantity" aria-live="polite" aria-atomic="true">
                          <span className="visually-hidden">Cantidad: </span>{item.quantity}
                        </span>
                        <button type="button" className="cart-step" disabled={!dish?.available || !presentation}
                          aria-label={`Añadir una unidad de ${itemName}`}
                          onClick={() => setQuantity(item.dishId, item.presentationId, item.quantity + 1)}>
                          <MenuIcon name="plus" />
                        </button>
                      </div>
                      <button type="button" className="cart-remove" aria-label={`Quitar ${itemName} de Tus platos`}
                        onClick={(event) => {
                          // Mantiene el foco dentro del panel al desaparecer la línea.
                          const body = event.currentTarget.closest<HTMLElement>('.cart-drawer-body')
                          removeItem(item.dishId, item.presentationId)
                          requestAnimationFrame(() => {
                            const next = body?.querySelector<HTMLElement>('.cart-remove') ?? body
                            next?.focus()
                          })
                        }}>
                        <MenuIcon name="trash" /><span>Eliminar</span>
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        <footer className="cart-drawer-footer">
          <dl className="cart-summary" aria-label="Resumen de Tus platos">
            {baseInCents !== null && <div><dt>Subtotal sin IGV</dt><dd>{priceFormat.format(baseInCents / 100)}</dd></div>}
            <div><dt>IGV</dt><dd>{igvInCents === null
              ? cartTaxPolicy.mode === 'included' ? 'Incluido en los precios' : 'Pendiente de confirmar'
              : priceFormat.format(igvInCents / 100)}</dd></div>
            <div className="cart-summary-total" aria-live="polite" aria-atomic="true">
              <dt>Total</dt><dd>{totalInCents === null ? 'No disponible' : priceFormat.format(totalInCents / 100)}</dd>
            </div>
          </dl>
          {items.length > 0 && (
            <Link className="site-primary-link" to="/pedidos" onClick={() => dialogRef.current?.close()}>
              Continuar con el pedido<MenuIcon name="arrow" />
            </Link>
          )}
          <Link className={items.length === 0 ? 'site-primary-link' : 'cart-secondary-link'} to="/carta" onClick={() => dialogRef.current?.close()}>
            {items.length === 0 ? 'Explorar la carta' : 'Seguir viendo la carta'}{items.length === 0 && <MenuIcon name="arrow" />}
          </Link>
        </footer>
      </div>
    </dialog>
  )
}
