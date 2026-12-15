import type { SupabaseClient } from '@supabase/supabase-js'
import { mapRemotePromotions, type Promotion } from '../promotions.ts'
import { runRemote, type RemoteResult } from './remoteError.ts'

export const promotionImageBucket = 'promotion-images'
const promotionSelect = 'id,title,description,price,image_path,starts_on,ends_on,active'

export function promotionImageUrl(client: SupabaseClient, imagePath: string) {
  return client.storage.from(promotionImageBucket).getPublicUrl(imagePath).data.publicUrl
}

/**
 * Promociones que el público puede ver hoy. La base de datos ya filtra por fechas (hora
 * de Perú) y por estado; la web las ordena con `currentPromotions`.
 */
export async function fetchPublicPromotions(client: SupabaseClient): Promise<RemoteResult<Promotion[]>> {
  const result = await runRemote(() => client.from('promotions').select(promotionSelect)
    .eq('active', true).order('starts_on', { ascending: false }).limit(30))
  return result.ok ? { ok: true, data: mapRemotePromotions(result.data) } : result
}

export async function fetchAdminPromotions(client: SupabaseClient): Promise<RemoteResult<Promotion[]>> {
  const result = await runRemote(() => client.from('promotions').select(promotionSelect)
    .order('starts_on', { ascending: false }).limit(200))
  return result.ok ? { ok: true, data: mapRemotePromotions(result.data) } : result
}

export async function uploadPromotionImage(client: SupabaseClient, path: string, image: Blob): Promise<RemoteResult<null>> {
  const result = await runRemote(() => client.storage.from(promotionImageBucket)
    .upload(path, image, { contentType: image.type, cacheControl: '31536000', upsert: false }))
  return result.ok ? { ok: true, data: null } : result
}

/** Borra imágenes que ya no se usan. Si falla, solo queda un archivo huérfano: no se avisa. */
export async function removePromotionImages(client: SupabaseClient, paths: string[]) {
  if (paths.length === 0) return
  await runRemote(() => client.storage.from(promotionImageBucket).remove(paths))
}

type PromotionRow = Record<string, unknown>

export async function saveRemotePromotion(client: SupabaseClient, id: string | null, row: PromotionRow): Promise<RemoteResult<Promotion>> {
  const result = await runRemote(() => (id
    ? client.from('promotions').update(row).eq('id', id).select(promotionSelect)
    : client.from('promotions').insert(row).select(promotionSelect)))
  if (!result.ok) return result
  const [saved] = mapRemotePromotions(result.data)
  if (!saved) {
    return { ok: false, error: { kind: 'conflict', code: 'promotion_not_found', message: 'La promoción ya no existe. Se actualizó la lista.', retryable: false } }
  }
  return { ok: true, data: saved }
}

export async function deleteRemotePromotion(client: SupabaseClient, promotion: Pick<Promotion, 'id' | 'imagePath'>): Promise<RemoteResult<null>> {
  const result = await runRemote(() => client.from('promotions').delete().eq('id', promotion.id).select('id'))
  if (!result.ok) return result
  await removePromotionImages(client, [promotion.imagePath])
  return { ok: true, data: null }
}
