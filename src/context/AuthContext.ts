import { createContext, useContext } from 'react'
import type { StaffRole, StaffSignupValues } from '../data/staff'

export type SignInResult =
  | 'signed-in' | 'invalid' | 'unconfirmed' | 'pending' | 'rejected' | 'disabled'
  | 'not-admin' | 'unconfigured' | 'error'

export type SignUpResult =
  | { ok: true; needsConfirmation: boolean }
  | { ok: false; reason: 'exists' | 'weak-password' | 'rate-limit' | 'signup-disabled' | 'unconfigured' | 'error' }

export type PasswordResetResult = 'sent' | 'rate-limit' | 'unconfigured' | 'error'

export type AuthContextValue = {
  isAuthenticated: boolean
  isLoading: boolean
  /** Tipo de cuenta aprobado por el gerente; null sin sesión. */
  role: StaffRole | null
  staffName: string
  /** Id de la cuenta con sesión (para no ofrecer acciones sobre uno mismo). */
  userId: string
  signIn: (email: string, password: string) => Promise<SignInResult>
  signUp: (values: StaffSignupValues) => Promise<SignUpResult>
  requestPasswordReset: (email: string) => Promise<PasswordResetResult>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe utilizarse dentro de AuthProvider')
  return context
}
