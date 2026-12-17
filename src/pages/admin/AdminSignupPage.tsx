import { useRef, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { useAuth } from '../../context/AuthContext'
import {
  staffPasswordMinLength,
  staffRoleDescriptions,
  staffRoleLabels,
  validateStaffSignup,
  type StaffRole,
  type StaffSignupErrors,
  type StaffSignupValues,
} from '../../data/staff'
import './AdminLayout.css'

const emptyValues: StaffSignupValues = { fullName: '', phone: '', email: '', password: '', confirmPassword: '', requestedRole: '' }
const fieldIds: Record<keyof StaffSignupValues, string> = {
  fullName: 'staff-name',
  phone: 'staff-phone',
  email: 'staff-email',
  password: 'staff-password',
  confirmPassword: 'staff-password-confirm',
  requestedRole: 'staff-role-staff',
}
const fieldOrder = Object.keys(fieldIds) as (keyof StaffSignupValues)[]
const roles: StaffRole[] = ['staff', 'manager']

const failureMessages = {
  exists: 'Ya existe una cuenta con este correo. Inicia sesión o recupera tu contraseña.',
  'weak-password': 'El servicio rechazó la contraseña por ser poco segura. Elige otra más larga y difícil de adivinar.',
  'rate-limit': 'Se enviaron demasiadas solicitudes en poco tiempo. Espera unos minutos y vuelve a intentarlo.',
  'signup-disabled': 'El registro de cuentas está desactivado en el servicio. Pide al gerente que lo active.',
  unconfigured: 'El acceso administrativo no está configurado. Contacta al responsable del sistema.',
  error: 'No fue posible crear la cuenta. Revisa tu conexión e inténtalo de nuevo.',
}

export default function AdminSignupPage() {
  const { isAuthenticated, signUp } = useAuth()
  const [values, setValues] = useState(emptyValues)
  const [errors, setErrors] = useState<StaffSignupErrors>({})
  const [showPasswords, setShowPasswords] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [failure, setFailure] = useState('')
  const [done, setDone] = useState<{ needsConfirmation: boolean; email: string } | null>(null)
  const failureRef = useRef<HTMLParagraphElement>(null)

  if (isAuthenticated) return <Navigate to="/admin" replace />

  function update<K extends keyof StaffSignupValues>(field: K, value: StaffSignupValues[K]) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setFailure('')
    const nextErrors = validateStaffSignup(values)
    setErrors(nextErrors)
    const firstError = fieldOrder.find((field) => nextErrors[field])
    if (firstError) {
      document.getElementById(fieldIds[firstError])?.focus()
      return
    }
    setSubmitting(true)
    const result = await signUp(values)
    setSubmitting(false)
    if (result.ok) {
      setDone({ needsConfirmation: result.needsConfirmation, email: values.email.trim() })
      return
    }
    setFailure(failureMessages[result.reason])
    queueMicrotask(() => failureRef.current?.focus())
  }

  const describe = (field: keyof StaffSignupValues, hint?: string) =>
    [errors[field] ? `${fieldIds[field]}-error` : '', hint ?? ''].filter(Boolean).join(' ') || undefined

  if (done) {
    return (
      <main className="admin-login-page">
        <section className="admin-login-card" aria-labelledby="staff-signup-done">
          <span className="admin-brand-mark" aria-hidden="true">A</span>
          <p className="admin-eyebrow">EL ARRECIFE · EQUIPO</p>
          <h1 id="staff-signup-done" tabIndex={-1}>Solicitud enviada</h1>
          {done.needsConfirmation
            ? <p>Te enviamos un correo a <strong>{done.email}</strong>. Abre el enlace para confirmar tu dirección.</p>
            : <p>Tu cuenta <strong>{done.email}</strong> quedó registrada.</p>}
          <p>Después, <strong>el gerente debe aprobar tu cuenta</strong> en la sección «Equipo» del panel. Hasta entonces no podrás entrar. Avísale que ya te registraste.</p>
          <Link className="admin-login-submit admin-login-link-button" to="/admin/login">Ir al inicio de sesión</Link>
        </section>
      </main>
    )
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card admin-signup-card" aria-labelledby="staff-signup-title">
        <span className="admin-brand-mark" aria-hidden="true">A</span>
        <p className="admin-eyebrow">EL ARRECIFE · EQUIPO</p>
        <h1 id="staff-signup-title">Crear cuenta</h1>
        <p>Regístrate para usar el panel del restaurante. El gerente revisará tu solicitud y decidirá el tipo de cuenta antes de que puedas entrar.</p>

        <form className="admin-login-form admin-signup-form" onSubmit={(event) => { void handleSubmit(event) }} noValidate>
          <label htmlFor="staff-name">Nombre y apellido</label>
          <input id="staff-name" autoComplete="name" maxLength={120} value={values.fullName} aria-invalid={Boolean(errors.fullName)} aria-describedby={describe('fullName')} onChange={(e) => update('fullName', e.target.value)} />
          {errors.fullName && <p className="admin-field-error" id="staff-name-error">{errors.fullName}</p>}

          <label htmlFor="staff-phone">Teléfono</label>
          <input id="staff-phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={25} placeholder="987 654 321" value={values.phone} aria-invalid={Boolean(errors.phone)} aria-describedby={describe('phone')} onChange={(e) => update('phone', e.target.value)} />
          {errors.phone && <p className="admin-field-error" id="staff-phone-error">{errors.phone}</p>}

          <label htmlFor="staff-email">Correo electrónico</label>
          <input id="staff-email" type="email" autoComplete="email" maxLength={320} value={values.email} aria-invalid={Boolean(errors.email)} aria-describedby={describe('email')} onChange={(e) => update('email', e.target.value)} />
          {errors.email && <p className="admin-field-error" id="staff-email-error">{errors.email}</p>}

          <label htmlFor="staff-password">Contraseña</label>
          <input id="staff-password" type={showPasswords ? 'text' : 'password'} autoComplete="new-password" maxLength={72} value={values.password} aria-invalid={Boolean(errors.password)} aria-describedby={describe('password', 'staff-password-hint')} onChange={(e) => update('password', e.target.value)} />
          <p className="admin-field-hint" id="staff-password-hint">Al menos {staffPasswordMinLength} caracteres, con letras y números.</p>
          {errors.password && <p className="admin-field-error" id="staff-password-error">{errors.password}</p>}

          <label htmlFor="staff-password-confirm">Repite la contraseña</label>
          <input id="staff-password-confirm" type={showPasswords ? 'text' : 'password'} autoComplete="new-password" maxLength={72} value={values.confirmPassword} aria-invalid={Boolean(errors.confirmPassword)} aria-describedby={describe('confirmPassword')} onChange={(e) => update('confirmPassword', e.target.value)} />
          {errors.confirmPassword && <p className="admin-field-error" id="staff-password-confirm-error">{errors.confirmPassword}</p>}

          <label className="admin-check">
            <input type="checkbox" checked={showPasswords} onChange={(e) => setShowPasswords(e.target.checked)} />
            Mostrar contraseñas
          </label>

          <fieldset className="admin-role-options" aria-describedby={errors.requestedRole ? 'staff-role-error' : undefined}>
            <legend>Tipo de cuenta</legend>
            {roles.map((role) => (
              <label key={role} className={`admin-role-option${values.requestedRole === role ? ' is-selected' : ''}`} htmlFor={`staff-role-${role}`}>
                <input id={`staff-role-${role}`} type="radio" name="requested-role" value={role} checked={values.requestedRole === role} onChange={() => update('requestedRole', role)} />
                <span>
                  <strong>{staffRoleLabels[role]}</strong>
                  <small>{staffRoleDescriptions[role]}</small>
                </span>
              </label>
            ))}
            {errors.requestedRole && <p className="admin-field-error" id="staff-role-error">{errors.requestedRole}</p>}
          </fieldset>

          {failure && <p className="admin-login-error" role="alert" tabIndex={-1} ref={failureRef}>{failure}</p>}
          <button className="admin-login-submit" type="submit" disabled={submitting}>{submitting ? 'Creando cuenta…' : 'Crear cuenta'}</button>
        </form>
        <p className="admin-login-alt">¿Ya tienes cuenta? <Link to="/admin/login">Inicia sesión</Link></p>
        <Link className="admin-login-back" to="/">Volver a la web pública</Link>
      </section>
    </main>
  )
}
