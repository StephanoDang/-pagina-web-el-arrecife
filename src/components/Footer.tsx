import { Link } from 'react-router'
import arrowUp from '../assets/icons/arrow-up.svg'
import instagramIcon from '../assets/icons/instagram.png'
import facebookIcon from '../assets/icons/facebook.png'
import locationIcon from '../assets/icons/location.svg'
import logo from '../assets/images/logo/logo-160.png'
import { restaurantAddress, restaurantMapsUrl, socialLinks } from '../data/restaurant'

/** Contenedor de la app en index.html: «Volver arriba» salta a él. */
const appRootId = 'root'

const siteLinks = [
  { to: '/', label: 'Inicio' },
  { to: '/carta', label: 'La carta' },
  { to: '/pedidos', label: 'Pedidos' },
  { to: '/promociones', label: 'Promociones' },
  { to: '/eventos', label: 'Eventos' },
  { to: '/reservas', label: 'Reservas' },
]

function Footer() {
  return (
    <footer className="site-footer">
      <a className="footer-go-up" href={`#${appRootId}`} aria-label="Volver arriba">
        <img src={arrowUp} alt="" width="30" height="30" />
      </a>
      <div className="footer-top">
        <div className="header-brand">
          <Link className="footer-logo" to="/">
            <img src={logo} alt="El Arrecife de Mamafé" width="72" height="72" />
          </Link>
          <span className="header-badge">Comas</span>
        </div>
        <ul className="footer-social" aria-label="Redes sociales">
          <li>
            <a href={socialLinks.instagram} target="_blank" rel="noreferrer" aria-label="Instagram de El Arrecife (abre en otra pestaña)">
              <img src={instagramIcon} alt="" width="30" height="30" />
            </a>
          </li>
          <li>
            <a href={socialLinks.facebook} target="_blank" rel="noreferrer" aria-label="Facebook de El Arrecife (abre en otra pestaña)">
              <img src={facebookIcon} alt="" width="30" height="30" />
            </a>
          </li>
        </ul>
      </div>
      <div className="footer-columns">
        <section aria-labelledby="footer-visit">
          <h2 className="footer-title" id="footer-visit">Visítanos</h2>
          <address className="footer-list footer-address">
            <img src={locationIcon} alt="" width="20" height="20" />
            <a href={restaurantMapsUrl} target="_blank" rel="noreferrer">{restaurantAddress}</a>
          </address>
        </section>
        <nav aria-labelledby="footer-site">
          <h2 className="footer-title" id="footer-site">El Arrecife</h2>
          <ul className="footer-list">
            {siteLinks.map(({ to, label }) => <li key={to}><Link to={to}>{label}</Link></li>)}
          </ul>
        </nav>
        <section aria-labelledby="footer-follow">
          <h2 className="footer-title" id="footer-follow">Síguenos</h2>
          <ul className="footer-list">
            <li><a href={socialLinks.instagram} target="_blank" rel="noreferrer">Instagram</a></li>
            <li><a href={socialLinks.facebook} target="_blank" rel="noreferrer">Facebook</a></li>
          </ul>
        </section>
      </div>
      <p className="footer-bottom">
        <small>© {new Date().getFullYear()} El Arrecife de Mamafé. Todos los derechos reservados.</small>
      </p>
    </footer>
  )
}

export default Footer
