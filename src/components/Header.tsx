import { Link, NavLink } from 'react-router'
import { useCart } from '../hooks/useCart'
import MenuIcon from './MenuIcon'
import separatorMark from '../assets/icons/separator-mark.svg'
import logo from '../assets/images/logo/logo-160.png'

const navigation = [
  { to: '/', label: 'Inicio' },
  { to: '/carta', label: 'Carta' },
  { to: '/promociones', label: 'Promociones' },
  { to: '/eventos', label: 'Eventos' },
  { to: '/pedidos', label: 'Pedidos' },
]

function Header({ onOpenCart, cartOpen }: { onOpenCart: () => void; cartOpen: boolean }) {
  const { items } = useCart()
  const quantity = items.reduce((count, item) => count + item.quantity, 0)
  return (
    <header className="site-header">
      <div className="header-content">
        <div className="header-brand">
          <Link className="header-logo" to="/">
            <img src={logo} alt="El Arrecife de Mamafé, inicio" width="160" height="160" />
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
          aria-label={quantity > 0 ? `Tus platos, ${quantity} unidades` : 'Tus platos'}
          title="Ver Tus platos">
          <MenuIcon name="plate" />
          <span className="cart-trigger-label">Tus platos</span>
          {quantity > 0 && <span key={quantity} className="cart-trigger-count cart-trigger-count--pop" aria-hidden="true">{quantity}</span>}
        </button>
      </div>
    </header>
  )
}

export default Header
