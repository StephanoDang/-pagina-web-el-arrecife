import type { SupabaseClient } from '@supabase/supabase-js'
import { mapRemoteStaff, type StaffMember, type StaffRole } from '../staff'
import { runRemote, type RemoteResult } from './remoteError'

const staffSelect = 'user_id,email,full_name,phone,requested_role,role,status,created_at,reviewed_at'

/** Estado de la cuenta con sesión iniciada (pendiente, aprobada como gerente o trabajador…). */
export function fetchCurrentStaffAccess(client: SupabaseClient): Promise<RemoteResult<unknown>> {
  return runRemote(() => client.rpc('current_staff_access'))
}

/** Todas las cuentas del equipo. RLS solo las devuelve al gerente. */
export async function fetchStaffMembers(client: SupabaseClient): Promise<RemoteResult<StaffMember[]>> {
  const result = await runRemote(() => client.from('staff_members').select(staffSelect).order('created_at', { ascending: true }))
  return result.ok ? { ok: true, data: mapRemoteStaff(result.data) } : result
}

/** Elimina una cuenta ya rechazada o desactivada (solo el gerente). */
export function deleteRemoteStaff(client: SupabaseClient, userId: string): Promise<RemoteResult<unknown>> {
  return runRemote(() => client.rpc('delete_staff_member', { p_user_id: userId }))
}

export function setRemoteStaffAccess(
  client: SupabaseClient,
  userId: string,
  status: 'approved' | 'rejected' | 'disabled',
  role: StaffRole | null = null,
): Promise<RemoteResult<unknown>> {
  return runRemote(() => client.rpc('set_staff_access', { p_user_id: userId, p_status: status, p_role: role }))
}
