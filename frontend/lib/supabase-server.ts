// lib/supabase-server.ts
import { createClient } from '@supabase/supabase-js'

// Server-side Supabase client using service role key
// This bypasses RLS for server operations
export const supabaseServer = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
)
