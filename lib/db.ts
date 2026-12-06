import { createClient, SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Server-only Supabase client using the service role key. Never import this in client components. */
export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

/** Mark a library as edited now (books added or removed). */
export async function touchLibrary(id: string): Promise<void> {
  await db().from("libraries").update({ updated_at: new Date().toISOString() }).eq("id", id);
}

export type Book = {
  id: string;
  library_id: string;
  work_key: string;
  title: string;
  author: string;
  cover_url: string | null;
  position: number;
};

export type Library = {
  id: string;
  name: string;
  failed_attempts: number;
  locked_until: string | null;
};
