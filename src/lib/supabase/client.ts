import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

let browserClient: SupabaseClient<Database> | undefined;

function getRequiredPublicEnv(name: string, value: string | undefined) {
  const trimmedValue = value?.trim();

  if (!trimmedValue) {
    throw new Error(
      `${name} is missing. Add it to .env.local and restart the Next.js dev server.`
    );
  }

  return trimmedValue;
}

export function getSupabaseBrowserClient() {
  const supabaseUrl = getRequiredPublicEnv(
    "NEXT_PUBLIC_SUPABASE_URL",
    process.env.NEXT_PUBLIC_SUPABASE_URL
  );
  const supabaseAnonKey = getRequiredPublicEnv(
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (!browserClient) {
    browserClient = createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
  }

  return browserClient;
}
