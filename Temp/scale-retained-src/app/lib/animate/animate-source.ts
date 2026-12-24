/**
 * ANIMATE's server switch (SPEC-pixel-mode.md "The server plan", push 5): `NEXT_PUBLIC_ANIMATE_DATA_SOURCE=supabase|mock`.
 * - The mock accounts (the mock sign-in) always get the mock door: their server copy lives in this browser, for local dev and the checks.
 * - A real account gets the Supabase door only when the switch says `supabase` in so many words. Unset, it does NOT follow the profiles
 *   switch: server keeping stays off, so the live site never says KEPT ON THE SERVER for work that is only in the browser.
 * - A SHARE LINK's visitor follows the same switch.
 */
import { createMockServerRepository, createMockShareVisitor } from './mock-server-repository';
import type { AnimateServerRepository, AnimateShareVisitor } from './server-repository';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '../supabase/client';
import { createSupabaseServerRepository } from './supabase-server-repository';
import { createSupabaseShareVisitor, signedOutClient } from './supabase-share-visitor';

function readSource(value: string | undefined): string | undefined {
  return value === undefined || value.trim().length === 0 ? undefined : value.trim();
}

export const ANIMATE_DATA_SOURCE: 'mock' | 'supabase' | 'off' = (() => {
  const asked = readSource(process.env.NEXT_PUBLIC_ANIMATE_DATA_SOURCE);
  return asked === 'supabase' || asked === 'mock' ? asked : 'off';
})();

/** Which door a signed-in person gets: null when server keeping is off for them. */
export function serverDoorKind(mockAccount: boolean): 'mock' | 'supabase' | null {
  if (mockAccount || ANIMATE_DATA_SOURCE === 'mock') return 'mock';
  return ANIMATE_DATA_SOURCE === 'supabase' && isSupabaseConfigured ? 'supabase' : null;
}

const doors = new Map<string, AnimateServerRepository>();

export function animateServerFor(userId: string, mockAccount: boolean): AnimateServerRepository | null {
  const kind = serverDoorKind(mockAccount);
  if (kind === null) return null;
  const key = `${kind}:${userId}`;
  let door = doors.get(key);
  if (!door) {
    const client = kind === 'supabase' ? getSupabaseBrowserClient() : null;
    if (kind === 'supabase' && client === null) return null;
    door = client === null ? createMockServerRepository(userId) : createSupabaseServerRepository(userId, client);
    doors.set(key, door);
  }
  return door;
}

/**
 * The door a visitor on a SHARE LINK page uses: no account, no session. The mock accounts' links live in this browser, so with the mock
 * sign-in (or the switch on mock) the page reads them here. Null (the switch unset): the page says share links aren't on yet.
 */
let visitor: AnimateShareVisitor | null = null;

export function shareVisitorFor(mockAccount: boolean): AnimateShareVisitor | null {
  const kind = serverDoorKind(mockAccount);
  if (kind === null) return null;
  if (kind === 'mock') return createMockShareVisitor();
  return (visitor ??= createSupabaseShareVisitor(signedOutClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '')));
}
