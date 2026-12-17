import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import { supabase } from '../config/supabaseClient'
import { fetchCurrentStaffAccess } from '../data/remote/staffRemote'
import { resolveStaffAccess, type StaffAccess, type StaffRole } from '../data/staff'
import { AuthContext, type AuthContextValue } from './AuthContext'

/** Pregunta al servicio si la cuenta está aprobada y con qué tipo de cuenta. */
async function loadAccess(client: SupabaseClient, user: User | null): Promise<StaffAccess> {
  return resolveStaffAccess(await fetchCurrentStaffAccess(client), user)
}

function authErrorCode(error: unknown) {
  const value = error as { code?: unknown; status?: unknown; message?: unknown }
  return {
    code: typeof value.code === 'string' ? value.code : '',
    status: typeof value.status === 'number' ? value.status : 0,
    message: typeof value.message === 'string' ? value.message : '',
  }
}

const redirectTo = (path: string) => (typeof window === 'undefined' ? undefined : `${window.location.origin}${path}`)

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<StaffRole | null>(null)
  const [staffName, setStaffName] = useState('')
  const [userId, setUserId] = useState('')
  const [isLoading, setIsLoading] = useState(Boolean(supabase))

  const applyAccess = useCallback((access: StaffAccess | null, id?: string) => {
    const approved = access?.status === 'approved'
    setRole(approved ? access.role : null)
    setStaffName(approved ? access.fullName : '')
    if (!approved) setUserId('')
    else if (id !== undefined) setUserId(id)
  }, [])

  useEffect(() => {
    const client = supabase
    if (!client) return

    let active = true
    // Solo el cierre de sesión cambia el estado aquí: el inicio de sesión lo resuelve signIn
    // (no se deben esperar llamadas a Supabase dentro de este aviso).
    const { data: { subscription } } = client.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' && active) {
        applyAccess(null)
        setIsLoading(false)
      }
    })

    void client.auth.getSession().then(async ({ data, error }) => {
      if (!active) return
      if (error || !data.session) {
        applyAccess(null)
        setIsLoading(false)
        return
      }
      const { data: userData, error: userError } = await client.auth.getUser(data.session.access_token)
      const access = userError ? null : await loadAccess(client, userData.user)
      if (!active) return
      applyAccess(access, userData.user?.id ?? '')
      setIsLoading(false)
      if (access?.status !== 'approved') await client.auth.signOut()
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [applyAccess])

  // Si el gerente cambia el tipo de cuenta o la desactiva, se nota al volver a la pestaña.
  useEffect(() => {
    const client = supabase
    if (!client || !role) return
    const recheck = async () => {
      const result = await fetchCurrentStaffAccess(client)
      if (!result.ok) return // Sin conexión: se mantiene la sesión; la base de datos sigue protegiendo los datos.
      const access = resolveStaffAccess(result, null)
      applyAccess(access)
      if (access.status !== 'approved') await client.auth.signOut()
    }
    const onFocus = () => { void recheck() }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [role, applyAccess])

  const signIn = useCallback<AuthContextValue['signIn']>(async (email, password) => {
    if (!supabase) return 'unconfigured'

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      const { code, status } = authErrorCode(error)
      if (code === 'email_not_confirmed') return 'unconfirmed'
      return code === 'invalid_credentials' || [400, 401, 422].includes(status) ? 'invalid' : 'error'
    }
    if (!data.user) return 'error'
    const access = await loadAccess(supabase, data.user)
    if (access.status !== 'approved') {
      await supabase.auth.signOut()
      applyAccess(null)
      return access.status === 'none' ? 'not-admin' : access.status
    }

    applyAccess(access, data.user.id)
    return 'signed-in'
  }, [applyAccess])

  const signUp = useCallback<AuthContextValue['signUp']>(async (values) => {
    if (!supabase) return { ok: false, reason: 'unconfigured' }
    const { data, error } = await supabase.auth.signUp({
      email: values.email.trim(),
      password: values.password,
      options: {
        // Solo datos de la solicitud: el acceso lo da el gerente, no estos valores.
        data: { full_name: values.fullName.trim(), phone: values.phone.trim(), requested_role: values.requestedRole },
        emailRedirectTo: redirectTo('/admin/login'),
      },
    })
    if (error) {
      const { code, status } = authErrorCode(error)
      if (code === 'user_already_exists' || code === 'email_exists') return { ok: false, reason: 'exists' }
      if (code === 'weak_password') return { ok: false, reason: 'weak-password' }
      if (code === 'signup_disabled' || code === 'email_provider_disabled') return { ok: false, reason: 'signup-disabled' }
      if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || status === 429) return { ok: false, reason: 'rate-limit' }
      return { ok: false, reason: 'error' }
    }
    // Si el proyecto no pide confirmar el correo, Supabase abre sesión: se cierra, porque la
    // cuenta aún debe aprobarla el gerente.
    if (data.session) await supabase.auth.signOut()
    return { ok: true, needsConfirmation: !data.session }
  }, [])

  const requestPasswordReset = useCallback<AuthContextValue['requestPasswordReset']>(async (email) => {
    if (!supabase) return 'unconfigured'
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirectTo('/admin/nueva-contrasena') })
    if (!error) return 'sent'
    const { code, status } = authErrorCode(error)
    return code === 'over_email_send_rate_limit' || status === 429 ? 'rate-limit' : 'error'
  }, [])

  const signOut = useCallback(async () => {
    applyAccess(null)
    if (supabase) await supabase.auth.signOut()
  }, [applyAccess])

  const value = useMemo<AuthContextValue>(() => ({
    isAuthenticated: role !== null, isLoading, role, staffName, userId, signIn, signUp, requestPasswordReset, signOut,
  }), [role, isLoading, staffName, userId, signIn, signUp, requestPasswordReset, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
