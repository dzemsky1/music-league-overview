import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;

/** False until the Supabase env vars are set; the app then behaves as signed out. */
export const supabaseConfigured = !!url && !!key;

/** The browser Supabase client. Sessions persist in localStorage. */
export function supabase(): SupabaseClient {
  if (!url || !key) {
    throw new Error("Supabase isn't configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  }
  client ??= createClient(url, key);
  return client;
}
