import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { createDemoClient } from "@/demo/client"
import { isDemoActive } from "@/demo/mode"

function create(): SupabaseClient {
  if (isDemoActive()) return createDemoClient() as unknown as SupabaseClient
  return createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
}

export const supabase = create()