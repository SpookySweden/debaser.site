'use client';

import { useEffect, useState } from 'react';
import { PROFILE_DATA_SOURCE } from './repository';
import { lookUpShowcase, picksQuery, type ShowcaseAnswer, type ShowcasePick } from './showcase';
import { mockGuestReader } from './showcase-mock';

/**
 * Each pick's card, or GONE (SPEC-profile-pages.md, push 5b). On the database: SERVER's guest look-up
 * (`/api/profile/showcase`), never cached, so a pick shows only while it is public now. On the mock data source: the
 * same look-up over this browser's mock stores. Throws with words fit to show.
 */
export async function lookUpPicks(picks: ShowcasePick[]): Promise<ShowcaseAnswer[]> {
  if (picks.length === 0) return [];
  if (PROFILE_DATA_SOURCE !== 'supabase') return lookUpShowcase(picks, mockGuestReader());
  const response = await fetch(`/api/profile/showcase?${picksQuery(picks)}`, { cache: 'no-store', credentials: 'omit' });
  const body = (await response.json().catch(() => ({}))) as { answers?: ShowcaseAnswer[]; error?: string };
  if (!response.ok || !Array.isArray(body.answers)) throw new Error(body.error ?? 'THE SHOWCASE COULD NOT BE READ.');
  return body.answers;
}

/**
 * The answers for a SHOWCASE's picks, read once per view of them: `undefined` while reading, `null` when the read
 * failed (the block then shows nothing to visitors, and says so to the owner).
 */
export function useShowcase(picks: ShowcasePick[]): ShowcaseAnswer[] | null | undefined {
  const key = picksQuery(picks);
  const [result, setResult] = useState<{ key: string; answers: ShowcaseAnswer[] | null } | null>(null);
  useEffect(() => {
    let live = true;
    const asked = key.length === 0 ? [] : key.split('&').map((part) => {
      const value = decodeURIComponent(part.slice(2));
      const at = value.indexOf(':');
      return { kind: value.slice(0, at), id: value.slice(at + 1) } as ShowcasePick;
    });
    lookUpPicks(asked)
      .then((answers) => live && setResult({ key, answers }))
      .catch(() => live && setResult({ key, answers: null }));
    return () => {
      live = false;
    };
  }, [key]);
  return result === null || result.key !== key ? undefined : result.answers;
}
