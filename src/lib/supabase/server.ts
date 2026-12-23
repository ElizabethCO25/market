import "server-only"
import { createServerClient } from "@supabase/ssr"
import { io } from "next/cache"
import { cookies } from "next/headers"
import { supabaseAnonKey, supabaseUrl } from "./config"

/**
 * Cliente de servidor ligado a las cookies de la petición. Nunca usa la service role key.
 *
 * El cliente lee `Date.now()` al cargar la sesión. Con Partial Prefetching, `cookies()` puede resolverse
 * durante un prerender, así que `io()` deja todo lo que sigue para la petición real.
 */
export async function getSupabaseServerClient() {
  await io()
  const cookieStore = await cookies()
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options)
        } catch {
          // Llamado desde un Server Component: el proxy se encarga de refrescar la sesión.
        }
      },
    },
  })
}
