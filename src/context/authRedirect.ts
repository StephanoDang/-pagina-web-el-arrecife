// Enlaces de los correos de Supabase (confirmar cuenta, recuperar contraseña): llegan con
// los datos en el fragmento de la URL (#access_token=…&type=recovery o #error=…).

export interface AuthRedirect {
  type: string
  accessToken: string
  refreshToken: string
  errorCode: string
}

export function parseAuthRedirect(hash: string): AuthRedirect | null {
  const params = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash)
  const errorCode = params.get('error_code') ?? params.get('error') ?? ''
  const accessToken = params.get('access_token') ?? ''
  if (!errorCode && !accessToken) return null
  return { type: params.get('type') ?? '', accessToken, refreshToken: params.get('refresh_token') ?? '', errorCode }
}

/** Quita el fragmento de la barra de direcciones para no dejar el token a la vista. */
export function clearAuthRedirect() {
  if (typeof window === 'undefined' || !window.location.hash) return
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
}

let taken: AuthRedirect | null = null

/**
 * Lee el enlace una sola vez y lo quita de la barra de direcciones. Las lecturas siguientes
 * (por ejemplo, si React vuelve a montar la página) devuelven el mismo resultado.
 */
export function takeAuthRedirect(): AuthRedirect | null {
  if (typeof window === 'undefined') return null
  const current = parseAuthRedirect(window.location.hash)
  if (current) {
    taken = current
    clearAuthRedirect()
  }
  return taken
}
