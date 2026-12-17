import { Link } from 'react-router'
import { useAuth } from '../../context/AuthContext'
import AdminDishManagementPage from './AdminDishManagementPage'
import AdminEventManagementPage from './AdminEventManagementPage'
import AdminOrderManagementPage from './AdminOrderManagementPage'
import AdminPromotionManagementPage from './AdminPromotionManagementPage'
import AdminReservationManagementPage from './AdminReservationManagementPage'
import AdminTeamPage from './AdminTeamPage'

const sectionContent = {
  inicio: {
    eyebrow: 'PANEL DE CONTROL',
    title: 'Todo el restaurante, desde un solo lugar.',
    description: 'Aquí podrás revisar la actividad y acceder rápidamente a los pedidos, las reservas, la carta, los eventos y las promociones.',
  },
  pedidos: {
    eyebrow: 'VENTAS',
    title: 'Pedidos',
    description: 'La gestión de pedidos se añadirá en los siguientes pasos del backoffice.',
  },
  reservas: {
    eyebrow: 'ATENCIÓN',
    title: 'Reservas',
    description: 'La gestión de reservas se añadirá en los siguientes pasos del backoffice.',
  },
  carta: {
    eyebrow: 'CONTENIDO',
    title: 'Carta',
    description: 'La administración de platos y categorías se añadirá en los siguientes pasos del backoffice.',
  },
  eventos: {
    eyebrow: 'CONTENIDO',
    title: 'Eventos',
    description: 'Afiches de eventos que se muestran al abrir la página de inicio.',
  },
  promociones: {
    eyebrow: 'CONTENIDO',
    title: 'Promociones',
    description: 'Promociones con imagen y precio que se muestran en la web.',
  },
  equipo: {
    eyebrow: 'GERENCIA',
    title: 'Equipo',
    description: 'Cuentas del equipo.',
  },
  'no-encontrado': {
    eyebrow: 'PÁGINA NO ENCONTRADA',
    title: 'No encontramos esta sección.',
    description: 'Usa la navegación del panel para volver a una sección disponible.',
  },
}

type AdminSectionKey = keyof typeof sectionContent

export default function AdminSection({ section }: { section: AdminSectionKey }) {
  const { role } = useAuth()
  if (section === 'carta') return <AdminDishManagementPage />
  if (section === 'pedidos') return <AdminOrderManagementPage />
  if (section === 'reservas') return <AdminReservationManagementPage />
  if (section === 'eventos') return <AdminEventManagementPage />
  if (section === 'promociones') return <AdminPromotionManagementPage />
  if (section === 'equipo') return <AdminTeamPage />

  const content = sectionContent[section]

  return (
    <section className="admin-overview" aria-labelledby="admin-section-title">
      <p className="admin-eyebrow">{content.eyebrow}</p>
      <h2 id="admin-section-title">{content.title}</h2>
      <p className="admin-section-description">{content.description}</p>
      {section === 'inicio' && (
        <div className="admin-quick-links" aria-label="Accesos rápidos">
          <Link to="/admin/pedidos"><span aria-hidden="true">↗</span> Revisar pedidos</Link>
          <Link to="/admin/reservas"><span aria-hidden="true">↗</span> Revisar reservas</Link>
          <Link to="/admin/carta"><span aria-hidden="true">↗</span> {role === 'manager' ? 'Administrar carta' : 'Marcar platos agotados'}</Link>
          <Link to="/admin/eventos"><span aria-hidden="true">↗</span> Publicar un evento</Link>
          <Link to="/admin/promociones"><span aria-hidden="true">↗</span> Publicar una promoción</Link>
          {role === 'manager' && <Link to="/admin/equipo"><span aria-hidden="true">↗</span> Revisar solicitudes del equipo</Link>}
        </div>
      )}
    </section>
  )
}
