import type { CartItem } from '../types/cart'

/** Carrito en curso de este navegador; no es un pedido enviado ni un borrador con datos de contacto. */
export const CART_STORAGE_KEY = 'el-arrecife:cart:v1'
/** Límite defensivo de líneas al leer datos locales no confiables. */
const MAX_LINES = 200

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Interpreta el carrito guardado. Descarta líneas mal formadas o repetidas en lugar de
 * perder el carrito entero; los productos que ya no existen o no están disponibles se
 * conservan para que el panel los muestre como «no disponibles» y la persona decida.
 */
export function parseStoredCart(raw: string): CartItem[] | null {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.items)) return null
  const seen = new Set<string>()
  const items: CartItem[] = []
  for (const item of value.items.slice(0, MAX_LINES)) {
    if (!isRecord(item) || typeof item.dishId !== 'string' || typeof item.presentationId !== 'string'
      || !item.dishId || !item.presentationId
      || typeof item.quantity !== 'number' || !Number.isSafeInteger(item.quantity) || item.quantity < 1) continue
    const key = JSON.stringify([item.dishId, item.presentationId])
    if (seen.has(key)) continue
    seen.add(key)
    items.push({ dishId: item.dishId, presentationId: item.presentationId, quantity: item.quantity })
  }
  return items
}

export function serializeCart(items: readonly CartItem[]): string {
  return JSON.stringify({
    version: 1,
    items: items.map(({ dishId, presentationId, quantity }) => ({ dishId, presentationId, quantity })),
  })
}

interface CartStorage {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

function browserStorage(): CartStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

/**
 * Lee el carrito guardado. Si no hay uno (versiones anteriores solo guardaban el
 * borrador del pedido), usa las líneas de ese borrador mediante `fallback`.
 */
export function loadCart(
  fallback: () => readonly CartItem[] = () => [],
  storage: CartStorage | null = browserStorage(),
): CartItem[] {
  let raw: string | null = null
  try {
    raw = storage?.getItem(CART_STORAGE_KEY) ?? null
  } catch {
    // Almacenamiento bloqueado (modo privado estricto): el carrito vive solo en memoria.
  }
  const stored = raw === null ? null : parseStoredCart(raw)
  if (stored) return stored
  try {
    return fallback().map(({ dishId, presentationId, quantity }) => ({ dishId, presentationId, quantity }))
  } catch {
    return []
  }
}

/** Guarda el carrito; devuelve false si el navegador no lo permite (cuota, modo privado). */
export function saveCart(items: readonly CartItem[], storage: CartStorage | null = browserStorage()): boolean {
  if (!storage) return false
  try {
    storage.setItem(CART_STORAGE_KEY, serializeCart(items))
    return true
  } catch {
    return false
  }
}
