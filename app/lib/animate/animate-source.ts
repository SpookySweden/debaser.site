/**
 * ANIMATE's server switch (SPEC-pixel-mode.md "The server plan", push 5): `NEXT_PUBLIC_ANIMATE_DATA_SOURCE=supabase|mock`.
 * - The mock accounts (the mock sign-in) always get the mock door: their server copy lives in this browser, for local dev and the checks.
 * - A real account gets the Supabase door only when the switch says `supabase` in so many words. Unset, it does NOT follow the profiles
 *   switch: server keeping stays off, so the live site never says KEPT ON THE SERVER for work that is only in the browser, until the
 *   `animate_*` tables exist (migration 20261206185736_animate_server.sql, after Luke's OK) and the switch is set.
 */
import { createMockServerRepository, createMockShareVisitor } from './mock-server-repository';
import type { AnimateServerRepository, AnimateShareVisitor } from './server-repository';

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
  // The Supabase door lands after Luke's OK to the migration; until then a real account keeps work in the browser only.
  return null;
}

const doors = new Map<string, AnimateServerRepository>();

export function animateServerFor(userId: string, mockAccount: boolean): AnimateServerRepository | null {
  const kind = serverDoorKind(mockAccount);
  if (kind === null) return null;
  const key = `${kind}:${userId}`;
  let door = doors.get(key);
  if (!door) {
    door = createMockServerRepository(userId);
    doors.set(key, door);
  }
  return door;
}

/**
 * The door a visitor on a SHARE LINK page uses: no account, no session. The mock accounts' links live in this browser, so with the mock
 * sign-in (or the switch on mock) the page reads them here. The Supabase visitor (animate_share_open called signed out, then only the
 * files the link lists) lands with the Supabase door; until then a link on the live site says share links aren't on yet.
 */
export function shareVisitorFor(mockAccount: boolean): AnimateShareVisitor | null {
  if (ANIMATE_DATA_SOURCE === 'mock' || (mockAccount && ANIMATE_DATA_SOURCE !== 'supabase')) return createMockShareVisitor();
  return null;
}
