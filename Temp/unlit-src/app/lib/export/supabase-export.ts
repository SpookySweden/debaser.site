import { createClient } from '@supabase/supabase-js';
import type { ExportReader } from './contents';

/**
 * DOWNLOAD MY THINGS on the database (SPEC-download-my-things.md, push 1): a reader that asks as the member themself, with
 * their own sign-in token and the public key, so the row rules decide what comes back as well as the gather's own
 * `owner = me`. Never the service key. The token travels in the Authorization header only: never in an address, never
 * stored, never logged. Server only (the SERVER job, push 2).
 */
export function supabaseExportReader(token: string): ExportReader {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/+$/, '');
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
  const client = createClient(url, publicKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  // supabase-js's query builder answers the same few words (eq, in, is, order, range) the gather uses.
  return client as unknown as ExportReader;
}
