import { Link, NavLink } from 'react-router'
import { useCart } from '../hooks/useCart'
import MenuIcon from './MenuIcon'
import separatorMark from '../assets/icons/separator-mark.svg'

const navigation = [
  { to: '/', label: 'Inicio' },
  { to: '/carta', label: 'Carta' },
  { to: '/pedidos', label: 'Pedidos' },
  { to: '/eventos', label: 'Eventos' },
]

function Header({ onOpenCart, cartOpen }: { onOpenCart: () => void; cartOpen: boolean }) {
  const { items } = useCart()
  const quantity = items.reduce((count, item) => count + item.quantity, 0)
  return (
    <header className="site-header">
      <div className="header-content">
        <div className="header-brand">
          <Link className="wordmark" to="/">
            <span className="wordmark-name">El Arrecife</span>{' '}
            <span className="wordmark-description">de Mamafé</span>
          </Link>
          <span className="header-badge">Comas</span>
        </div>
        <nav aria-label="Navegación principal">
          <ul className="nav-list">
            {navigation.map(({ to, label }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) => isActive ? 'nav-link nav-link-active' : 'nav-link'}
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <NavLink to="/reservas" className={({ isActive }) => isActive ? 'header-cta header-cta-active' : 'header-cta'}>
          Reservar<img src={separatorMark} alt="" width="20" height="20" />
        </NavLink>
        <button type="button" className="cart-trigger" onClick={onOpenCart}
          aria-haspopup="dialog" aria-controls="cart-drawer" aria-expanded={cartOpen}
          aria-label={quantity > 0 ? `Carrito, ${quantity} unidades` : 'Carrito'}>
          <MenuIcon name="bag" />
          {quantity > 0 && <span className="cart-trigger-count" aria-hidden="true">{quantity}</span>}
        </button>
      </div>
    </header>
  )
}

export default Header
