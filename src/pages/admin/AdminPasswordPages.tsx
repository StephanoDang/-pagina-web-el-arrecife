import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { supabase } from '../../config/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import { takeAuthRedirect } from '../../context/authRedirect'
import { staffPasswordMinLength, validateStaffEmail, validateStaffPassword } from '../../data/staff'
import './AdminLayout.css'

function PasswordCard({ titleId, title, children }: { titleId: string; title: string; children: ReactNode }) {
  return (
    <main className="admin-login-page">
      <section className="admin-login-card" aria-labelledby={titleId}>
        <span className="admin-brand-mark" aria-hidden="true">A</span>
        <p className="admin-eyebrow">EL ARRECIFE · CUENTA</p>
        <h1 id={titleId}>{title}</h1>
        {children}
        <Link className="admin-login-back" to="/admin/login">Volver al inicio de sesión</Link>
      </section>
    </main>
  )
}

/** /admin/recuperar — pide el correo y envía el enlace para elegir otra contraseña. */
export function AdminPasswordResetPage() {
  const { requestPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const invalid = validateStaffEmail(email)
    setError(invalid ?? '')
    if (invalid || sending) return
    setSending(true)
    const result = await requestPasswordReset(email)
    setSending(false)
    if (result === 'sent') setSent(true)
    else if (result === 'rate-limit') setError('Se pidieron demasiados correos en poco tiempo. Espera unos minutos y vuelve a intentarlo.')
    else if (result === 'unconfigured') setError('El acceso administrativo no está configurado. Contacta al responsable del sistema.')
    else setError('No fue posible enviar el correo. Revisa tu conexión e inténtalo de nuevo.')
  }

  return (
    <PasswordCard titleId="admin-reset-title" title="Recuperar contraseña">
      {sent ? (
        <p role="status">Si <strong>{email.trim()}</strong> tiene una cuenta, te llegará un correo con un enlace para elegir una nueva contraseña. Revisa también la carpeta de spam.</p>
      ) : (
        <>
          <p>Escribe el correo de tu cuenta y te enviaremos un enlace para elegir una nueva contraseña.</p>
          <form className="admin-login-form" onSubmit={(event) => { void handleSubmit(event) }} noValidate>
            <label htmlFor="admin-reset-email">Correo electrónico</label>
            <input id="admin-reset-email" type="email" autoComplete="email" value={email} aria-invalid={Boolean(error)} aria-describedby={error ? 'admin-reset-error' : undefined} onChange={(e) => { setEmail(e.target.value); setError('') }} />
            {error && <p className="admin-login-error" id="admin-reset-error" role="alert">{error}</p>}
            <button className="admin-login-submit" type="submit" disabled={sending}>{sending ? 'Enviando…' : 'Enviar enlace'}</button>
          </form>
        </>
      )}
    </PasswordCard>
  )
}

type RecoveryState = 'checking' | 'ready' | 'invalid' | 'done'

/** /admin/nueva-contrasena — destino del enlace del correo de recuperación. */
export function AdminNewPasswordPage() {
  const [state, setState] = useState<RecoveryState>('checking')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const client = supabase
    const redirect = takeAuthRedirect()
    let active = true
    const finish = (next: RecoveryState) => { if (active) setState(next) }
    if (!client || !redirect || redirect.errorCode || redirect.type !== 'recovery' || !redirect.refreshToken) {
      queueMicrotask(() => finish('invalid'))
    } else {
      void client.auth.setSession({ access_token: redirect.accessToken, refresh_token: redirect.refreshToken })
        .then(({ error: sessionError }) => finish(sessionError ? 'invalid' : 'ready'))
    }
    return () => { active = false }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const client = supabase
    if (!client || saving) return
    const invalid = validateStaffPassword(password) ?? (password !== confirm ? 'Las contraseñas no coinciden.' : undefined)
    setError(invalid ?? '')
    if (invalid) return
    setSaving(true)
    const { error: updateError } = await client.auth.updateUser({ password })
    if (updateError) {
      setSaving(false)
      const code = (updateError as { code?: string }).code
      setError(code === 'same_password' ? 'La nueva contraseña debe ser distinta de la anterior.'
        : code === 'weak_password' ? 'El servicio rechazó la contraseña por ser poco segura. Elige otra.'
          : 'No fue posible guardar la contraseña. Pide un enlace nuevo e inténtalo otra vez.')
      return
    }
    // Se cierra la sesión del enlace: la persona entra normalmente y se comprueba su acceso.
    await client.auth.signOut()
    setSaving(false)
    setState('done')
  }

  return (
    <PasswordCard titleId="admin-new-password-title" title="Nueva contraseña">
      {state === 'checking' && <p role="status">Comprobando el enlace…</p>}
      {state === 'invalid' && <p role="alert">El enlace no es válido o ya venció. <Link to="/admin/recuperar">Pide uno nuevo</Link>.</p>}
      {state === 'done' && <p role="status">Tu contraseña se cambió. Ya puedes iniciar sesión con ella.</p>}
      {state === 'ready' && (
        <form className="admin-login-form" onSubmit={(event) => { void handleSubmit(event) }} noValidate>
          <label htmlFor="admin-new-password">Nueva contraseña</label>
          <input id="admin-new-password" type="password" autoComplete="new-password" maxLength={72} value={password} aria-describedby="admin-new-password-hint" onChange={(e) => { setPassword(e.target.value); setError('') }} />
          <p className="admin-field-hint" id="admin-new-password-hint">Al menos {staffPasswordMinLength} caracteres, con letras y números.</p>
          <label htmlFor="admin-new-password-confirm">Repite la contraseña</label>
          <input id="admin-new-password-confirm" type="password" autoComplete="new-password" maxLength={72} value={confirm} onChange={(e) => { setConfirm(e.target.value); setError('') }} />
          {error && <p className="admin-login-error" role="alert">{error}</p>}
          <button className="admin-login-submit" type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Guardar contraseña'}</button>
        </form>
      )}
    </PasswordCard>
  )
}
