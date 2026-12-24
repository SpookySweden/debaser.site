import { createClient } from '@supabase/supabase-js';

/**
 * Who is asking to download, or null (SPEC-downloads-playlists.md decision 1, LUKE, 2026-12-01: "Signed-in members
 * (Recommended)"). Server-only. The pattern is `app/api/web/youtube/mine/route.ts` and the avatar route: the session token
 * is checked against the project (`auth.getUser`), never trusted for the id inside it, and an anonymous (guest) session
 * is refused like none at all.
 *
 * With the mock accounts (a local dev server, `NEXT_PUBLIC_AUTH_BACKEND` not `supabase`) there is no session to check, so
 * the account the page names is taken, as the avatar route does. The live site runs on Supabase sign-in, where that
 * header means nothing.
 */
export type MemberVerifier = (token: string) => Promise<{ id: string; anonymous: boolean } | null>;

export const MOCK_USER_HEADER = 'x-debaser-mock-user';

export function authIsSupabase(env: Record<string, string | undefined> = process.env): boolean {
  return env.NEXT_PUBLIC_AUTH_BACKEND === 'supabase' && (env.NEXT_PUBLIC_SUPABASE_URL ?? '').length > 0 && (env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').length > 0;
}

/** The project's own check of a session token. A project that can't be reached refuses, never waves through. */
export const supabaseVerifier: MemberVerifier = async (token) => {
  try {
    const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '', {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.getUser(token);
    if (error !== null || !data.user) return null;
    return { id: data.user.id, anonymous: data.user.is_anonymous === true };
  } catch {
    return null;
  }
};

export async function downloadMember(
  headers: Headers,
  options: { verifier?: MemberVerifier; env?: Record<string, string | undefined> } = {},
): Promise<string | null> {
  const env = options.env ?? process.env;
  if (!authIsSupabase(env) && options.verifier === undefined) {
    // Fails closed: a production server missing its sign-in settings never takes the mock header (a local dev server only).
    if (env.NODE_ENV === 'production') return null;
    const mock = (headers.get(MOCK_USER_HEADER) ?? '').trim();
    return /^[A-Za-z0-9_-]{1,80}$/.test(mock) ? mock : null;
  }
  const header = headers.get('authorization') ?? '';
  const token = /^bearer\s+/i.test(header) ? header.replace(/^bearer\s+/i, '').trim() : '';
  if (token === '') return null;
  const user = await (options.verifier ?? supabaseVerifier)(token);
  if (user === null || user.anonymous) return null;
  return user.id;
}
