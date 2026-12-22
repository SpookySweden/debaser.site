import { hypot } from '../sim/steady';
// Does a viewer's own world still agree with the server's? No imports: `npm test` checks it (tools/check-viewer.ts).
// The page runs the same engine in smaller steps, so the two part at once and their hashes can never match. They
// disagree when the page shows something the server's world couldn't lead to.

export interface Seen {
  id: string;
  x: number;
  y: number;
  life: number;
  max?: number; // a full heart (the page's own people have it)
  speed?: number; // px per second
}

export interface Limits {
  heartShare: number;
  placePx: number;
  offMs: number;
  stalestMs: number;
}

export interface Moment {
  serverTick: number; // the server's world
  pageTick: number; // the page's own
  tickMs: number;
  realMs: number; // real time since the page loaded
  // (step 58) How far behind the real time the server's world is now, and was when the page loaded it: the page's own
  // world runs on with the real time from the tick it loaded, while the server's may stand still for minutes (moved by
  // the desktop worker, or not at all while the desktop is off). Both 0 when not given.
  behindMs?: number;
  loadBehindMs?: number;
  serverMoved?: boolean; // whether the server's world has changed since the page loaded it (true when not given)
}

// What's wrong, in plain words, or null if they still agree.
export function disagreement(server: Seen[], page: Seen[], at: Moment, limits: Limits): string | null {
  // (a page that has been open a long time reloads into the server's newer world; never only to load the same one again)
  if (at.realMs >= limits.stalestMs && at.serverMoved !== false) return 'not loaded for too long';
  // The page's clock against the server's: where the page should be is the server's tick plus the real time its world
  // has fallen behind since the page loaded it. A world standing still never trips this; a page sped up, or a tab left
  // hidden, does.
  const expected = at.serverTick + ((at.behindMs ?? 0) - (at.loadBehindMs ?? 0)) / at.tickMs;
  if (Math.abs(at.pageTick - expected) * at.tickMs > limits.offMs) return "the page's clock is off the server's"; // (a tab left hidden, or someone sped it up)
  // The two worlds at moments too far apart (the server's standing behind) can't be compared: nothing to say yet.
  const gapMs = Math.abs(at.pageTick - at.serverTick) * at.tickMs;
  if (gapMs > limits.offMs) return null;
  const mine = new Map(page.map((p) => [p.id, p]));
  if (server.length !== page.length || server.some((s) => !mine.has(s.id))) return 'different people';
  const seconds = gapMs / 1000;
  for (const s of server) {
    const p = mine.get(s.id)!;
    if (hypot(s.x - p.x, s.y - p.y) > limits.placePx + (p.speed ?? 0) * seconds) return `${s.id} is somewhere else`;
    if (p.max !== undefined && Math.abs(s.life - p.life) > limits.heartShare * p.max) return `${s.id}'s heart is different`;
  }
  return null;
}
