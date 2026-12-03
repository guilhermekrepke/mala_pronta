import { createClient } from "@supabase/supabase-js";

let supabaseClient: ReturnType<typeof createClient> | null | undefined;

export function createSupabaseClient() {
  if (supabaseClient !== undefined) return supabaseClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    supabaseClient = null;
    return supabaseClient;
  }
  supabaseClient = createClient(url, publishableKey);
  return supabaseClient;
}
