import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth, type SignInResult } from '../../context/AuthContext'
import { clearAuthRedirect, parseAuthRedirect } from '../../context/authRedirect'
import { staffAccessMessages } from '../../data/staff'
import './AdminLayout.css'

const signInMessages: Record<Exclude<SignInResult, 'signed-in'>, string> = {
  unconfigured: 'El acceso administrativo no está configurado. Contacta al responsable del sistema.',
  'not-admin': staffAccessMessages.none,
  pending: staffAccessMessages.pending,
  rejected: staffAccessMessages.rejected,
  disabled: staffAccessMessages.disabled,
  unconfirmed: 'Primero confirma tu correo: abre el enlace que te enviamos al crear la cuenta.',
  invalid: 'Correo o contraseña incorrectos.',
  error: 'No fue posible iniciar sesión. Inténtalo de nuevo.',
}

/** Aviso al volver del enlace de confirmación del correo (o si el enlace venció). */
function readRedirectNotice() {
  if (typeof window === 'undefined') return ''
  const redirect = parseAuthRedirect(window.location.hash)
  if (!redirect) return ''
  clearAuthRedirect()
  if (redirect.errorCode) return 'El enlace no es válido o ya venció. Inicia sesión o pide uno nuevo.'
  return redirect.type === 'signup' || redirect.type === 'email'
    ? 'Correo confirmado. Cuando el gerente apruebe tu cuenta podrás entrar con tu contraseña.'
    : ''
}

export default function AdminLoginPage() {
  const { isAuthenticated, isLoading, signIn } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [notice] = useState(readRedirectNotice)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const from = (location.state as { from?: string } | null)?.from
  const destination = from?.startsWith('/admin') && from !== '/admin/login' ? from : '/admin'

  if (isAuthenticated) return <Navigate to={destination} replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError('')
    setSubmitting(true)
    const result = await signIn(email.trim(), password)
    setSubmitting(false)
    if (result === 'signed-in') {
      navigate(destination, { replace: true })
      return
    }
    setError(signInMessages[result])
  }

  const busy = isLoading || submitting
  return (
    <main className="admin-login-page">
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <span className="admin-brand-mark" aria-hidden="true">A</span>
        <p className="admin-eyebrow">EL ARRECIFE · ADMINISTRACIÓN</p>
        <h1 id="admin-login-title">Acceso al panel</h1>
        <p>Ingresa con tu cuenta del equipo. Las cuentas nuevas deben ser aprobadas por el gerente.</p>
        {notice && <p className="admin-login-notice" role="status">{notice}</p>}
        <form className="admin-login-form" onSubmit={(event) => { void handleSubmit(event) }}>
          <label htmlFor="admin-email">Correo electrónico</label>
          <input id="admin-email" name="email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor="admin-password">Contraseña</label>
          <input id="admin-password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          <Link className="admin-login-forgot" to="/admin/recuperar">¿Olvidaste tu contraseña?</Link>
          {error && <p className="admin-login-error" role="alert">{error}</p>}
          <button className="admin-login-submit" type="submit" disabled={busy}>{busy ? 'Comprobando sesión…' : 'Entrar al panel'}</button>
        </form>
        <p className="admin-login-alt">¿Eres nuevo en el equipo? <Link to="/admin/registro">Crear cuenta</Link></p>
        <Link className="admin-login-back" to="/">Volver a la web pública</Link>
      </section>
    </main>
  )
}
