import { Link, Route, Routes, useLocation } from 'react-router'
import { useEffect, useState } from 'react'
import CartDrawer from './components/CartDrawer'
import Footer from './components/Footer'
import Header from './components/Header'
import HomePage from './pages/HomePage'
import MenuIcon from './components/MenuIcon'
import PageLoader from './components/PageLoader'
import WhatsAppButton from './components/WhatsAppButton'
import RequireAdmin from './pages/admin/RequireAdmin'
import { preloadWhenIdle } from './lazyPage'
import { AdminLayout, AdminLoginPage, AdminNewPasswordPage, AdminPasswordResetPage, AdminSection, AdminSignupPage, EventsPage, MenuPage, OrderPage, PromotionsPage, publicPages, ReservationPage } from './pages/lazyPages'
import './App.css'

const mainContentId = 'contenido'

function PlaceholderPage({ title, description }: { title: string; description?: string }) {
  return (
    <section className="placeholder">
      <div className="placeholder-symbol" aria-hidden="true"><MenuIcon name="bowl" /></div>
      <p className="placeholder-eyebrow">El Arrecife de Mamafé</p>
      <h1>{title}</h1>
      <p className="placeholder-description">{description ?? 'Esta sección estará disponible pronto. Mientras tanto, descubre todo lo que tenemos en nuestra carta.'}</p>
      <Link className="site-primary-link" to="/carta">Explorar la carta<MenuIcon name="arrow" /></Link>
    </section>
  )
}

function App() {
  const { pathname } = useLocation()
  return (
    <PageLoader resetKey={pathname}>
      <Routes>
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/registro" element={<AdminSignupPage />} />
        <Route path="/admin/recuperar" element={<AdminPasswordResetPage />} />
        <Route path="/admin/nueva-contrasena" element={<AdminNewPasswordPage />} />
        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminSection section="inicio" />} />
            <Route path="pedidos" element={<AdminSection section="pedidos" />} />
            <Route path="reservas" element={<AdminSection section="reservas" />} />
            <Route path="carta" element={<AdminSection section="carta" />} />
            <Route path="eventos" element={<AdminSection section="eventos" />} />
            <Route path="promociones" element={<AdminSection section="promociones" />} />
            <Route path="equipo" element={<AdminSection section="equipo" />} />
            <Route path="*" element={<AdminSection section="no-encontrado" />} />
          </Route>
        </Route>
        <Route path="*" element={<PublicSite />} />
      </Routes>
    </PageLoader>
  )
}

function PublicSite() {
  const [cartOpen, setCartOpen] = useState(false)
  const { pathname } = useLocation()
  // El público no visita el panel: solo se adelantan sus propias páginas.
  useEffect(() => preloadWhenIdle(publicPages), [])
  return (
    <div className="site-shell">
      <a className="skip-link" href={`#${mainContentId}`}>Ir al contenido</a>
      <Header onOpenCart={() => setCartOpen(true)} cartOpen={cartOpen} />
      <main id={mainContentId} className="site-main" tabIndex={-1}>
        <PageLoader resetKey={pathname}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/carta" element={<MenuPage />} />
            <Route path="/pedidos" element={<OrderPage />} />
            <Route path="/reservas" element={<ReservationPage />} />
            <Route path="/eventos" element={<EventsPage />} />
            <Route path="/promociones" element={<PromotionsPage />} />
            <Route path="*" element={<PlaceholderPage title="Página no encontrada" description="No encontramos esta página. Revisa el enlace o vuelve a explorar nuestra carta." />} />
          </Routes>
        </PageLoader>
      </main>
      <Footer />
      <WhatsAppButton />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  )
}

export default App
