import type { SupabaseClient } from '@supabase/supabase-js'
import type { Dish, DishPresentation, MenuCategory } from '../../types/menu'
import { runRemote, type RemoteResult } from './remoteError.ts'

export const remoteMenuSelect = 'code,name,description,available,sort_order,'
  + 'dish_category_links(is_primary,sort_order,menu_categories(code)),'
  + 'dish_presentations(code,name,price_cents,sort_order)'

interface RemoteDishRow {
  code: string
  name: string
  description: string | null
  available: boolean
  dish_category_links?: { is_primary: boolean; sort_order: number; menu_categories: { code: string } | null }[] | null
  dish_presentations?: { code: string; name: string; price_cents: number; sort_order: number }[] | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Convierte filas de Supabase en platos de la carta. Descarta filas incompletas en
 * lugar de fallar entera: el público no ve platos desactivados ni categorías inactivas.
 */
export function mapRemoteDishes(rows: unknown, categories: readonly MenuCategory[]): Dish[] {
  if (!Array.isArray(rows)) throw new Error('La carta recibida no tiene el formato esperado.')
  const knownCategories = new Set(categories.map((category) => category.id))
  const dishes: Dish[] = []
  for (const value of rows) {
    if (!isRecord(value) || typeof value.code !== 'string' || typeof value.name !== 'string'
      || typeof value.available !== 'boolean') continue
    const row = value as unknown as RemoteDishRow
    const links = (row.dish_category_links ?? [])
      .filter((link) => link.menu_categories && knownCategories.has(link.menu_categories.code))
      .sort((left, right) => Number(right.is_primary) - Number(left.is_primary) || left.sort_order - right.sort_order)
    const presentations: DishPresentation[] = (row.dish_presentations ?? [])
      .filter((option) => typeof option.code === 'string' && typeof option.name === 'string'
        && Number.isSafeInteger(option.price_cents) && option.price_cents >= 0)
      .sort((left, right) => left.sort_order - right.sort_order || left.code.localeCompare(right.code))
      .map((option) => ({ id: option.code, name: option.name, priceInCents: option.price_cents }))
    const [primary, ...additional] = links
    const [firstPresentation, ...otherPresentations] = presentations
    if (!primary?.is_primary || !firstPresentation) continue
    dishes.push({
      id: row.code,
      categoryId: primary.menu_categories!.code,
      additionalCategoryIds: additional.map((link) => link.menu_categories!.code),
      name: row.name,
      description: row.description ?? '',
      available: row.available,
      presentations: [firstPresentation, ...otherPresentations],
    })
  }
  return dishes
}

export async function fetchRemoteMenu(client: SupabaseClient, categories: readonly MenuCategory[]): Promise<RemoteResult<Dish[]>> {
  const result = await runRemote(() => client.from('dishes').select(remoteMenuSelect).order('sort_order').order('code'))
  if (!result.ok) return result
  try {
    return { ok: true, data: mapRemoteDishes(result.data, categories) }
  } catch {
    return { ok: false, error: { kind: 'unknown', code: 'invalid_menu', message: 'La carta recibida no es válida.', retryable: true } }
  }
}

/** Código estable para un plato nuevo: nombre normalizado + sufijo aleatorio. */
export function createDishCode(name: string, random: () => string = () => crypto.randomUUID().slice(0, 6)): string {
  const slug = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/g, '')
  return `${slug || 'plato'}-${random().toLowerCase().replace(/[^a-z0-9]/g, '') || '0'}`
}

export interface RemoteDishInput {
  code: string
  create: boolean
  name: string
  description: string
  categoryId: string
  priceInCents: number
}

export function saveRemoteDish(client: SupabaseClient, input: RemoteDishInput): Promise<RemoteResult<unknown>> {
  return runRemote(() => client.rpc('admin_save_dish', {
    p_code: input.code,
    p_create: input.create,
    p_name: input.name.trim(),
    p_description: input.description.trim(),
    p_category_code: input.categoryId,
    p_price_cents: input.priceInCents,
  }))
}

export async function setRemoteDishAvailability(client: SupabaseClient, code: string, available: boolean): Promise<RemoteResult<null>> {
  const result = await runRemote(() => client.from('dishes').update({ available }).eq('code', code).select('code'))
  if (!result.ok) return result
  // RLS no lanza error al filtrar filas: 0 filas significa sin permiso o plato inexistente.
  if (!Array.isArray(result.data) || result.data.length === 0) {
    return { ok: false, error: { kind: 'permission', code: 'no_rows', message: 'No se pudo cambiar el plato: no existe o tu sesión no tiene permiso.', retryable: false } }
  }
  return { ok: true, data: null }
}
