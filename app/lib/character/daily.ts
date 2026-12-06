/**
 * The day's greeting and mood of a person's character (SPEC-character-everywhere.md, Luke 2026-12-05: "Mood + greeting",
 * and for the portrait "Plays today's greeting"). Worked out from the date in Stockholm and the person, so everyone sees
 * the same one that day and nothing is stored. Every greeting is a motion the strip already has (code-made motion,
 * art.md 2026-11-13): nothing new is drawn. Pure, so the page and the check read it the same way.
 *
 * The mood word is words only, chosen to stay kind, and goes with the greeting (a sleeping character is SLEEPY or
 * DREAMY, never BOUNCY). It does not replace the owner's CALM / BUSY / PARTY, which still steers walking (OK'd in the
 * SPEC).
 */
import { MOTION_FALLBACK, type ExtraMotionId, type MotionId } from './motion';

/** The greetings, each with the motions that play it and the mood words that go with it. */
const GREETINGS = [
  { name: 'WAVE', motions: ['wave'], moods: ['CHEERFUL', 'FRIENDLY'] },
  { name: 'HOP', motions: ['hop'], moods: ['BOUNCY', 'RESTLESS'] },
  { name: 'TURN', motions: ['turn'], moods: ['CURIOUS', 'DREAMY'] },
  { name: 'DANCE', motions: ['dance1', 'dance2', 'dance3'], moods: ['PLAYFUL', 'BREEZY'] },
  { name: 'SIT', motions: ['sit'], moods: ['THOUGHTFUL', 'COSY'] },
  { name: 'SLEEP', motions: ['sleep'], moods: ['SLEEPY', 'DREAMY'] },
] as const satisfies readonly { name: string; motions: readonly MotionId[]; moods: readonly string[] }[];

export type GreetingName = (typeof GREETINGS)[number]['name'];
export type Daily = { day: string; greeting: GreetingName; motion: MotionId; mood: string };

const STOCKHOLM = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit' });

/** The day in Stockholm, as YYYY-MM-DD: it turns at Stockholm's midnight, wherever the reader is. */
export function stockholmDay(at: Date): string {
  // Built from the parts, not `format`, so no browser's own date layout can change the day's text (and so its greeting).
  const part = (type: string) => STOCKHOLM.formatToParts(at).find((entry) => entry.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** A small steady number from text (FNV-1a), the same in every browser. */
function mix(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  // A last stir, so neighbouring days spread out.
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x2c1b3c6d);
  hash ^= hash >>> 12;
  return hash >>> 0;
}

/**
 * `person`'s greeting and mood on the day of `at`. `has` says whether their strip holds a motion; one it doesn't (a strip
 * baked before a newer motion) plays the older one beside its name in `MOTION_FALLBACK`, as every other motion does.
 */
export function dailyFor(person: string, at: Date, has: (motion: MotionId) => boolean = () => true): Daily {
  const day = stockholmDay(at);
  const roll = mix(`${day}|${person}`);
  const greeting = GREETINGS[roll % GREETINGS.length];
  const pick = greeting.motions[Math.floor(roll / GREETINGS.length) % greeting.motions.length];
  const motion: MotionId = has(pick) ? pick : (MOTION_FALLBACK[pick as ExtraMotionId] ?? pick);
  const mood = greeting.moods[Math.floor(roll / 97) % greeting.moods.length];
  return { day, greeting: greeting.name, motion, mood };
}

/** Where a browser keeps, per person, the Stockholm day their companion last greeted (push 3: the first page of the day). */
export const GREETED_KEY = 'debaser.character.greeted.v1';

/** Whether a companion that last greeted on `lastDay` greets now: on the first page of every Stockholm day. */
export function greetsNow(lastDay: string | null, at: Date): boolean {
  return lastDay !== stockholmDay(at);
}

/**
 * Takes `person`'s greeting for today from this browser's store: true once per Stockholm day (and remembered), false after.
 * A store holding rubbish reads as never greeted; one that refuses to remember greets nobody, so no greeting plays on
 * every page.
 */
export function takeTodaysGreeting(person: string, at: Date, store: Pick<Storage, 'getItem' | 'setItem'>): boolean {
  let seen: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(store.getItem(GREETED_KEY) ?? '{}');
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) seen = parsed as Record<string, unknown>;
  } catch {
    // Unreadable: as if never greeted.
  }
  const last = seen[person];
  if (!greetsNow(typeof last === 'string' ? last : null, at)) return false;
  try {
    store.setItem(GREETED_KEY, JSON.stringify({ ...seen, [person]: stockholmDay(at) }));
  } catch {
    return false;
  }
  return true;
}

/** Every mood word there is, for the check (all kind). */
export const MOOD_WORDS: readonly string[] = [...new Set(GREETINGS.flatMap((greeting) => [...greeting.moods]))];
