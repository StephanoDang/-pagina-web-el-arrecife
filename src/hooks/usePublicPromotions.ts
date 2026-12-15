import { useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase } from '../config/supabaseClient'
import { currentPromotions, type Promotion } from '../data/promotions'
import { fetchPublicPromotions } from '../data/remote/promotionRemote'
import { getRestaurantClock } from '../data/reservationValidation'

export type PromotionsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; promotions: Promotion[] }

/** Pide las promociones y deja solo las vigentes hoy, las más recientes primero. */
async function loadPromotions(client: SupabaseClient): Promise<PromotionsState> {
  const result = await fetchPublicPromotions(client)
  if (!result.ok) return { status: 'error', message: result.error.message }
  return { status: 'ready', promotions: currentPromotions(result.data, getRestaurantClock().date) }
}

/** Promociones vigentes para la página y la portada. Sin Supabase no hay promociones. */
export function usePublicPromotions() {
  const client = supabase
  const [state, setState] = useState<PromotionsState>(client ? { status: 'loading' } : { status: 'ready', promotions: [] })

  useEffect(() => {
    if (!client) return
    let cancelled = false
    void loadPromotions(client).then((next) => {
      if (!cancelled) setState(next)
    })
    return () => { cancelled = true }
  }, [client])

  function retry() {
    if (!client) return
    setState({ status: 'loading' })
    void loadPromotions(client).then(setState)
  }

  return { state, retry }
}
