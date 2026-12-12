import type { OrderDraft } from '../../data/orderDraft'
import type { RemoteError } from '../../data/remote/remoteError'
import { priceFormat } from './orderFormat'

export type OrderSubmission =
  | { state: 'idle' }
  | { state: 'sending' }
  | { state: 'failed'; error: RemoteError }

interface OrderReviewProps {
  draft: OrderDraft
  /** Con servicio conectado se muestra el botón de envío; sin él, el resumen queda como borrador local. */
  connected: boolean
  onSend: () => void
  submission: OrderSubmission
}

/** Resumen de la orden antes de enviarla: datos de contacto, productos, total y estado del envío. */
export default function OrderReview({ draft, connected, onSend, submission }: OrderReviewProps) {
  const { customer } = draft
  return (
    <section className="order-summary" aria-labelledby="order-summary-title">
      <h2 id="order-summary-title">Resumen de la orden</h2>
      <p>{connected
        ? 'Revisa los datos y envía el pedido. Al editar tus datos o el carrito, vuelve a generar el resumen.'
        : 'Este borrador todavía no se ha enviado al restaurante. Al editar tus datos o el carrito, vuelve a generar el resumen.'}</p>
      <dl className="order-summary-details">
        <div><dt>Nombre</dt><dd>{customer.name}</dd></div>
        <div><dt>Teléfono</dt><dd>{customer.phone}</dd></div>
        <div><dt>Entrega</dt><dd>{customer.deliveryMethod === 'delivery' ? 'Delivery' : 'Recojo en tienda'}</dd></div>
        {customer.address && <div><dt>Dirección</dt><dd>{customer.address}</dd></div>}
      </dl>
      <ul className="order-summary-items">
        {draft.items.map((item) => (
          <li key={JSON.stringify([item.dishId, item.presentationId])}>
            <strong>{item.name}</strong>
            <span>{item.presentation} · Cantidad: {item.quantity}</span>
            <span>{priceFormat.format(item.unitPriceInCents / 100)} por unidad</span>
            <span>Subtotal: {priceFormat.format(item.subtotalInCents / 100)}</span>
          </li>
        ))}
      </ul>
      <p><strong>Total de productos: {priceFormat.format(draft.productsTotalInCents / 100)}</strong></p>
      <p>IGV incluido en los precios.</p>
      <p>{customer.deliveryMethod === 'delivery'
        ? 'Costo de delivery pendiente de confirmar; no incluido en el total de productos.'
        : 'Consulta las condiciones de recojo con el restaurante.'}</p>
      {connected && (
        <div className="order-send">
          <button type="button" className="site-primary-link order-submit"
            disabled={submission.state === 'sending'} aria-describedby="order-send-status"
            onClick={onSend}>
            {submission.state === 'sending' ? 'Enviando pedido…' : submission.state === 'failed' && submission.error.retryable ? 'Reintentar envío' : 'Enviar pedido al restaurante'}
          </button>
          <p id="order-send-status" className={submission.state === 'failed' ? 'order-error' : 'order-status'} role={submission.state === 'failed' ? 'alert' : 'status'}>
            {submission.state === 'sending' && 'Enviando… No cierres esta página.'}
            {submission.state === 'failed' && (submission.error.retryable
              ? `${submission.error.message} El pedido no está confirmado. Puedes reintentar: si ya llegó, no se duplicará.`
              : `${submission.error.message} El pedido no se envió.`)}
          </p>
        </div>
      )}
    </section>
  )
}
