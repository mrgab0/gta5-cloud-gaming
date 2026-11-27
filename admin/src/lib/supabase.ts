import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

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
  supabaseServiceKey || supabaseAnonKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);
