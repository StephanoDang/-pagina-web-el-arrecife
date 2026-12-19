import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useCart } from '../hooks/useCart'
import { createOrderDraft, loadOrderDraft, ORDER_DRAFT_KEY } from '../data/orderDraft'
import { supabase } from '../config/supabaseClient'
import { useMenuDishes } from '../data/menuStore'
import { getOrderRequestId, ORDER_SUBMISSION_KEY, submitOrder, type SubmittedOrder } from '../data/remote/orderRemote'
import { buildOrderWhatsAppUrl } from '../data/whatsapp'
import type { CustomerDetails, OrderDraft } from '../data/orderDraft'
import type { CartItem } from '../types/cart'
import OrderCartSummary from './order/OrderCartSummary'
import OrderReceived from './order/OrderReceived'
import OrderReview, { type OrderSubmission } from './order/OrderReview'
import './OrderPage.css'

const client = supabase

function removeStoredSubmission() {
  try {
    window.localStorage.removeItem(ORDER_DRAFT_KEY)
    window.localStorage.removeItem(ORDER_SUBMISSION_KEY)
  } catch {
    // Si el almacenamiento falla, el borrador se descarta al no coincidir con el carrito vacío.
  }
}

export default function OrderPage() {
  const { items, clear } = useCart()
  // Vuelve a renderizar si la carta conectada cambia precios o disponibilidad.
  const menuDishes = useMenuDishes()
  const [submission, setSubmission] = useState<OrderSubmission>({ state: 'idle' })
  const [sentOrder, setSentOrder] = useState<SubmittedOrder | null>(null)
  const [sentWhatsAppUrl, setSentWhatsAppUrl] = useState('')
  const [recovery] = useState(() => {
    const result = loadOrderDraft()
    const matchesCart = result.draft?.items.length === items.length && result.draft.items.every((line, index) =>
      line.dishId === items[index].dishId && line.presentationId === items[index].presentationId && line.quantity === items[index].quantity)
    return { ...result, draft: matchesCart ? result.draft : null }
  })
  const [review, setReview] = useState<{ draft: OrderDraft; source: readonly CartItem[]; saved: boolean; recovered?: boolean } | null>(() =>
    recovery.draft ? { draft: recovery.draft, source: items, saved: true, recovered: true } : null)
  const [summaryError, setSummaryError] = useState(recovery.error)
  const currentReview = review?.source === items ? review : null
  const clearReview = () => { setReview(null); setSummaryError(''); setSubmission({ state: 'idle' }) }
  const sendOrder = async (draft: OrderDraft) => {
    if (!client || submission.state === 'sending') return
    const whatsappWindow = window.open('about:blank', '_blank')
    if (whatsappWindow) whatsappWindow.opener = null
    // El mismo borrador reutiliza su request_id: reintentar nunca duplica el pedido.
    const requestId = getOrderRequestId(draft.savedAt)
    setSubmission({ state: 'sending' })
    const result = await submitOrder(client, draft, requestId)
    if (!result.ok) {
      whatsappWindow?.close()
      setSubmission({ state: 'failed', error: result.error })
      return
    }
    removeStoredSubmission()
    const whatsappUrl = buildOrderWhatsAppUrl(draft, result.data)
    if (whatsappWindow) whatsappWindow.location.href = whatsappUrl
    setSentWhatsAppUrl(whatsappUrl)
    setSentOrder(result.data)
    setReview(null)
    setSubmission({ state: 'idle' })
    clear()
  }
  const generateSummary = (customer: CustomerDetails) => {
    clearReview()
    let draft: OrderDraft
    try {
      draft = createOrderDraft(items, customer)
    } catch (error) {
      setSummaryError(error instanceof Error ? error.message : 'No se pudo generar el resumen.')
      return
    }
    try {
      window.localStorage.setItem(ORDER_DRAFT_KEY, JSON.stringify(draft))
      setReview({ draft, source: items, saved: true })
    } catch {
      setReview({ draft, source: items, saved: false })
      setSummaryError('No se pudo guardar el borrador en este navegador. Puedes volver a intentarlo con el botón.')
    }
  }
  const { register, handleSubmit, formState: { errors } } = useForm<CustomerDetails>({
    defaultValues: recovery.draft ? recovery.draft.customer : { name: '', phone: '' },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: true,
  })
  if (sentOrder) return <OrderReceived order={sentOrder} whatsappUrl={sentWhatsAppUrl} />

  return (
    <section className="order-page site-container" aria-labelledby="order-title">
      <div className="order-layout">
        <div className="order-customer-column">
          <p className="order-eyebrow">Tu pedido</p>
          <h1 id="order-title">Recojo en tienda</h1>
          <form className="order-form" noValidate
            onChange={clearReview}
            onSubmit={handleSubmit(generateSummary, clearReview)}>
            <div className="order-field">
              <label htmlFor="customer-name">Nombre y apellido</label>
              <input id="customer-name" type="text" autoComplete="name" required maxLength={100}
                aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'customer-name-error' : undefined}
                {...register('name', {
                  setValueAs: (value: string) => value.trim().replace(/\s+/g, ' '),
                  required: 'Escribe tu nombre y apellido.',
                  maxLength: { value: 100, message: 'El nombre debe tener como máximo 100 caracteres.' },
                  validate: (value) => value.trim().split(/\s+/).length >= 2 || 'Escribe tu nombre y apellido.',
                })} />
              {errors.name && <p className="order-error" id="customer-name-error" role="alert">{errors.name.message}</p>}
            </div>
            <div className="order-field">
              <label htmlFor="customer-phone">Teléfono de contacto</label>
              <input id="customer-phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={40}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'customer-phone-error' : undefined}
                {...register('phone', {
                  setValueAs: (value: string) => value.trim(),
                  required: 'Escribe tu teléfono.',
                  validate: (value) => /^\+?\d{7,15}$/.test(value.replace(/[\s().-]/g, ''))
                    || 'Escribe un teléfono de entre 7 y 15 dígitos, con el código de país si corresponde.',
                })} />
              {errors.phone && <p className="order-error" id="customer-phone-error" role="alert">{errors.phone.message}</p>}
            </div>
            <button type="submit" className="site-primary-link order-submit">{client ? 'Revisar platos y total' : 'Generar resumen del pedido'}</button>
            <p className="order-status" role="status">
              {currentReview?.saved ? currentReview.recovered
                ? 'Borrador recuperado de este navegador. El pedido todavía no se ha enviado.'
                : 'Borrador guardado en este navegador. El pedido todavía no se ha enviado.' : ''}
            </p>
            {summaryError && <p className="order-error" role="alert">{summaryError}</p>}
          </form>
        </div>
        <aside className="order-items-column" aria-label="Resumen de platos">
          {currentReview ? (
            <OrderReview
              connected={Boolean(client)}
              draft={currentReview.draft}
              onSend={() => { void sendOrder(currentReview.draft) }}
              submission={submission}
            />
          ) : <OrderCartSummary items={items} menuDishes={menuDishes} />}
        </aside>
      </div>
    </section>
  )
}
