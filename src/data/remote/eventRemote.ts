import type { SupabaseClient } from '@supabase/supabase-js'
import { mapRemoteEvents, type SiteEvent } from '../events.ts'
import { runRemote, type RemoteResult } from './remoteError.ts'

export const eventImageBucket = 'event-images'
const eventSelect = 'id,title,description,image_path,link_path,starts_on,ends_on,active'

export function eventImageUrl(client: SupabaseClient, imagePath: string) {
  return client.storage.from(eventImageBucket).getPublicUrl(imagePath).data.publicUrl
}

/**
 * Eventos que el público puede ver hoy. La base de datos ya filtra por fechas (hora de
 * Perú) y por estado; la web elige cuál mostrar con `pickCurrentEvent`.
 */
export async function fetchPublicEvents(client: SupabaseClient): Promise<RemoteResult<SiteEvent[]>> {
  const result = await runRemote(() => client.from('events').select(eventSelect)
    .eq('active', true).order('starts_on', { ascending: false }).limit(5))
  return result.ok ? { ok: true, data: mapRemoteEvents(result.data) } : result
}

export async function fetchAdminEvents(client: SupabaseClient): Promise<RemoteResult<SiteEvent[]>> {
  const result = await runRemote(() => client.from('events').select(eventSelect)
    .order('starts_on', { ascending: false }).limit(200))
  return result.ok ? { ok: true, data: mapRemoteEvents(result.data) } : result
}

export async function uploadEventImage(client: SupabaseClient, path: string, image: Blob): Promise<RemoteResult<null>> {
  const result = await runRemote(() => client.storage.from(eventImageBucket)
    .upload(path, image, { contentType: image.type, cacheControl: '31536000', upsert: false }))
  return result.ok ? { ok: true, data: null } : result
}

/** Borra afiches que ya no se usan. Si falla, solo queda un archivo huérfano: no se avisa. */
export async function removeEventImages(client: SupabaseClient, paths: string[]) {
  if (paths.length === 0) return
  await runRemote(() => client.storage.from(eventImageBucket).remove(paths))
}

type EventRow = Record<string, unknown>

export async function saveRemoteEvent(client: SupabaseClient, id: string | null, row: EventRow): Promise<RemoteResult<SiteEvent>> {
  const result = await runRemote(() => (id
    ? client.from('events').update(row).eq('id', id).select(eventSelect)
    : client.from('events').insert(row).select(eventSelect)))
  if (!result.ok) return result
  const [saved] = mapRemoteEvents(result.data)
  if (!saved) {
    return { ok: false, error: { kind: 'conflict', code: 'event_not_found', message: 'El evento ya no existe. Se actualizó la lista.', retryable: false } }
  }
  return { ok: true, data: saved }
}

export async function deleteRemoteEvent(client: SupabaseClient, event: Pick<SiteEvent, 'id' | 'imagePath'>): Promise<RemoteResult<null>> {
  const result = await runRemote(() => client.from('events').delete().eq('id', event.id).select('id'))
  if (!result.ok) return result
  await removeEventImages(client, [event.imagePath])
  return { ok: true, data: null }
}
