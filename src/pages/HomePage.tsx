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
import comensalesFamilia from '../assets/images/portada/comensales-familia.jpg'
import comensalesMesa from '../assets/images/portada/comensales-mesa-redonda.jpg'
import comensalesGrupo from '../assets/images/portada/comensales-grupo.jpg'
import fachada from '../assets/images/portada/fachada.jpg'
import platoSeco from '../assets/images/portada/plato-seco.jpg'
import platoArroz from '../assets/images/portada/plato-arroz-con-mariscos.jpg'
import platoGuiso from '../assets/images/portada/plato-guiso-con-frejoles.jpg'
import platoCausa from '../assets/images/portada/plato-causa-con-lomo.jpg'
import EventPopup from '../components/EventPopup'
import PhotoRotator, { type RotatorPhoto } from '../components/PhotoRotator'
import HomePromotions from '../components/HomePromotions'
import { restaurantAddress, restaurantMapEmbedUrl, restaurantMapsUrl } from '../data/restaurant'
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

const guestPhotos: RotatorPhoto[] = [
  { src: comensalesFamilia, alt: 'Familia sonriendo alrededor de una mesa larga con platos y jarras de chicha morada' },
  { src: comensalesMesa, alt: 'Cuatro amigos en una mesa redonda con chicharrón de pescado y chicha morada' },
  { src: comensalesGrupo, alt: 'Grupo grande celebrando en una mesa larga del salón, con el logo de El Arrecife en la pared' },
]

const dishPhotos: RotatorPhoto[] = [
  { src: platoArroz, alt: 'Arroz con mariscos cubierto de salsa blanca, queso rallado y conchas de abanico' },
  { src: platoSeco, alt: 'Plato criollo en salsa con sarza de cebolla, servido en una fuente azul' },
  { src: platoCausa, alt: 'Causa de papa amarilla con palta, coronada con lomo saltado' },
  { src: platoGuiso, alt: 'Guiso criollo con frejoles, arroz blanco y sarza de cebolla' },
]

const facadePhotos: RotatorPhoto[] = [
  { src: fachada, alt: 'Fachada de El Arrecife de Mamafé en Av. El Maestro Peruano 570, con su letrero iluminado y balcones' },
]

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
          <PhotoRotator photos={guestPhotos} label="Fotos de nuestros comensales" className="photo-frame-guests" intervalMs={10_000} />
        </div>
      </section>

      <HomePromotions />

      <section className="home-band home-menu" aria-labelledby="home-menu-title">
        <SectionSeparator />
        <div className="home-split">
          <PhotoRotator photos={dishPhotos} label="Fotos de platos de la carta" className="photo-slot-square" intervalMs={5_000} />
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
          <PhotoRotator photos={facadePhotos} label="Fachada del restaurante" className="photo-slot-portrait" />
        </div>
        <div className="home-map">
          {/* Se carga solo cuando la persona llega a esta sección. */}
          <iframe src={restaurantMapEmbedUrl} title={`Mapa de Google con la ubicación de El Arrecife: ${restaurantAddress}`}
            loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          <a className="home-arrow-link home-map-link" href={restaurantMapsUrl} target="_blank" rel="noreferrer">
            Abrir en Google Maps<span className="visually-hidden"> (se abre en una pestaña nueva)</span>
            <img src={doubleChevron} alt="" width="20" height="17" />
          </a>
        </div>
      </section>
    </div>
  )
}
