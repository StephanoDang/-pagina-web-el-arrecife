import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { CartContextValue, CartState } from '../types/cart'
import { addCartItem } from '../data/addCartItem'
import { removeCartItem, updateCartItemQuantity } from '../data/cartItems'
import { loadOrderDraft } from '../data/orderDraft'
import { CART_STORAGE_KEY, loadCart, parseStoredCart, saveCart, serializeCart } from '../data/cartStorage'
import { CartContext } from './CartContext'

export function CartProvider({ children }: { children: ReactNode }) {
  // El carrito sobrevive a recargas; si no hay uno guardado se recupera el del último borrador.
  const [cart, setCart] = useState<CartState>(() => ({
    items: loadCart(() => loadOrderDraft().draft?.items ?? []),
  }))

  useEffect(() => {
    saveCart(cart.items)
  }, [cart.items])

  useEffect(() => {
    // Mantiene sincronizadas otras pestañas abiertas de la web.
    const syncFromOtherTab = (event: StorageEvent) => {
      if (event.key !== CART_STORAGE_KEY || event.newValue === null) return
      const items = parseStoredCart(event.newValue)
      if (!items) return
      setCart((previous) => serializeCart(previous.items) === serializeCart(items) ? previous : { items })
    }
    window.addEventListener('storage', syncFromOtherTab)
    return () => window.removeEventListener('storage', syncFromOtherTab)
  }, [])

  const addItem = useCallback<CartContextValue['addItem']>((dishId, presentationId) => {
    setCart((previous) => {
      const items = addCartItem(previous.items, dishId, presentationId)
      return items === previous.items ? previous : { items }
    })
  }, [])

  const setQuantity = useCallback<CartContextValue['setQuantity']>((dishId, presentationId, quantity) => {
    setCart((previous) => {
      const items = updateCartItemQuantity(previous.items, dishId, presentationId, quantity)
      return items === previous.items ? previous : { items }
    })
  }, [])

  const removeItem = useCallback<CartContextValue['removeItem']>((dishId, presentationId) => {
    setCart((previous) => {
      const items = removeCartItem(previous.items, dishId, presentationId)
      return items === previous.items ? previous : { items }
    })
  }, [])

  const clear = useCallback(() => setCart({ items: [] }), [])

  const value = useMemo<CartContextValue>(
    () => ({ ...cart, addItem, setQuantity, removeItem, clear }),
    [cart, addItem, setQuantity, removeItem, clear],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
