// Cuentas del equipo: tipos de cuenta, estado de acceso y validación del registro.
// Los permisos reales los aplica la base de datos (202612170001_staff_accounts.sql); esto
// solo decide qué muestra el panel.
import { hasAdminRole } from '../context/adminAccess.ts'

export type StaffRole = 'manager' | 'staff'
export type StaffStatus = 'pending' | 'approved' | 'rejected' | 'disabled'

export const staffRoleLabels: Record<StaffRole, string> = { manager: 'Gerente', staff: 'Trabajador' }

export const staffRoleDescriptions: Record<StaffRole, string> = {
  manager: 'Edita la carta y los precios, y aprueba las cuentas del equipo.',
  staff: 'Atiende pedidos y reservas y publica eventos y promociones. Puede marcar platos como agotados, pero no cambia precios.',
}

export const staffStatusLabels: Record<StaffStatus, string> = {
  pending: 'Pendiente',
  approved: 'Activa',
  rejected: 'Rechazada',
  disabled: 'Desactivada',
}

/** Acceso de la sesión actual, según current_staff_access(). */
export type StaffAccess =
  | { status: 'approved'; role: StaffRole; fullName: string }
  | { status: 'pending' | 'rejected' | 'disabled' | 'none'; role: null; fullName: string }

const isRole = (value: unknown): value is StaffRole => value === 'manager' || value === 'staff'

/**
 * Convierte la respuesta de current_staff_access(). Si la función no existe todavía en el
 * proyecto (migración sin aplicar), una cuenta con app_metadata.role = 'admin' sigue
 * entrando como gerente, igual que antes de esta función.
 */
export function resolveStaffAccess(
  result: { ok: true; data: unknown } | { ok: false },
  user: { email?: string | null; app_metadata?: Record<string, unknown> } | null | undefined,
): StaffAccess {
  if (!result.ok) {
    return hasAdminRole(user)
      ? { status: 'approved', role: 'manager', fullName: user?.email ?? '' }
      : { status: 'none', role: null, fullName: '' }
  }
  const row = (typeof result.data === 'object' && result.data !== null ? result.data : {}) as Record<string, unknown>
  const fullName = typeof row.full_name === 'string' ? row.full_name : ''
  if (row.status === 'approved' && isRole(row.role)) return { status: 'approved', role: row.role, fullName }
  const status = row.status === 'pending' || row.status === 'rejected' || row.status === 'disabled' ? row.status : 'none'
  return { status, role: null, fullName }
}

export const staffAccessMessages: Record<Exclude<StaffAccess['status'], 'approved'>, string> = {
  pending: 'Tu cuenta está pendiente de aprobación. El gerente debe aceptarla en la sección «Equipo» antes de que puedas entrar.',
  rejected: 'El gerente no aprobó esta cuenta. Si crees que es un error, habla con él.',
  disabled: 'Esta cuenta fue desactivada por el gerente. Habla con él si necesitas volver a entrar.',
  none: 'Esta cuenta no forma parte del equipo del restaurante.',
}

// Registro --------------------------------------------------------------------------------

export interface StaffSignupValues {
  fullName: string
  phone: string
  email: string
  password: string
  confirmPassword: string
  requestedRole: StaffRole | ''
}

export type StaffSignupErrors = Partial<Record<keyof StaffSignupValues, string>>

export const staffPasswordMinLength = 8
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function validateStaffPassword(password: string): string | undefined {
  if (!password) return 'Escribe una contraseña.'
  if (password.length < staffPasswordMinLength) return `La contraseña debe tener al menos ${staffPasswordMinLength} caracteres.`
  if (password.length > 72) return 'La contraseña puede tener como máximo 72 caracteres.'
  if (!/[a-záéíóúñ]/i.test(password) || !/\d/.test(password)) return 'La contraseña debe combinar letras y números.'
  return undefined
}

export function validateStaffEmail(email: string): string | undefined {
  const value = email.trim()
  if (!value) return 'Escribe tu correo electrónico.'
  if (value.length > 320 || !emailPattern.test(value)) return 'Escribe un correo válido, por ejemplo nombre@correo.com.'
  return undefined
}

export function validateStaffSignup(values: StaffSignupValues): StaffSignupErrors {
  const errors: StaffSignupErrors = {}
  const name = values.fullName.trim()
  if (name.length < 3) errors.fullName = 'Escribe tu nombre y apellido.'
  else if (name.length > 120) errors.fullName = 'El nombre puede tener como máximo 120 caracteres.'
  const digits = values.phone.replace(/\D/g, '')
  if (!values.phone.trim()) errors.phone = 'Escribe un teléfono de contacto.'
  else if (!/^[\d\s+()-]+$/.test(values.phone.trim()) || digits.length < 7 || digits.length > 15) errors.phone = 'Escribe un teléfono válido (de 7 a 15 dígitos).'
  errors.email = validateStaffEmail(values.email)
  errors.password = validateStaffPassword(values.password)
  if (!values.confirmPassword) errors.confirmPassword = 'Repite la contraseña.'
  else if (values.confirmPassword !== values.password) errors.confirmPassword = 'Las contraseñas no coinciden.'
  if (!values.requestedRole) errors.requestedRole = 'Elige el tipo de cuenta.'
  for (const key of Object.keys(errors) as (keyof StaffSignupValues)[]) if (!errors[key]) delete errors[key]
  return errors
}

// Equipo (sección del gerente) ----------------------------------------------------------

export interface StaffMember {
  userId: string
  email: string
  fullName: string
  phone: string
  requestedRole: StaffRole
  role: StaffRole | null
  status: StaffStatus
  createdAt: string
  reviewedAt: string | null
}

export function mapRemoteStaff(rows: unknown): StaffMember[] {
  if (!Array.isArray(rows)) return []
  return rows.flatMap((row) => {
    const r = row as Record<string, unknown>
    if (typeof r.user_id !== 'string' || typeof r.full_name !== 'string') return []
    const status = r.status === 'approved' || r.status === 'rejected' || r.status === 'disabled' ? r.status : 'pending'
    return [{
      userId: r.user_id,
      email: typeof r.email === 'string' ? r.email : '',
      fullName: r.full_name,
      phone: typeof r.phone === 'string' ? r.phone : '',
      requestedRole: isRole(r.requested_role) ? r.requested_role : 'staff',
      role: isRole(r.role) ? r.role : null,
      status,
      createdAt: typeof r.created_at === 'string' ? r.created_at : '',
      reviewedAt: typeof r.reviewed_at === 'string' ? r.reviewed_at : null,
    }]
  })
}

/** Solicitudes pendientes (más antiguas primero), equipo activo y cuentas sin acceso. */
export function groupStaff(members: readonly StaffMember[]) {
  const byName = (a: StaffMember, b: StaffMember) => a.fullName.localeCompare(b.fullName, 'es')
  return {
    pending: members.filter((m) => m.status === 'pending').sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    active: members.filter((m) => m.status === 'approved').sort((a, b) => (a.role === b.role ? byName(a, b) : a.role === 'manager' ? -1 : 1)),
    inactive: members.filter((m) => m.status === 'rejected' || m.status === 'disabled').sort(byName),
  }
}
