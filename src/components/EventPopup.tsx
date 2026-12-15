import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { supabase } from '../config/supabaseClient'
import { eventLinkOptions, formatEventRange, markEventPopupSeen, pickCurrentEvent, shouldShowEventPopup, type SiteEvent } from '../data/events'
import { eventImageUrl, fetchPublicEvents } from '../data/remote/eventRemote'
import { getRestaurantClock } from '../data/reservationValidation'
import './EventPopup.css'

interface ShownEvent {
  event: SiteEvent
  imageUrl: string
}

/** Tiempo que la ventana del evento queda abierta antes de cerrarse sola. */
const eventPopupAutoCloseMs = 7000

function sessionStore() {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

/**
 * Ventana con el afiche del evento vigente. Sale al abrir la portada, una vez por
 * visita, y solo cuando el afiche ya cargó: nunca aparece una ventana vacía.
 */
export default function EventPopup() {
  const [shown, setShown] = useState<ShownEvent | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const client = supabase
    if (!client) return
    let cancelled = false
    void fetchPublicEvents(client).then((result) => {
      if (cancelled || !result.ok) return
      const event = pickCurrentEvent(result.data, getRestaurantClock().date)
      if (!event || !shouldShowEventPopup(sessionStore(), event.id)) return
      const imageUrl = eventImageUrl(client, event.imagePath)
      const image = new Image()
      image.onload = () => {
        if (!cancelled) setShown({ event, imageUrl })
      }
      image.src = imageUrl
    })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!shown || !dialog || dialog.open) return
    dialog.showModal()
    markEventPopupSeen(sessionStore(), shown.event.id)
  }, [shown])

  // Cierre automático: la ventana se cierra sola pasado el tiempo, sin pausas.
  useEffect(() => {
    if (!shown) return
    const timer = window.setTimeout(() => dialogRef.current?.close(), eventPopupAutoCloseMs)
    return () => window.clearTimeout(timer)
  }, [shown])

  if (!shown) return null
  const { event, imageUrl } = shown
  const link = eventLinkOptions.find((option) => option.path === event.linkPath)

  function close() {
    dialogRef.current?.close()
  }

  return (
    <dialog
      ref={dialogRef}
      className="event-popup"
      aria-labelledby={titleId}
      onClose={() => setShown(null)}
      onClick={(clickEvent) => {
        if (clickEvent.target === clickEvent.currentTarget) close()
      }}
    >
      <div
        className="event-popup-panel"
        style={{ '--event-popup-duration': `${eventPopupAutoCloseMs}ms` } as CSSProperties}
      >
        <div className="event-popup-timer" aria-hidden="true" />
        <button type="button" className="event-popup-close" aria-label="Cerrar aviso del evento" onClick={close}>
          <span aria-hidden="true">×</span>
        </button>
        <img className="event-popup-image" src={imageUrl} alt={`Afiche del evento ${event.title}`} />
        <div className="event-popup-body">
          <div className="event-popup-info">
            <p className="event-popup-dates">{formatEventRange(event)}</p>
            <h2 id={titleId}>{event.title}</h2>
            {event.description && <p className="event-popup-description">{event.description}</p>}
          </div>
          {link && link.path && (
            <Link className="site-primary-link event-popup-cta" to={link.path} onClick={close}>{link.label}</Link>
          )}
        </div>
      </div>
    </dialog>
  )
}
