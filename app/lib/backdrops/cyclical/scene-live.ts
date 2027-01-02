import { STAGES, type Place, type Stage } from './fate';
import { SUNS_LIVE } from '../starfieldplus/sun-now';
import { RAIL_NUMBERS, type SavedBody } from './scenes';
import { LAYOUT_VERSION } from './layout';
import { DWARF, HOLE, MOST_FREE_EVER, WHOLE, type Free, type Sandbox } from '../starfieldplus/powers';
import type { StarState } from '../starfieldplus/sim';
import { MOST_SYSTEMS, type Orbit } from '../starfieldplus/universe';
import { lookIn, looksOut, readLook, readRail, resetLooks, type KeptLook } from '../starfieldplus/edits';
import { bodiesOf } from '../starfieldplus/layers';
import { onTheirRails } from '../starfieldplus/loose';
import { bookIn, booksOut, clearBooks, readMade, type KeptBook } from './edit-model';
import { heldMoons, linkMoon, moonLinkOf } from './moon-links';

/**
 * CYCLICAL OMEGA's saved scenes, the sky's half (SPEC-starfield-3 push 7, "Saving"; `scenes.ts` keeps them in the browser):
 * what a galaxy holds that its seed does not say (the time its planets are at, its stage of life, what was pushed or blown up,
 * what was added, where the camera is), read out as plain numbers and put back. Sparks, flashes and a flight under way are
 * not kept. Pure: no browser, no clock. Nothing here trusts what it is handed: what is out of range is left out, never a crash.
 */

/** The camera held on one of the added bodies (an edited system's sun), as the EDIT card holds it: which body, and from where. */
export type SavedHold = { body: number; dx: number; dy: number; dz: number; yaw: number; pitch: number };

/** A saved galaxy, beside its seed and its bodies: plain data. */
export type SavedGalaxy = {
  /** The galaxy's own time, in seconds, and how far round its drift the camera is. */
  t: number;
  /** World time as its days and weather had it (one saved before 2026-12-22 has none). */
  day?: number;
  along: number;
  /** The dot it is in (a matter index of the cosmos), and that dot's stage of life when it was saved. */
  dot: number;
  place: Place | null;
  visit: { system: number; planet: number; yaw: number; pitch: number; zoom: number } | null;
  hold: SavedHold | null;
  /** The systems pushed, flung, blown up or grown: [which, off x y z, speed x y z, how, grown]. */
  systems: number[][];
  moving: number[];
  /**
   * The layout the galaxy's suns stood in when this was saved (`LAYOUT_VERSION`, layout.ts). What a scene keeps by place (the
   * bodies added, the camera held on one) is let go when the layout has moved the suns since; one with no number was saved
   * under the first layout.
   */
  layout: number;
  /**
   * BODY EDITOR B10: what was set on bodies that are still on their rails (and, of a system off them, what had been before), and each card's book of it. One saved before 2 January 2027 has neither: what is set there
   * now stays. One that has them is the whole truth: whatever else was set in that galaxy since goes back to as made.
   */
  edits?: KeptLook[];
  books?: KeptBook[];
};

/** A scene's `sky`: where the web's camera is, and the galaxy when the scene is in one. */
export type SceneSky = { web: { x: number; y: number; z: number } | null; galaxy: SavedGalaxy | null };

/** What the sky hands the page to save: the galaxy's seed (null: the cosmos's web), what was added, and the rest. */
export type ScenePart = { galaxy: number | null; bodies: SavedBody[]; sky: SceneSky };

const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const isPlain = (o: unknown): o is Record<string, unknown> => typeof o === 'object' && o !== null && !Array.isArray(o);
const whole = (n: unknown, least: number, below: number): n is number => isNum(n) && Number.isInteger(n) && n >= least && n < below;

/** BODY EDITOR B6: a body of a system off its rails is saved with which it is (`Free.part`), in one number: this many moons a world at most. */
const MOONS = 4096;

/** What was added, as it stands (the dead, and anything with no place, left out), and where `find` is among it (-1: not there). */
export function bodiesOut(sb: Sandbox, find: Free | null = null): { bodies: SavedBody[]; at: number } {
  const bodies: SavedBody[] = [];
  const index = new Map<Free, number>();
  const order: Free[] = [];
  let at = -1;
  for (const f of sb.free) {
    if (!f.alive) continue;
    const body = { kind: f.kind, x: f.x, y: f.y, z: f.z, vx: f.vx, vy: f.vy, vz: f.vz, m: f.m, r: f.r, tone: f.tone, heat: f.heat, ...(f.of === undefined ? {} : { tag: f.of }), ...(f.part === undefined ? {} : { part: (f.part.k * 16 + f.part.p + 1) * MOONS + f.part.m + 1 }) };
    if (!Object.values(body).every(isNum)) continue;
    if (f.look !== undefined) Object.assign(body, { look: { ...f.look } });
    if (f === find) at = bodies.length;
    bodies.push(body);
    order.push(f);
    index.set(f, bodies.length - 1);
  }
  // BODY EDITOR B10: one kept on its orbit beside a loose one stays on it, round the one it goes round.
  for (const [f, i] of index) {
    if (f.rail === undefined) continue;
    const round = bodies.findIndex((_, j) => order[j].id !== undefined && order[j].id === f.railOf);
    const { a, e, px, py, pz, qx, qy, qz, m0, n } = f.rail;
    const rail = [a, e, px, py, pz, qx, qy, qz, m0, n, f.railAt, f.railM, f.railBy];
    if (round >= 0 && rail.every(isNum)) Object.assign(bodies[i], { rail, round });
  }
  // MOON HOLD: a held moon keeps its planet (`moonOf`, its place in this list) and its system (`held`, on each body of it).
  const moons = heldMoons(sb);
  if (moons !== undefined) {
    for (const f of moons) {
      const link = moonLinkOf(f);
      const i = index.get(f);
      const planet = link === undefined ? undefined : index.get(link.planet);
      if (link === undefined || i === undefined || planet === undefined) continue;
      bodies[i].moonOf = planet;
      for (const g of link.system) {
        const j = index.get(g);
        if (j !== undefined) bodies[j].held = link.k;
      }
    }
  }
  return { bodies, at };
}

/** The galaxy read out (`SavedGalaxy`). */
export function galaxyOut(galaxy: StarState, dot: number, place: Place | null, hold: SavedHold | null): SavedGalaxy {
  const sb = galaxy.sb;
  const systems: number[][] = [];
  for (let k = 0; k < galaxy.systems.length; k += 1) {
    // A sun its age made a dwarf is the age's, made again with it.
    const how = (sb.how[k] === DWARF || SUNS_LIVE.on) && galaxy.agedDwarf[k] === 1 ? WHOLE : sb.how[k]; // (Ended by itself: whoever opens the scene finds it as its hour has it.)
    const row = [k, sb.off[k * 3], sb.off[k * 3 + 1], sb.off[k * 3 + 2], sb.vel[k * 3], sb.vel[k * 3 + 1], sb.vel[k * 3 + 2], how, sb.grown[k]];
    if (row.every(isNum) && (how !== WHOLE || sb.grown[k] !== 1 || row.slice(1, 7).some((v) => v !== 0))) systems.push(row);
  }
  const visit = galaxy.visit;
  const [edits, books] = onTheirRails(galaxy, () => [looksOut(galaxy.systems), booksOut(galaxy.systems)]);
  return {
    t: galaxy.simRate === undefined ? galaxy.t : galaxy.simT,
    day: galaxy.clock - galaxy.heldClock,
    along: galaxy.along,
    dot,
    place: place === null ? null : { stage: place.stage, age: place.age, years: place.years },
    visit: visit === null ? null : { system: visit.system, planet: visit.planet, yaw: visit.yaw, pitch: visit.pitch, zoom: visit.heart?.truly === undefined ? visit.zoom : 1 }, // (THE HOLE IS FAR: a scene opens beside the sun, as it did; the hole's own zoom says nothing there.)
    hold,
    systems,
    moving: sb.moving.slice(),
    layout: LAYOUT_VERSION,
    edits,
    books,
  };
}

/** Plain numbers under these names, or null. */
function numbers<K extends string>(raw: unknown, keys: readonly K[]): Record<K, number> | null {
  if (!isPlain(raw)) return null;
  const out = {} as Record<K, number>;
  for (const key of keys) {
    const n = raw[key];
    if (!isNum(n)) return null;
    out[key] = n;
  }
  return out;
}

function readGalaxy(raw: unknown): SavedGalaxy | null {
  if (!isPlain(raw) || !isNum(raw.t)) return null;
  const p = raw.place;
  const place: Place | null = isPlain(p) && isNum(p.age) && isNum(p.years) && STAGES.includes(p.stage as Stage) ? { stage: p.stage as Stage, age: p.age, years: p.years } : null;
  const visit = numbers(raw.visit, ['system', 'planet', 'yaw', 'pitch', 'zoom']);
  const hold = numbers(raw.hold, ['body', 'dx', 'dy', 'dz', 'yaw', 'pitch']);
  return {
    t: raw.t,
    ...(isNum(raw.day) ? { day: raw.day } : {}),
    along: isNum(raw.along) ? raw.along : 0,
    dot: whole(raw.dot, 0, Infinity) ? raw.dot : -1,
    place,
    visit: visit !== null && whole(visit.system, 0, Infinity) && whole(visit.planet, -1, Infinity) && visit.zoom > 0 ? visit : null,
    hold: hold !== null && whole(hold.body, 0, MOST_FREE_EVER) ? hold : null,
    systems: Array.isArray(raw.systems) ? raw.systems.filter((row): row is number[] => Array.isArray(row) && row.length === 9 && row.every(isNum)) : [],
    moving: Array.isArray(raw.moving) ? raw.moving.filter(isNum) : [],
    layout: whole(raw.layout, 1, Infinity) ? raw.layout : 1,
    // (Each row is read by what sets it: `lookIn`, `bookIn`.)
    ...(Array.isArray(raw.edits) ? { edits: raw.edits as KeptLook[] } : {}),
    ...(Array.isArray(raw.books) ? { books: raw.books as KeptBook[] } : {}),
  };
}

/** A saved sky read back (it came out of this browser's storage): what is not one reads as empty. */
export function readSky(raw: unknown): SceneSky {
  if (!isPlain(raw)) return { web: null, galaxy: null };
  const web = numbers(raw.web, ['x', 'y', 'z']);
  return { web: web !== null && web.z > 0 ? web : null, galaxy: readGalaxy(raw.galaxy) };
}

function readBody(raw: unknown): Free | null {
  if (!isPlain(raw)) return null;
  const b = numbers(raw, ['kind', 'x', 'y', 'z', 'vx', 'vy', 'vz', 'm', 'r']);
  if (b === null || !whole(b.kind, 0, HOLE + 1) || b.m <= 0 || b.r <= 0) return null;
  return { ...b, tone: isNum(raw.tone) ? raw.tone : 0, heat: isNum(raw.heat) ? raw.heat : 0, ...(whole(raw.tag, 0, MOST_SYSTEMS * 16) ? { of: raw.tag } : {}), ...(whole(raw.part, 0, MOST_SYSTEMS * 16 * MOONS) ? { part: { k: Math.floor(raw.part / MOONS / 16), p: (Math.floor(raw.part / MOONS) % 16) - 1, m: (raw.part % MOONS) - 1 } } : {}), lx: 0, ly: 1, lz: 0, alive: true, sx: Number.NaN, sy: Number.NaN, sr: 0 };
}

/** What was set on the rails of `galaxy`'s systems set again, on systems as the universe made them: the same however often it is done, and whatever was set on them since. */
function putEdits(galaxy: StarState, { edits, books = [] }: SavedGalaxy): void {
  if (edits === undefined) return;
  const { systems } = galaxy;
  onTheirRails(galaxy, () => {
    resetLooks(systems);
    clearBooks(systems);
    // (Read as made before anything is put on them, or a card opened later would take the edit for the universe's own work.)
    const all = bodiesOf(systems);
    for (const k of new Set([...edits, ...books].map((row) => (isPlain(row) ? row.k : undefined)))) if (whole(k, 0, systems.length)) readMade(systems, all, k);
    for (const row of edits) lookIn(systems, row);
    for (const row of books) bookIn(systems, row);
  });
}

/** BODY EDITOR B10: body `f` on the orbit it was saved on (`SavedBody.rail`), round `round`. */
function railIn(f: Free, raw: unknown, round: Free): void {
  if (!Array.isArray(raw) || raw.length !== RAIL_NUMBERS || !raw.every(isNum) || round === f) return;
  const [a, e, px, py, pz, qx, qy, qz, m0, n, at, m, by] = raw as number[];
  const rail: Orbit | null = readRail({ a, e, px, py, pz, qx, qy, qz, m0, n });
  if (rail !== null && m > 0 && by > 0) Object.assign(f, { rail, railAt: at, railM: m, railBy: by, railOf: round.id });
}

/**
 * What was saved put into a galaxy just made: its time, its systems, what was added (the room grows to hold it all). The
 * body the camera is held on is answered, when there is one.
 */
export function putBack(galaxy: StarState, saved: SavedGalaxy, bodies: unknown): Free | null {
  const sb = galaxy.sb;
  const count = galaxy.systems.length;
  putEdits(galaxy, saved);
  galaxy.t = saved.t;
  galaxy.simT = saved.t;
  // (ONE WORLD CLOCK: its days and weather with it; one saved before had none of its own, and takes its orbits'.)
  galaxy.heldT = 0 - saved.t;
  galaxy.heldAir = 0 - saved.t;
  galaxy.heldClock = galaxy.clock - (saved.day ?? saved.t);
  galaxy.along = saved.along;
  for (const row of saved.systems) {
    const k = row[0];
    if (!whole(k, 0, count) || !whole(row[7], WHOLE, DWARF + 1) || !(row[8] > 0)) continue;
    for (let d = 0; d < 3; d += 1) {
      sb.off[k * 3 + d] = row[1 + d];
      sb.vel[k * 3 + d] = row[4 + d];
    }
    if (row[7] !== WHOLE) {
      sb.how[k] = row[7];
      galaxy.agedDwarf[k] = 0;
    }
    sb.grown[k] = row[8];
  }
  sb.moving = saved.moving.filter((k, i) => whole(k, 0, count) && saved.moving.indexOf(k) === i);
  // Bodies added stood among suns in other places if the layout has moved them since: let go, cleanly (the suns pushed or
  // blown up are kept by their number, so they are still right; the camera held on a body goes with the bodies).
  const stranded = saved.layout !== LAYOUT_VERSION;
  const raws: unknown[] = !stranded && Array.isArray(bodies) ? bodies.slice(0, MOST_FREE_EVER) : [];
  const list = raws.map(readBody);
  sb.free = list.filter((body): body is Free => body !== null);
  // (Each with a number of its own, as `addFree` gives: by it a kept one finds what it goes round, and a card its body after a rewind.)
  for (const f of sb.free) f.id = sb.nextId = (sb.nextId ?? 1) + 1;
  raws.forEach((raw, i) => {
    const f = list[i];
    if (f === null || !isPlain(raw)) return;
    if (raw.look !== undefined) f.look = readLook(raw.look);
    const round = whole(raw.round, 0, list.length) ? list[raw.round] : null;
    if (round !== null) railIn(f, raw.rail, round);
  });
  // MOON HOLD: the moons saved held by their planet are held again (`moonOf` the planet's place, `held` the system).
  raws.forEach((raw, i) => {
    const moon = list[i];
    if (moon === null || !isPlain(raw) || !whole(raw.moonOf, 0, list.length) || !whole(raw.held, 0, count)) return;
    const planet = list[raw.moonOf];
    if (planet === null || planet === moon) return;
    const system = list.filter((f, j): f is Free => f !== null && isPlain(raws[j]) && (raws[j] as Record<string, unknown>).held === raw.held);
    linkMoon(sb, moon, { planet, system, k: raw.held });
  });
  sb.mostFree = Math.max(sb.mostFree, sb.free.length);
  sb.touched = sb.free.length > 0 || saved.systems.length > 0;
  return saved.hold === null ? null : (list[saved.hold.body] ?? null);
}
