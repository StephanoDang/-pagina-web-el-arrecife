const visitDateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'UTC' })

interface ReservationSummaryProps {
  /** Primera fila: código público de la solicitud enviada o identificador del borrador local. */
  reference: { label: string; value: string }
  date: string
  time: string
  people: number
  description: string
  title: string
  titleId: string
}

/** Fecha, hora y personas de una reserva enviada o guardada en el dispositivo. */
export default function ReservationSummary({ reference, date, time, people, description, title, titleId }: ReservationSummaryProps) {
  return (
    <section className="reservation-summary" aria-labelledby={titleId}>
      <h2 id={titleId}>{title}</h2>
      <p>{description}</p>
      <dl className="reservation-summary-details">
        <div><dt>{reference.label}</dt><dd>{reference.value}</dd></div>
        {/* La fecha es de calendario (AAAA-MM-DD): se formatea en UTC para que no cambie de día. */}
        <div><dt>Fecha</dt><dd>{visitDateFormat.format(new Date(`${date}T00:00:00Z`))}</dd></div>
        <div><dt>Hora</dt><dd>{time} (hora de Perú)</dd></div>
        <div><dt>Personas</dt><dd>{people}</dd></div>
      </dl>
    </section>
  )
}
