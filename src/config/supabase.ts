import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from '@/config';

let supabaseClient: SupabaseClient | undefined;

export function getSupabaseClient(): SupabaseClient {
  if (!config.supabaseUrl || !config.supabaseSecretKey) {
    throw new Error('Supabase storage is not configured');
  }

  supabaseClient ??= createClient(config.supabaseUrl, config.supabaseSecretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return supabaseClient;
}
