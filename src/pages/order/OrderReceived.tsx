import { Link } from 'react-router'
import { formatOrderCode } from '../../data/publicCodes'
import type { SubmittedOrder } from '../../data/remote/orderRemote'
import { dateTimeFormat, priceFormat } from './orderFormat'

/** Confirmación que ve el cliente cuando el pedido quedó registrado. */
export default function OrderReceived({ order, whatsappUrl }: { order: SubmittedOrder; whatsappUrl: string }) {
  return (
    <section className="order-page site-container" aria-labelledby="order-sent-title">
      <p className="order-eyebrow">Tu pedido</p>
      <h1 id="order-sent-title" tabIndex={-1} ref={(node) => node?.focus()}>Pedido registrado</h1>
      <div className="order-summary" role="status">
        <p>Tu pedido quedó registrado y está <strong>pendiente de confirmación</strong>. WhatsApp se abrirá con el resumen para coordinar el pago por Yape y el recojo en tienda.</p>
        <dl className="order-summary-details">
          <div><dt>Código</dt><dd>{formatOrderCode(order.orderId)}</dd></div>
          <div><dt>Recibido</dt><dd>{dateTimeFormat.format(new Date(order.receivedAt))}</dd></div>
          <div><dt>Total de productos</dt><dd>{priceFormat.format(order.productsTotalInCents / 100)} (IGV incluido)</dd></div>
        </dl>
        <p>No se realizó ningún pago en esta página. Debes enviar el mensaje desde WhatsApp y esperar la confirmación del restaurante.</p>
        <a className="site-primary-link order-whatsapp-link" href={whatsappUrl} target="_blank" rel="noreferrer">
          Abrir WhatsApp para coordinar Yape
        </a>
      </div>
      <p className="order-intro"><Link to="/carta">Volver a la carta</Link></p>
    </section>
  )
}
