import { ASSUMPTIONS, type Assumption } from './feed-rank';

/**
 * The feed's assumption, kept in this browser (SPEC-media-redesign.md, phase 4). BALANCED is today's feed; LIKE WHAT I PLAY gives nearly every
 * place to what is like what you play; SOMETHING NEW gives half the places to the new (feed-rank.ts `rolesFor`). A store of its own so the page,
 * the phone's MEDIA and a reload read the same one, with `balanced` for the server's first draw.
 */
const KEY = 'debaser.media.feed-assumption.v1';
const listeners = new Set<() => void>();

export function readAssumption(): Assumption {
  try {
    const kept = window.localStorage.getItem(KEY);
    return ASSUMPTIONS.find((one) => one === kept) ?? 'balanced';
  } catch {
    return 'balanced';
  }
}

export function setAssumption(next: Assumption): void {
  try {
    window.localStorage.setItem(KEY, next);
    memory = null;
  } catch {
    // Not kept: it holds for this visit only, from the copy kept below.
    memory = next;
  }
  listeners.forEach((listener) => listener());
}

let memory: Assumption | null = null;

export const currentAssumption = (): Assumption => memory ?? readAssumption();
export const serverAssumption = (): Assumption => 'balanced';

export function subscribeToAssumption(listener: () => void): () => void {
  listeners.add(listener);
  // A choice made in another tab of this browser is seen here at once.
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) listener();
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

/**
 * What a feed ranks by: the stored choice only for a screen that SHOWS the keys and says so (`withKeys`); every other caller (the dock's MEDIA window,
 * which has no keys of its own) gets today's BALANCED feed whatever the store holds, so a setting is never hidden from where it applies.
 */
export const assumptionFor = (withKeys: boolean, stored: Assumption): Assumption => (withKeys ? stored : 'balanced');

export const ASSUMPTION_LABELS: Record<Assumption, { label: string; says: string }> = {
  balanced: { label: 'BALANCED', says: 'What the feed does now: most places like what you play, three in twelve something new.' },
  familiar: { label: 'LIKE WHAT I PLAY', says: 'Nearly every place is like what you play; one in twelve is something new.' },
  new: { label: 'SOMETHING NEW', says: 'Half the places go to things you have not met: the catalogue\u2019s finds and people\u2019s picks first.' },
};
