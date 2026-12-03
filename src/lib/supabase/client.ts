
import { createBrowserClient } from "@supabase/ssr";

let supabaseClient: ReturnType<typeof createBrowserClient> | null = null;

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Supabase URL немесе Publishable Key .env.local файлында жоқ."
    );
  }

  if (!supabaseClient) {
    supabaseClient = createBrowserClient(
      supabaseUrl,
      supabaseKey
    );
  }

  return supabaseClient;
}
