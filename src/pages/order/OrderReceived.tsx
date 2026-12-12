import { Link } from 'react-router'
import { formatOrderCode } from '../../data/publicCodes'
import type { SubmittedOrder } from '../../data/remote/orderRemote'
import { dateTimeFormat, priceFormat } from './orderFormat'

/** Confirmación que ve el cliente cuando el restaurante recibió el pedido. */
export default function OrderReceived({ order }: { order: SubmittedOrder }) {
  return (
    <section className="order-page site-container" aria-labelledby="order-sent-title">
      <p className="order-eyebrow">Tu pedido</p>
      <h1 id="order-sent-title" tabIndex={-1} ref={(node) => node?.focus()}>Pedido recibido</h1>
      <div className="order-summary" role="status">
        <p>El restaurante recibió tu pedido. Está <strong>pendiente de revisión</strong>: el personal se comunicará contigo para confirmar la entrega o el recojo.</p>
        <dl className="order-summary-details">
          <div><dt>Código</dt><dd>{formatOrderCode(order.orderId)}</dd></div>
          <div><dt>Recibido</dt><dd>{dateTimeFormat.format(new Date(order.receivedAt))}</dd></div>
          <div><dt>Total de productos</dt><dd>{priceFormat.format(order.productsTotalInCents / 100)} (IGV incluido)</dd></div>
        </dl>
        <p>El costo de delivery, si corresponde, aún no está incluido.</p>
      </div>
      <p className="order-intro"><Link to="/carta">Volver a la carta</Link></p>
    </section>
  )
}
