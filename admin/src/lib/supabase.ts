import { createClient } from "@supabase/supabase-js";

// Fallback to placeholder during build time if env vars are not set
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-domain.supabase.co";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder-service-key";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

/**
 * Public client for client-side authentication.
 */
export const supabaseClient = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Privileged Admin client using Service Role.
 * Bypasses Row Level Security (RLS) to manage user balances, force-stop sessions, and manage nodes.
 */
export const supabaseAdmin = createClient(
  supabaseUrl,
  supabaseServiceKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);
