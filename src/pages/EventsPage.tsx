import { useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Link } from 'react-router'
import { supabase } from '../config/supabaseClient'
import { eventLinkOptions, formatEventRange, getEventStatus, type SiteEvent } from '../data/events'
import { eventImageUrl, fetchPublicEvents } from '../data/remote/eventRemote'
import { getRestaurantClock } from '../data/reservationValidation'
import './EventsPage.css'

type EventsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; events: SiteEvent[] }

/** Pide los eventos y deja solo los vigentes hoy, el más reciente primero (como la portada). */
async function loadEvents(client: SupabaseClient): Promise<EventsState> {
  const result = await fetchPublicEvents(client)
  if (!result.ok) return { status: 'error', message: result.error.message }
  const today = getRestaurantClock().date
  const events = result.data
    .filter((event) => getEventStatus(event, today) === 'visible')
    .sort((left, right) => right.startsOn.localeCompare(left.startsOn) || left.endsOn.localeCompare(right.endsOn))
  return { status: 'ready', events }
}

/** Eventos vigentes del restaurante, con su afiche completo. Los crea el panel. */
export default function EventsPage() {
  const client = supabase
  const [state, setState] = useState<EventsState>(client ? { status: 'loading' } : { status: 'ready', events: [] })

  useEffect(() => {
    if (!client) return
    let cancelled = false
    void loadEvents(client).then((next) => {
      if (!cancelled) setState(next)
    })
    return () => { cancelled = true }
  }, [client])

  function retry() {
    if (!client) return
    setState({ status: 'loading' })
    void loadEvents(client).then(setState)
  }

  return (
    <section className="events-page site-container" aria-labelledby="events-title">
      <p className="events-eyebrow">Eventos</p>
      <h1 id="events-title">Lo que se viene en El Arrecife</h1>
      <p className="events-intro">Música en vivo, fechas especiales y promociones. Reserva tu mesa con tiempo.</p>

      {state.status === 'loading' && <p className="events-status" role="status">Cargando eventos…</p>}

      {state.status === 'error' && (
        <div className="events-error" role="alert">
          <p>{state.message}</p>
          <button type="button" className="site-primary-link"
            onClick={retry}>Reintentar</button>
        </div>
      )}

      {state.status === 'ready' && state.events.length === 0 && (
        <div className="events-empty">
          <p>Por ahora no hay eventos programados. Síguenos en redes sociales para enterarte de los próximos.</p>
          <Link className="site-primary-link" to="/carta">Ver la carta</Link>
        </div>
      )}

      {state.status === 'ready' && state.events.length > 0 && client && (
        <ul className="events-list">
          {state.events.map((event) => {
            const link = eventLinkOptions.find((option) => option.path === event.linkPath)
            return (
              <li key={event.id} className="events-card">
                <img className="events-card-image" src={eventImageUrl(client, event.imagePath)}
                  alt={`Afiche del evento ${event.title}`} loading="lazy" decoding="async" />
                <div className="events-card-body">
                  <div className="events-card-info">
                    <p className="events-card-dates">{formatEventRange(event)}</p>
                    <h2>{event.title}</h2>
                    {event.description && <p className="events-card-description">{event.description}</p>}
                  </div>
                  {link && link.path && <Link className="site-primary-link events-card-cta" to={link.path}>{link.label}</Link>}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
