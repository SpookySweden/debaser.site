/**
 * THE DOTS REMEMBERED (the coordinator, 2027-01-02): a computer on which the whole map's dots had to grow (`sim.ts` AUTO.dots) begins with them so the next time, or it would stumble for the first minute of every visit.
 * Kept in this browser alone, for the window's size (roughly: a window drawn a little wider is the same one), and forgotten after a week: then it is judged anew.
 */
const KEY = 'debaser.site.omega.dots.v1';
/** `days`: how long it is remembered; `step`: windows this near to each other (pixels) are one size; `most`: how many sizes are kept, the latest. */
export const KEPT = { days: 7, step: 160, most: 8 };
type Note = { size: string; at: number };

const sizeOf = (w: number, h: number): string => `${Math.round(w / KEPT.step)}x${Math.round(h / KEPT.step)}`;
/** Whether two windows are one size to it. */
export const sameSize = (a: readonly [number, number], b: readonly [number, number]): boolean => sizeOf(...a) === sizeOf(...b);

function notes(now: number): Note[] {
  try {
    const list: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(list)) return [];
    // (A time to come is a clock set back: not trusted.)
    return list.filter((one): one is Note => typeof one?.size === 'string' && typeof one?.at === 'number' && one.at <= now && now - one.at < KEPT.days * 86_400_000);
  } catch {
    // (A browser that keeps nothing: judged at every visit, as before.)
    return [];
  }
}

/** Whether the dots had to grow in a window of this size, within the week. */
export const dotsKept = (w: number, h: number, now = Date.now()): boolean => notes(now).some((one) => one.size === sizeOf(w, h));

/** They had to grow in this window: remembered. */
export function keepDots(w: number, h: number, now = Date.now()): void {
  const size = sizeOf(w, h);
  const list = [...notes(now).filter((one) => one.size !== size), { size, at: now }].slice(-KEPT.most);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // (As above.)
  }
}

/** What the page tells the sky of it, after a new grid or a new window: they begin grown, or are to be judged. */
export const DOTS_TOLD = 'omega-dots:';
export const dotsTold = (grown: boolean): string => `${DOTS_TOLD}${grown ? 'grown' : 'asked'}`;
