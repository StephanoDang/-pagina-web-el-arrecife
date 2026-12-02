import { createClient } from '@supabase/supabase-js'
import { readSupabaseConfig } from './supabase'

const config = readSupabaseConfig()

export const supabase = config
  ? createClient(config.url, config.anonKey, {
      auth: {
        // Sin `window` (pruebas/SSR) el cliente usa su almacenamiento por defecto
        storage: typeof window === 'undefined' ? undefined : window.sessionStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null
