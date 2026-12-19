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

/** Resumen del pedido antes de registrarlo y coordinar el pago por WhatsApp. */
export default function OrderReview({ draft, connected, onSend, submission }: OrderReviewProps) {
  const { customer } = draft
  return (
    <section className="order-summary" aria-labelledby="order-summary-title">
      <h2 id="order-summary-title">Revisa tu pedido</h2>
      <p>{connected
        ? 'Revisa tus datos y platos. Al confirmar, registraremos el pedido y abriremos WhatsApp para coordinar el pago por Yape.'
        : 'Este borrador todavía no se ha enviado al restaurante. Al editar tus datos o tus platos, vuelve a generar el resumen.'}</p>
      <dl className="order-summary-details">
        <div><dt>Nombre y apellido</dt><dd>{customer.name}</dd></div>
        <div><dt>Teléfono</dt><dd>{customer.phone}</dd></div>
        <div><dt>Recojo</dt><dd>En tienda</dd></div>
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
      {connected && (
        <div className="order-send">
          <button type="button" className="site-primary-link order-submit"
            disabled={submission.state === 'sending'} aria-describedby="order-send-status"
            onClick={onSend}>
            {submission.state === 'sending' ? 'Registrando pedido…' : submission.state === 'failed' && submission.error.retryable ? 'Reintentar registro' : 'Registrar pedido y abrir WhatsApp'}
          </button>
          <p id="order-send-status" className={submission.state === 'failed' ? 'order-error' : 'order-status'} role={submission.state === 'failed' ? 'alert' : 'status'}>
            {submission.state === 'sending' && 'Registrando el pedido… No cierres esta página.'}
            {submission.state === 'failed' && (submission.error.retryable
              ? `${submission.error.message} Puedes reintentar: si ya se registró, no se duplicará.`
              : `${submission.error.message} El pedido no se registró.`)}
          </p>
        </div>
      )}
    </section>
  )
}
