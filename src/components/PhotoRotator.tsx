import { useEffect, useState } from 'react'
import './PhotoRotator.css'

export interface RotatorPhoto {
  src: string
  alt: string
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/**
 * Fotos que se alternan con un fundido cada `intervalMs` (5 s por defecto). Cada foto se ve
 * completa y en su proporción, centrada en un marco invisible (del color de la sección) que
 * admite fotos verticales y horizontales. Con «reducir movimiento» no avanza sola, y deja de
 * avanzar en cuanto la persona elige una foto con los puntos.
 */
export default function PhotoRotator({ photos, label, className = '', intervalMs = 5000 }: {
  photos: readonly RotatorPhoto[]
  label: string
  className?: string
  /** Tiempo que se muestra cada foto, en milisegundos. */
  intervalMs?: number
}) {
  const [current, setCurrent] = useState(0)
  const [autoplay, setAutoplay] = useState(() => photos.length > 1 && !prefersReducedMotion())

  useEffect(() => {
    if (!autoplay) return
    const timer = window.setInterval(() => setCurrent((index) => (index + 1) % photos.length), intervalMs)
    return () => window.clearInterval(timer)
  }, [autoplay, photos.length, intervalMs])

  const dots = photos.length > 1 && (
    <div className="photo-rotator-dots">
      {photos.map((photo, index) => (
        <button type="button" key={photo.src} className="photo-rotator-dot" aria-label={`Ver foto ${index + 1} de ${photos.length}`}
          aria-current={index === current} onClick={() => { setAutoplay(false); setCurrent(index) }} />
      ))}
    </div>
  )

  // Cada foto lleva sus puntos justo debajo, así quedan pegados a la foto sea vertical u
  // horizontal. Solo la foto visible se puede usar (las demás son `inert`).
  return (
    <div className={`photo-rotator ${className}`} role="group" aria-roledescription="galería" aria-label={label}>
      {photos.map((photo, index) => (
        <div className={index === current ? 'photo-rotator-slide is-current' : 'photo-rotator-slide'} key={photo.src}
          aria-hidden={index !== current} inert={index !== current}>
          <img className="photo-rotator-image" src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
          {dots}
        </div>
      ))}
    </div>
  )
}
