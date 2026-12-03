import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/server/env";
import type { Database } from "@/types/database";

/**
 * PRIVILEGED client using the secret key. It BYPASSES Row Level Security.
 * Only use inside narrowly-scoped server services (account deletion, audit
 * logging, admin operations) after the caller has been authorised.
 */
export function createSupabaseAdminClient() {
  return createClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, serverEnv().SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
