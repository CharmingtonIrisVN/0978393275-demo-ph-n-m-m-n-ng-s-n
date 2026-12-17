import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function getBrowserSupabaseClient(url?: string, anonKey?: string): SupabaseClient | null {
  if (!url || !anonKey) return null;
  const sig = `${url}::${anonKey}`;
  if (cachedClient && cachedKey === sig) {
    return cachedClient;
  }
  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  cachedKey = sig;
  return cachedClient;
}

export async function getActiveAccessToken(url?: string, anonKey?: string): Promise<string | null> {
  const client = getBrowserSupabaseClient(url, anonKey);
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token || null;
}
