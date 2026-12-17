import { lazyPage } from '../lazyPage'

// Solo la portada va en la descarga inicial; el resto de páginas se descarga aparte.
export const MenuPage = lazyPage(() => import('./MenuPage'))
export const OrderPage = lazyPage(() => import('./OrderPage'))
export const ReservationPage = lazyPage(() => import('./ReservationPage'))
export const EventsPage = lazyPage(() => import('./EventsPage'))
export const PromotionsPage = lazyPage(() => import('./PromotionsPage'))
export const AdminLayout = lazyPage(() => import('./admin/AdminLayout'))
export const AdminSection = lazyPage(() => import('./admin/AdminSection'))
export const AdminLoginPage = lazyPage(() => import('./admin/AdminLoginPage'))
export const AdminSignupPage = lazyPage(() => import('./admin/AdminSignupPage'))
export const AdminPasswordResetPage = lazyPage(() => import('./admin/AdminPasswordPages').then((m) => ({ default: m.AdminPasswordResetPage })))
export const AdminNewPasswordPage = lazyPage(() => import('./admin/AdminPasswordPages').then((m) => ({ default: m.AdminNewPasswordPage })))

/** Páginas públicas que se adelantan cuando el navegador queda libre. */
export const publicPages = [MenuPage, OrderPage, ReservationPage, EventsPage, PromotionsPage] as const

/**
 * Descarga la página de la dirección con la que se entra a la web antes del primer
 * render, para mostrarla directamente en lugar de «Cargando…».
 */
export function preloadPageFor(pathname: string): Promise<unknown> {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/carta') return MenuPage.preload()
  if (path === '/pedidos') return OrderPage.preload()
  if (path === '/reservas') return ReservationPage.preload()
  if (path === '/eventos') return EventsPage.preload()
  if (path === '/promociones') return PromotionsPage.preload()
  if (path === '/admin/login') return AdminLoginPage.preload()
  if (path === '/admin/registro') return AdminSignupPage.preload()
  if (path === '/admin/recuperar') return AdminPasswordResetPage.preload()
  if (path === '/admin/nueva-contrasena') return AdminNewPasswordPage.preload()
  if (path === '/admin' || path.startsWith('/admin/')) return Promise.all([AdminLayout.preload(), AdminSection.preload()])
  return Promise.resolve()
}
