import { createClient } from '@supabase/supabase-js';

/*
 * A profile's stored look, read on the server when its page is asked for (SPEC-profile-pages.md, push 3b), so the page can
 * carry it in its first-paint script (`./look-boot.ts`) and the visitor never sees their own look first.
 *
 * The same pattern as `./profile-title.ts`: the public key (a look is public: `profile_look` is granted to anon in
 * migration 20261205115353, and every visitor's browser reads the same column), an id that is a UUID only, and a short
 * wait: a slow database means no first paint (the look still cross-fades in once the page has read the profile), and the
 * page at most 1.5 s slower (`WAIT_MS`). Anything wrong answers `null`. What comes back is checked by `parseLook` before anything uses it.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** How long the page waits for the look before it goes without (coordinator, 2026-12-05: "capped at 1.5 s"). */
const WAIT_MS = 1500;

async function supabaseLook(id: string): Promise<unknown> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
  if (url.length === 0 || key.length === 0 || !UUID.test(id)) return null;

  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(WAIT_MS) }) },
  });
  try {
    const { data, error } = await db.from('profiles').select('profile_look').eq('id', id).maybeSingle();
    if (error !== null || data === null) return null;
    return (data as { profile_look: unknown }).profile_look ?? null;
  } catch {
    return null;
  }
}

/**
 * The stored look of the profile at `id`, unchecked, or `null`.
 *
 * `asked` is the page's `?look=` (JSON). TEST SEAM, MOCK DATA ONLY: the mock profiles live in each browser, where the
 * server cannot read them, so on the mock data source the local drive hands the page a look this way
 * (scripts/drive-profile-blocks.cjs, section h). It is IGNORED on the supabase data source (the live site): there only
 * the stored row counts.
 */
export async function serverProfileLook(id: string, asked?: string | string[]): Promise<unknown> {
  if (process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE === 'supabase') return supabaseLook(id);
  if (typeof asked !== 'string' || asked.length === 0 || asked.length > 3072) return null;
  try {
    return JSON.parse(asked) as unknown;
  } catch {
    return null;
  }
}
