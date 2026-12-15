import { useState } from 'react'
import { Link } from 'react-router'
import chevronLeft from '../assets/icons/chevron-left.svg'
import chevronRight from '../assets/icons/chevron-right.svg'
import doubleChevron from '../assets/icons/double-chevron.svg'
import separatorMark from '../assets/icons/separator-mark.svg'
import locationIcon from '../assets/icons/location.svg'
import heroTragos from '../assets/images/tragos.jpg'
import heroPreparacion from '../assets/images/preparacion.jpg'
import heroRestaurante from '../assets/images/restaurante.jpg'
import EventPopup from '../components/EventPopup'
import { restaurantAddress, restaurantMapsUrl } from '../data/restaurant'
import './HomePage.css'

// Fotos del carrusel (verticales 1200 × 1600). Se muestran completas; en pantallas anchas,
// una copia desenfocada de la misma foto rellena los lados.
const heroSlides = [
  {
    src: heroTragos,
    alt: 'Botellas de licores sobre la barra de madera, con el letrero de bienvenida de El Arrecife al fondo',
  },
  {
    src: heroPreparacion,
    alt: 'Cocinero con mandil de El Arrecife sirviendo desde la sartén a un plato azul',
  },
  {
    src: heroRestaurante,
    alt: 'Salón de dos pisos con barandas de madera y cintas de colores colgadas del techo',
  },
]

const menuLinks = [
  { to: '/carta', label: 'Carta completa' },
  { to: '/carta?categoria=cebiches', label: 'Cebiches' },
  { to: '/carta?categoria=bebidas', label: 'Bebidas' },
]

function PhotoSlot({ label, className = '' }: { label: string; className?: string }) {
  return (
    <div className={`photo-slot ${className}`} role="img" aria-label={`Espacio reservado para foto. ${label}`}>
      <span aria-hidden="true">{label}</span>
    </div>
  )
}

function SectionSeparator() {
  return (
    <div className="section-separator" aria-hidden="true">
      <img src={separatorMark} alt="" width="7" height="7" />
    </div>
  )
}

function ArrowLink({ to, children }: { to: string; children: string }) {
  return (
    <Link className="home-arrow-link" to={to}>
      {children}<img src={doubleChevron} alt="" width="20" height="17" />
    </Link>
  )
}

function HomeHero() {
  const [current, setCurrent] = useState(0)
  const last = heroSlides.length - 1
  return (
    <section className="home-hero" aria-roledescription="carrusel" aria-label="Fotos de El Arrecife">
      <h1 className="visually-hidden">El Arrecife de Mamafé, cocina peruana y sabores del mar en Comas</h1>
      <div className="home-hero-track" style={{ transform: `translateX(-${current * 100}%)` }}>
        {heroSlides.map(({ src, alt }, index) => (
          <div className="home-hero-slide" key={src} aria-roledescription="diapositiva"
            aria-label={`${index + 1} de ${heroSlides.length}`} aria-hidden={index !== current}>
            <div className="home-hero-backdrop" style={{ backgroundImage: `url(${src})` }} aria-hidden="true" />
            <img className="home-hero-image" src={src} alt={alt} width="1200" height="1600"
              {...(index === 0 ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} />
          </div>
        ))}
      </div>
      <button type="button" className="home-hero-arrow home-hero-prev" aria-label="Diapositiva anterior"
        disabled={current === 0} onClick={() => setCurrent((value) => Math.max(0, value - 1))}>
        <img src={chevronLeft} alt="" width="45" height="82" />
      </button>
      <button type="button" className="home-hero-arrow home-hero-next" aria-label="Siguiente diapositiva"
        disabled={current === last} onClick={() => setCurrent((value) => Math.min(last, value + 1))}>
        <img src={chevronRight} alt="" width="45" height="82" />
      </button>
      <div className="home-hero-dots">
        {heroSlides.map(({ src }, index) => (
          <button type="button" key={src} className="home-hero-dot" aria-label={`Ir a la diapositiva ${index + 1}`}
            aria-current={index === current} onClick={() => setCurrent(index)} />
        ))}
      </div>
    </section>
  )
}

export default function HomePage() {
  return (
    <div className="home-page">
      <EventPopup />
      <HomeHero />

      <section className="home-intro" aria-labelledby="home-intro-title">
        <div className="home-intro-inner">
          <div className="home-intro-copy">
            <h2 className="home-title" id="home-intro-title">Sabores del mar</h2>
            <div className="home-intro-text">
              <p>Cocina peruana con el sabor del mar, para compartir en Comas.</p>
              <p>Cebiches, jaleas, arroces y los clásicos criollos de nuestra carta. Algo para cada antojo.</p>
            </div>
          </div>
          <PhotoSlot label="Foto del ambiente o de los comensales" className="photo-slot-portrait" />
        </div>
      </section>

      <section className="home-band home-menu" aria-labelledby="home-menu-title">
        <SectionSeparator />
        <div className="home-split">
          <PhotoSlot label="Foto de un plato de la carta" className="photo-slot-square" />
          <div className="home-presentation">
            <h2 className="home-title" id="home-menu-title">La carta</h2>
            <p className="home-copy">Platos del mar, cocina peruana, piqueos para compartir y bebidas para brindar.</p>
            <ul className="home-link-list">
              {menuLinks.map(({ to, label }) => <li key={to}><ArrowLink to={to}>{label}</ArrowLink></li>)}
            </ul>
          </div>
        </div>
        <SectionSeparator />
      </section>

      <section className="home-band home-location" aria-labelledby="home-location-title">
        <div className="home-split home-split-reverse">
          <div className="home-presentation">
            <h2 className="home-title" id="home-location-title">Nuestro local</h2>
            <p className="home-copy">Te esperamos en Comas para comer en el local, recoger tu pedido o reservar una mesa.</p>
            <ul className="home-contact-list">
              <li>
                <img src={locationIcon} alt="" width="20" height="20" />
                <a href={restaurantMapsUrl} target="_blank" rel="noreferrer">{restaurantAddress}</a>
              </li>
            </ul>
            <SectionSeparator />
            <ul className="home-link-list">
              <li><ArrowLink to="/reservas">Reservar una mesa</ArrowLink></li>
              <li><ArrowLink to="/pedidos">Hacer un pedido</ArrowLink></li>
            </ul>
          </div>
          <PhotoSlot label="Foto de la fachada o del salón" className="photo-slot-portrait" />
        </div>
      </section>
    </div>
  )
}
