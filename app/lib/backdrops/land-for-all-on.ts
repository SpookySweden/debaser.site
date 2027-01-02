/**
 * LAND FOR EVERYBODY, the hand (`./land-for-all-watch.ts` sends for it once one is in the galaxy of the hour's world): the land made ahead for a world that is in this universe by itself, laid over today's while one goes there. The parts are FLY THE
 * LAND's (`./fly-the-land-on.ts`: its files, its light, its ball, its patches). What is other here:
 *  - NOTHING IS PUT ANYWHERE. The world is the body that is there, at its hour, turning, going round its own sun; the land lies in the body's own frame; the page never jumps.
 *  - TODAY'S GROUND STANDS UNTIL THE NEW ONE CAN, and wherever it can't. `share` says how much of the new one is over it (0 to 1). It goes up only from 100 km and higher, so never under somebody's feet; where the new one can no more, it goes
 *    back the same way, and at once where the card is gone.
 *  - Everything but the small sheet can be let go (`drop`) and taken again (`take`).
 */
import { CARE, lastHand, letGo } from './last-hand';
import type { LandHand } from './fly-the-land';
import { opened } from './fly-the-land-file';
import { COMES, FOOT, Files, SEEN, STAND, WAITS, before, bootUp, lightsIn, makePatches, mapIn, unit, type Head, type MapHead, type Place, type Turn } from './fly-the-land-on';
import { LightNow, frameAt, litOver, type Lights } from './starfieldplus/terrain/round/light-now';
import { RULES, type HourWorld } from './land-for-all';
import { GROWS } from './land-living';
import type { OmegaState } from './cyclical/dive';
import type { TerrainCamera } from './starfieldplus/terrain/camera';
import { SHOWN } from './starfieldplus/terrain/land-at';
import { layClouds } from './land-for-all-clouds';
import { liesAt } from './land-for-all-door';
import type { World } from './starfieldplus/terrain/planet';
import { terrainWorld, type GlobeView } from './starfieldplus/terrain/globe';
import { isGrown } from './starfieldplus/terrain/grown/pieces';
import { readPaper, type PaperHead, type SharesHead } from './starfieldplus/terrain/grown/record-file';
import { AFAR, SAMPLES, cellsOf, drawAfar, type From } from './starfieldplus/terrain/round/afar';
import { LandHelpers } from './starfieldplus/terrain/round/land-helper';
import { Near, type Things } from './starfieldplus/terrain/round/near';
import { Round, tallAt, type Look } from './starfieldplus/terrain/round/round';
import { CORE, RADIUS, dot, type Eye, type Three } from './starfieldplus/terrain/round/squares';
import { drawnBy, scratch } from './starfieldplus/draw-lists';
import { bodiesOf } from './starfieldplus/layers';
import type { StarState, TerrainView } from './starfieldplus/state';
import { pixel, type Palette } from './engine';

/** Which world it is, and its files where it has any. `hour` null: ANY LIVING WORLD (`./land-living.ts`): nothing was made ahead, all of it is grown here, and one comes down where one points, as on today's ground. */
export type Goal = { galaxy: number; system: number; planet: number; hour: HourWorld | null };

export type AllHand = LandHand & {
  /** Its land begun to be grown, out of nothing but the World itself (a goal without files). */
  grows: () => void;
  /** The first four files as they came. */
  take: (first: Record<string, ArrayBuffer>) => void;
  /** ...of which only its small sheet is put on, while one is no nearer than its galaxy: no thread, no card. */
  dress: (first: Record<string, ArrayBuffer>) => void;
  /** Everything but the small sheet let go: threads, squares, all that lies on the card. */
  drop: () => void;
  /** False: the card or a helper is gone, or the pictures were too slow on this visit: nothing is to be taken. */
  readonly wants: boolean;
  /** Whether there is anything but that sheet. */
  readonly holds: boolean;
};
const SAME: Turn = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** Under the terrain camera the small ball stands in for land that has been let go and is on its way again, down to here (metres). */
const STANDS_IN = 1.6e6;
/** No clouds overhead while one is above them: they come in from 12 km down and are whole at 8. (Today's come in from 140, for its ground is seen from no lower than 19.) */
const OVERHEAD = { from: 12_000 / RADIUS, fade: 4000 / RADIUS };
/** ONE COMES DOWN AT THE LANDING: over the land one is taken there at so many of one's own heights a second at the most, the look comes round so fast (radians a second), and one is let no lower than so much of the way that is left (and never so high that the orbit takes one back). */
const GLIDES = 1.2, LOOKS_ROUND = 0.8, OFF = 0.7, LIFTS = 1.8;
/** The small sheets of living worlds that have been begun (18 KB each), by galaxy, system and planet: whoever comes to one of them sees its new ball from the first point on. */
const SHEETS = new Map<string, Uint16Array>(), SHEETS_KEPT = 48;
const nameOfGoal = (g: Goal): string => `${g.galaxy}/${g.system}/${g.planet}`;
export const dressed = (g: Goal): boolean => SHEETS.has(nameOfGoal(g));
/** How often the pictures were too slow in this session, over all worlds. */
let slowVisits = 0;

/** Whether the file's world is the one in the sky: what its land was made from, against the body as it is now (an EDIT changes it). */
export function fits(one: HourWorld, place: Place, world: World, galaxy: StarState): boolean {
  if (world.kind !== one.kind || world.seed !== one.id) return false;
  const sys = bodiesOf(galaxy.systems)[one.system], body = sys?.bodies.find((b) => b.planet === one.planet && b.moon === -1), its = place.world.body;
  const like = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  return body !== undefined && body.kind === its.kind && like(body.radius, its.radius) && like(body.air, its.air) && like(body.starDistance, its.starDistance) && like(sys.suns[0].heat, place.world.sun.heat);
}
/** How many cells wide to a side its disc was in the last picture of its galaxy (0: it wasn't drawn). */
function wideNow(galaxy: StarState, one: Goal): number {
  if (drawnBy.is === galaxy) for (const n of scratch.order) if (scratch.kind[n] === 1 && scratch.system[n] === one.system && (scratch.which[n] - 1) % 16 === one.planet) return scratch.rad[n];
  return 0;
}
/** `v` turned about the unit way `a`. */
const turnedBy = (v: ArrayLike<number>, a: Three, w: number): Three => {
  const c = Math.cos(w), s = Math.sin(w), k = (a[0] * v[0] + a[1] * v[1] + a[2] * v[2]) * (1 - c);
  return [v[0] * c + (a[1] * v[2] - a[2] * v[1]) * s + a[0] * k, v[1] * c + (a[2] * v[0] - a[0] * v[2]) * s + a[1] * k, v[2] * c + (a[0] * v[1] - a[1] * v[0]) * s + a[2] * k];
};
const cross = (a: ArrayLike<number>, b: ArrayLike<number>): Three => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const apart = (a: ArrayLike<number>, b: ArrayLike<number>): number => Math.atan2(Math.hypot(...cross(a, b)), a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);

export function makeAllHand(one: Goal, more: ((name: string) => Promise<ArrayBuffer>) | null, refuse: (why: string, forGood?: boolean) => void): AllHand {
  const patches = makePatches(), { hour } = one, living = hour === null, FROM = living ? GROWS.from : RULES.from, SLOW = living ? GROWS : RULES, its_ = (n: string): boolean => hour?.files[n] !== undefined;
  let boot: Awaited<ReturnType<typeof bootUp>> = null;
  /** What stays; and what can be let go and come again. `turn`: which taking this is (what comes late from one that was let go is thrown away). */
  let sheet: Uint16Array | null = (hour === null ? SHEETS.get(nameOfGoal(one)) : null) ?? null, place: Place | null = null;
  let files: Files | null = null, round: Round | null = null, things: Near | null = null, grow: ((w: World) => void) | null = null, brings = false, rest: (() => void) | null = null, turn = 0;
  let mine: World | null = null, fitted: World | null = null;
  /** `ready`: the card has drawn all of the ball once. `share`: how much of the new land is over today's; `came`: it has been wholly there. */
  let ready = false, rises = false, share = 0, came = false, over = 0, tired = false, dead = false;
  let gone = 0, last = 0, drawn = false, up = Infinity, fence: { gl: WebGL2RenderingContext; sync: WebGLSync; whole: boolean } | null = null;
  let eye: Eye | null = null, owes = false, ground = NaN;
  const hours = new LightNow(), points = new LightNow(), aside = new LightNow();

  /* ---- Taking and letting go. */
  const drop = (): void => {
    turn += 1; if (over_ !== null) giveBack(over_.c); round?.helpers?.end(); files?.end(); if (round !== null) { round.lost(); letGo(); }
    files = null; round = null; things = null; rest = null; grow = null; ready = false; fence = null; over = 0; eye = null; owes = false; hours.anew(); aside.anew(); ground = NaN; SHOWN.land = null; held = null;
    Object.assign(SEEN, { eye: null, look: null, round: null, files: null, camera: null, land: false, come: 0, afar: null });
  };
  /** Nothing more of it, from this very picture on. `forGood`: of no other world either. */
  const stop = (because: string, forGood = true): void => { SEEN.failed = because; dead = true; share = 0; drop(); refuse(because, forGood); };
  /** Its small sheet alone, and where its land was made: all that its ball is drawn with until the card is ready. */
  const worn = async (first: Record<string, ArrayBuffer>, late: () => boolean): Promise<Awaited<ReturnType<typeof opened>> | null> => {
    const [small, ball] = await Promise.all([opened(first['small.bin']), opened(first['ball.bin'])]); if (small.body.byteLength !== SAMPLES * 2) throw new Error('small.bin is another sheet');
    if (late()) return null; if (sheet === null) sheet = new Uint16Array(small.body); place = (JSON.parse(ball.head) as { place: Place }).place; return ball;
  };
  const failed = (e: unknown): void => { drop(); refuse(e instanceof Error ? e.message : String(e)); };
  const dress = (first: Record<string, ArrayBuffer>): void => { const its = turn, late = (): boolean => its !== turn || dead; worn(first, late).catch((e: unknown) => { if (!late()) failed(e); }); };
  const take = (first: Record<string, ArrayBuffer>): void => {
    const its = (turn += 1), late = (): boolean => its !== turn; files = new Files(); const own = files;
    const load = async (): Promise<void> => {
      const ball = await worn(first, late); if (ball === null) return;
      const [inks, shares] = await Promise.all([opened(first['paper.bin']), opened(first['shares.bin'])]); boot = await bootUp(); if (late()) return;
      const told = JSON.parse(ball.head) as { place: Place; heads: Head[]; more?: string[]; things?: string; map?: string; stands?: string }, paper = readPaper(JSON.parse(inks.head) as PaperHead, inks.body), withMap = (name: string): boolean => name[0] >= '2' && told.map !== undefined && its_(told.map);
      own.map((name) => { const [l, f, i, j] = name.split('/').map(Number); return l < 2 ? paper(l, f, i, j) : null; });
      // (Squares of level 2 and finer have their inks in a file of the way down: they come with it, or a plain one would stand among the map's.)
      own.add(told.heads, ball, (n) => !withMap(n));
      brings = told.things !== undefined && its_(told.things);
      // (The rest is grown out of the world AS THE PAGE HAS IT, so that its coasts are those one saw from afar: as soon as that has been made.)
      grow = (w): void => { grow = null; if (boot !== null) own.grow({ made: w }, { head: JSON.parse(shares.head) as SharesHead, body: shares.body }); };
      rest = (): void => {
        rest = null; const there = (n: string | undefined): n is string => n !== undefined && its_(n);
        const go = async (): Promise<void> => {
          if (there(told.map)) { const m = await opened(await (more as NonNullable<typeof more>)(told.map)); if (late()) return; own.map(mapIn((JSON.parse(m.head) as { heads: MapHead[] }).heads, m.body)); }
          if (told.heads.some(([n]) => withMap(n))) own.add(told.heads, ball, withMap);
          // (METRE's trees and great stones, for all that grows where one lands: a square of level 8 without them would stay bare, so then it is left out and grown here.)
          const stood = there(told.stands); if (stood) { const s = await opened(await (more as NonNullable<typeof more>)(told.stands as string)); if (late()) return; const { life, dry, seed, squares } = JSON.parse(s.head) as { life: number; dry: number; seed: number; squares: [name: string, stones: number, trees: number][] }, at = new Map<string, [number, number, number]>(); let o = 0; for (const [n, a, b] of squares) { at.set(n, [o, a, b]); o += (a + b) * 8; } own.map((name) => { const w = at.get(name); return w === undefined ? null : { stands: { stones: new Float64Array(s.body.slice(w[0], w[0] + w[1] * 8)), trees: new Float64Array(s.body.slice(w[0] + w[1] * 8, w[0] + (w[1] + w[2]) * 8)), life, dry, seed } }; }); }
          for (const name of (told.more ?? []).filter(there)) { const f = await opened(await (more as NonNullable<typeof more>)(name)); if (late()) return; own.add((JSON.parse(f.head) as { heads: Head[] }).heads, f, (n) => stood || brings || n[0] !== '8'); }
          if (!there(told.things) || boot === null) return;
          const raw = await (more as NonNullable<typeof more>)(told.things); if (late()) return; const t = boot.startThings();
          const got = await new Promise<Things | null>((ok) => { const end = (v: Things | null): void => { t.terminate(); ok(v); }; t.onmessage = (e: MessageEvent<Things | null>) => end(e.data); t.onerror = (e) => { e.preventDefault(); end(null); }; t.postMessage(raw, [raw]); });
          if (!late() && got !== null) things = new Near(got);
        };
        go().catch(() => undefined); // (What is missing of the way down is grown here, plainer until it has come.)
      };
      loaded = true;
    };
    loaded = false; load().catch((e: unknown) => { if (!late()) failed(e); });
  };
  let loaded = false;
  /** ANY LIVING WORLD: its six coarsest squares first, and its small sheet with them; then what the picture asks for. Without threads nothing is grown, and today's ground stays. */
  const grows = (): void => {
    if (dead || files !== null) return; const its = (turn += 1), own = (files = new Files()); loaded = false; brings = false; rest = null;
    bootUp().then((b) => { if (its !== turn) return; boot = b; if (b === null) { stop('no threads'); return; } grow = (w): void => { grow = null; own.grow({ made: w }, null); }; loaded = true; }, (e: unknown) => { if (its === turn) failed(e); });
  };

  /* ---- The light and the eye. */
  const lookNow = (g: Three, L: Lights, way: Three, palette: Palette, world: World): Look => hours.now(g, way, palette, L.heat ?? world.sunHeat ?? 0.4, world.thick, L);
  const drawer = (look: Look): Round => {
    if (round === null) { round = new Round(files as Files, look); ready = false; over = 0; ground = NaN; if (boot !== null) round.helpers = new LandHelpers(files as Files, boot.startLand); round.anywhere = !brings; }
    if (things !== null) { round.near = things; things = null; } round.look = look; SEEN.round = round; SEEN.files = files; return round;
  };
  /** The card is never asked for a second picture before it has drawn the first, until the land is ready: nobody waits for it. */
  const rested = (): boolean => { if (fence === null) return true; const { gl, sync, whole } = fence; if (gl.isContextLost()) return true; if (gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED) return false; gl.deleteSync(sync); fence = null; if (whole) ready = true; return true; };
  const drew = (its: Round): void => { if (its.drawn.length > 0) over += 1; const { card } = CARE, sync = card?.fenceSync(card.SYNC_GPU_COMMANDS_COMPLETE, 0) ?? null; if (card !== null && sync !== null) { card.flush(); fence = { gl: card, sync, whole: over > 0 && (its.told.waiting === 0 || (!living && over > 60)) }; } };
  /** A picture by the card over `behind`; null: none (it isn't through with its own programs yet, or it is gone and all of this with it). */
  const byCard = (behind: ImageData, it: Eye, its: Round): { picture: OffscreenCanvas; gl: WebGL2RenderingContext } | null => {
    let gl: WebGL2RenderingContext | null = null, failed = false;
    const picture = lastHand(behind, (on) => { gl = on; try { its.prepare(on, it, gone); its.draw(on, it); } catch { failed = true; } }, null);
    if (picture === null && !CARE.waits) stop('no card'); else if (failed) stop('the card would not draw'); else if (picture !== null && CARE.lost()) stop('the card was lost');
    return dead || picture === null || gl === null ? null : { picture, gl };
  };

  /* ---- The ball, before the terrain camera. */
  const stands = new WeakMap<World, { stood: Pick<GlobeView, 'r' | 'away' | 'lx' | 'ly' | 'lz' | 'spin' | 'tilt' | 'frame' | 'palette'>; point: number | null }>(), POINT = 3;
  let empty: ImageData | null = null, bytes = new Uint8Array(0);
  /** The card's ball laid into the cells of `to`. False: not yet. */
  const cardBall = (d: From, look: Look, r: number, to: Uint32Array | null, w: number, h: number): boolean => {
    const its = drawer(look), high = (Math.hypot(...d.at) - 1) * RADIUS, aside = (d.cx - w / 2) * d.cell, below = (d.cy - h / 2) * d.cell, lean = (v: Three, by: number): Three => [v[0] - by * d.ahead[0], v[1] - by * d.ahead[1], v[2] - by * d.ahead[2]];
    const it: Eye = { at: d.at.map((v) => v * RADIUS) as Three, right: lean(d.right, -aside), down: lean(d.down, -below), ahead: d.ahead, cell: d.cell, w, h, tall: tallAt(high), rest: 0, up: high };
    if (empty === null || empty.width !== w || empty.height !== h) empty = new ImageData(w, h);
    const x0 = Math.max(0, Math.floor(d.cx - r * 1.03 - 3)), y0 = Math.max(0, Math.floor(d.cy - r * 1.03 - 3)), x1 = Math.min(w, Math.ceil(d.cx + r * 1.03 + 3)), y1 = Math.min(h, Math.ceil(d.cy + r * 1.03 + 3)), wide = x1 - x0, tall = y1 - y0; if (wide <= 0 || tall <= 0) return ready;
    if (!ready && !rested()) return false;
    const got = byCard(empty, it, its); if (got === null) return false;
    if (!ready || to === null) { if (!ready) drew(its); return false; }
    const { gl } = got; if (bytes.length < wide * tall * 4) bytes = new Uint8Array(wide * tall * 4); gl.readPixels(x0, h - y1, wide, tall, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    if (CARE.lost()) { stop('the card was lost'); return false; }
    for (let y = 0; y < tall; y += 1) for (let x = 0, o = (tall - 1 - y) * wide * 4, k = (y0 + y) * w + x0; x < wide; x += 1, o += 4, k += 1) {
      const a = bytes[o + 3]; if (a === 0) continue;
      const was = to[k], left = (255 - a) / 255; to[k] = pixel(Math.min(255, Math.round(bytes[o] + (was & 255) * left)), Math.min(255, Math.round(bytes[o + 1] + ((was >>> 8) & 255) * left)), Math.min(255, Math.round(bytes[o + 2] + ((was >>> 16) & 255) * left)));
    }
    return true;
  };
  /** A ball drawn beside the page's own cells, waiting to be laid over today's by the patch. */
  let beside: { cells: Uint32Array; x0: number; y0: number; x1: number; y1: number; on: boolean } | null = null;

  /* ---- The camera over it. */
  let over_: TerrainView | null = null, floor = 0, steered = false, going = false, waits = false, aimed = NaN, asked = NaN, held: { g: Three; t: Three } | null = null, kept: { g: Three; t: Three } | null = null;
  const placeOf = (c: TerrainCamera): { g: Three; t: Three } => ({ g: [c.gAim[0], c.gAim[1], c.gAim[2]], t: [c.tAim[0], c.tAim[1], c.tAim[2]] });
  /** The camera's own floor given back, and one who stood lower lifted to it. */
  const giveBack = (c: TerrainCamera): void => { if (floor > 0 && c.floor !== floor) { c.floor = floor; c.lhAim = Math.max(c.lhAim, Math.log(floor)); } };
  const overLand = (t: TerrainView, p: Place | null): void => {
    const c = t.c, h = Math.exp(c.lh), dt = Math.min(0.1, gone); SEEN.camera = c; c.floor = STAND / RADIUS;
    if (Number.isNaN(aimed)) { aimed = asked = c.lhAim; steered = p !== null; going = waits = false; held = kept = null; }
    // ONE FALLS THERE by the wheel, until a hand has slid the land or a key has walked: the land goes by beneath one, never faster than a look can follow.
    // (A roll more, asked for as low as one can be, changes the place alone; while one is still coming down there it is a roll. Once one stands there it is a step.)
    const lands = c.lhAim <= Math.log(c.floor) + 1e-9 && (up > STAND * 1.005 || (held !== null && apart(held.g, c.g) * RADIUS > 0.5));
    if (c.held !== null || t.turning || (going && held !== null && c.lhAim === aimed && !lands && apart(held.g, c.gAim) > 1e-9)) steered = going = false;
    // (A roll goes toward what the pointer is on, which moves the place too: on the way to the landing it doesn't.)
    if (going && held !== null) { c.gAim.set(held.g); c.tAim.set(held.t); }
    // ANY LIVING WORLD: a roll goes toward what the pointer is on, and moves the place too. While the height waits for its land it mustn't: whoever rolled on slid hundreds of kilometres aside, always over land that had to be grown first, and never came down.
    if (p === null && kept !== null && waits && c.held === null && c.lhAim < aimed) { c.gAim.set(kept.g); c.tAim.set(kept.t); }
    if (c.lhAim < aimed && steered) { going = true; t.sun = null; }
    if (c.lhAim !== aimed) asked = c.lhAim > aimed ? c.lhAim : asked + c.lhAim - aimed;
    let left = 0;
    if (going && p !== null) {
      left = apart(c.gAim, p.at);
      if (left > 1e-12) { const a = cross(c.gAim, p.at), l = Math.hypot(...a), axis: Three = l < 1e-14 ? unit(cross(c.gAim, Math.abs(c.gAim[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])) : [a[0] / l, a[1] / l, a[2] / l], by = Math.min(left, GLIDES * h * dt); c.gAim.set(turnedBy(c.gAim, axis, by)); c.tAim.set(turnedBy(c.tAim, axis, by)); left -= by; }
      // (Its look comes round as one nears; slower from high up, where the camera lifts it at the same time: together never over two degrees in a picture.)
      if (left < h * 2) { const [e, n] = frameAt(p.at), to = [0, 1, 2].map((k) => Math.cos(p.yaw) * e[k] + Math.sin(p.yaw) * n[k]) as Three, g = [...c.gAim] as unknown as Three, w = apart(c.tAim, to), s = Math.sign(dot(cross(c.tAim, to), g)) || 1; if (w > 1e-9) c.tAim.set(turnedBy(c.tAim, g, s * Math.min(w, LOOKS_ROUND * Math.min(1, 0.03 / h) * dt))); }
      held = placeOf(c);
    }
    const under: Three = [c.g[0], c.g[1], c.g[2]], finest = Math.min(files?.finest(under) ?? 0, round?.closeReady !== true ? 7 : 8), land = finest >= 8 ? c.floor : (WAITS * ((2 / 4 ** finest) * RADIUS)) / CORE / RADIUS, off = going ? Math.min(1.2, OFF * left) : 0, /* (Who rolled in while the page still swung round to the day comes in low and far away: lifted, but no faster than a look can follow.) */ least = Math.max(c.floor, land, off > h ? Math.min(off, h * LIFTS) : off);
    asked = Math.max(Math.log(c.floor), asked); c.lhAim = aimed = Math.max(asked, Math.log(least)); waits = asked < aimed - 1e-9; if (p === null) kept = placeOf(c); files?.waitsAt(asked < aimed && (files?.finest(under) ?? 8) < 8 ? under : null);
    c.idle = Math.min(c.idle, 1);
    if (up < FOOT && c.held === null && !lands) { const d = [0, 1, 2].map((k) => c.gAim[k] - c.g[k]), far = Math.hypot(...d) * RADIUS, most = Math.max(1, up * 0.6); if (far > most) { for (let k = 0; k < 3; k += 1) c.gAim[k] = c.g[k] + (d[k] * most) / far; const l = Math.hypot(...c.gAim); for (let k = 0; k < 3; k += 1) c.gAim[k] /= l; if (going) held = placeOf(c); } }
  };

  /* ---- The pace: pictures too slow, for three seconds. */
  let paces: [at: number, ms: number][] = [], shownAt = 0;
  const pace = (): void => {
    const now = performance.now(), ms = now - shownAt; shownAt = now; if (share < 1 || !ready || ms > 1000) { paces = []; return; }
    paces.push([now, ms]); while (paces.length > 0 && now - paces[0][0] > SLOW.slowFor) paces.shift();
    if (paces.length < 4 || now - paces[0][0] < SLOW.slowFor * 0.9) return;
    const s = paces.map(([, v]) => v).sort((a, b) => a - b); if (s[s.length >> 1] <= SLOW.slow) return;
    paces = []; tired = true; slowVisits += 1; SEEN.failed = 'too slow'; if (slowVisits >= SLOW.visits) SEEN.failed = 'too slow for this session';
  };

  const hand: AllHand = {
    take, drop, dress, grows,
    get holds() { return files !== null; },
    get wants() { return !dead && !tired; },
    small(world, view) {
      if (dead || sheet === null || !world || world !== mine || share < 1) return false;
      if (view.r < AFAR.point) stands.set(world, { stood: view, point: null });
      return view.r >= AFAR.point;
    },
    bare(world) { return !dead && !!world && world === mine && share >= 1; },
    deck(world) { return !dead && world === mine && share >= 1 ? OVERHEAD : null; },
    ink(world) {
      const its = world ? stands.get(world) : undefined; if (dead || sheet === null || !world || world !== mine || share < 1 || its === undefined) return null;
      if (its.point !== null) return its.point; const { stood } = its;
      const { lx, ly, lz } = stood, l = Math.hypot(lx, ly, lz) || 1, side = 2 * POINT + 4, cells = new Uint32Array(side * side), sum = [0, 0, 0]; let many = 0;
      for (let k = 0; k < 9; k += 1) {
        const cx = POINT + 1.5 + (k % 3) / 3, cy = POINT + 1.5 + Math.floor(k / 3) / 3, d = before({ ...stood, cx, cy, r: POINT, away: Math.max(60, stood.away), camera: undefined }, SAME); cells.fill(0);
        drawAfar(cells, side, side, sheet, points.now(litOver(unit(d.at), d.sun, 60), d.ahead, stood.palette, world.sunHeat ?? 0.4, world.thick, { sun: d.sun, heat: null, two: null, nights: [] }), d);
        for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1) { const c = cells[y * side + x], u = (x + 0.5 - cx) / POINT, v = (y + 0.5 - cy) / POINT, deep = 1 - u * u - v * v; if (c === 0 || deep <= 0 || u * lx + v * ly - Math.sqrt(deep) * lz < 0.13 * l) continue; sum[0] += c & 255; sum[1] += (c >>> 8) & 255; sum[2] += (c >>> 16) & 255; many += 1; }
      }
      return many === 0 ? null : (its.point = pixel(Math.round(sum[0] / many), Math.round(sum[1] / many), Math.round(sum[2] / many)));
    },
    step(given) {
      const now = performance.now(), dt = SEEN.dt ?? Math.min(0.1, Math.max(0, (now - last) / 1000)); if (SEEN.dt === null) last = now; gone = dt;
      const state = given as OmegaState, galaxy = state.seed === one.galaxy && state.rung !== 'cosmos' ? state.galaxy : null; mine = galaxy?.terrain.worlds.get(`${one.system}:${one.planet}:-1`) ?? null;
      const visit = galaxy?.visit ?? null, followed = visit !== null && visit.system === one.system && visit.planet === one.planet, t = followed ? (visit.terrain ?? null) : null; up = t === null ? Infinity : Math.exp(t.c.lh) * RADIUS;
      if (dead) return given;
      files?.tidy(); // (files nobody reads any more are closed, helpers nobody wants anything of end)
      if (hour !== null && mine !== null && place !== null && fitted !== mine) { if (galaxy === null || !fits(hour, place, mine, galaxy)) { stop('another body', false); return given; } fitted = mine; }
      // (Changed by a hand it is another World: its land is grown anew, and today's stands meanwhile.)
      if (living && mine !== null && fitted !== mine) { if (!isGrown(mine)) { stop('no seas and no rain', false); return given; } if (fitted !== null) { drop(); sheet = null; SHEETS.delete(nameOfGoal(one)); came = rises = false; share = 0; grows(); } fitted = mine; }
      // (Its World is the page's own, made by the page's own hand a little each step; only sooner than a wide ball would ask for it. Never in the place of another that is being made.)
      if (mine === null && galaxy !== null && (sheet !== null || living) && !tired && (galaxy.terrain.making === undefined || galaxy.terrain.making.key === `${one.system}:${one.planet}:-1`)) terrainWorld(galaxy.terrain, galaxy.systems, one.system, one.planet);
      if (mine !== null && grow !== null) grow(mine);
      if (living && sheet === null && files !== null && loaded && grow === null) { files.ask([]); const its = files.get(0, 5, 0, 0)?.small; if (its !== undefined) { sheet = its; SHEETS.set(nameOfGoal(one), its); if (SHEETS.size > SHEETS_KEPT) SHEETS.delete(SHEETS.keys().next().value as string); } }
      if (!followed && tired && slowVisits < SLOW.visits) tired = false; // (a new visit)
      if (files?.failed || round?.helpers?.failed === true) { tired = true; slowVisits = SLOW.visits; SEEN.failed = 'a helper ended'; }
      // How much of it is over today's.
      const falls = t === null ? 0 : (t.c.lhAim - t.c.lh) * (1 - Math.exp(-(COMES * 2) / 0.35)), high = t === null || (up >= FROM && up * Math.exp(Math.min(0, falls)) >= FROM);
      const lies = ready || (came && sheet !== null && (t === null || up > STANDS_IN)), can = !tired && lies;
      // STILL A POINT: nothing of it has been seen, so nothing need be exchanged. It is the new one from now on. (Who has seen today's ball gets the new one by the patch.)
      if (galaxy !== null && mine !== null && fitted === mine && sheet !== null && !tired && t === null && share < 1 && wideNow(galaxy, one) < AFAR.point) { share = 1; came = true; }
      if (drawn && galaxy !== null) { if (can && high) rises = true; if (!can) rises = false; if (rises) share = Math.min(1, share + gone / COMES); else if (!can) share = Math.max(0, share - gone / COMES); if (share >= 1) came = true; }
      drawn = false; SEEN.come = share; if (tired && share <= 0 && files !== null) drop();
      if (t !== null && t !== over_) { over_ = t; floor = t.c.floor; aimed = NaN; }
      if (t === null) { over_ = null; eye = null; }
      const shown = t !== null && share >= 1 && ready && (living || place !== null);
      if (t !== null) { if (rest !== null && loaded) rest(); if (shown) overLand(t, place); else { giveBack(t.c); aimed = NaN; } }
      if (shown && SHOWN.land === null && files !== null) {
        const own = files; SHOWN.land = (w, x, y, z, wide, to) => w === mine && liesAt(own, x, y, z, wide, to);
      } else if (!shown) SHOWN.land = null;
      return given;
    },
    afar(world, view, pixels, w, h) {
      if (beside !== null) beside.on = false;
      if (dead || world !== mine || view.inks !== undefined) return false;
      // (Not the one that is followed, or drawn out of sight for its colour: its small sheet once the new land has been over it, else as ever.)
      if (!Number.isFinite(view.away) || w <= 64) { if (sheet === null || share < 1) return false; const d = before(view, SAME), L = lightsIn(view, d.sun, SAME); d.sun = L.sun; drawAfar(pixels, w, h, sheet, aside.now(litOver(unit(d.at), d.sun, Math.hypot(...d.at)), d.ahead, view.palette, world.sunHeat ?? 0.4, world.thick, L), d); return true; }
      drawn = true; if (view.camera !== undefined && (ready || !came)) return false; // (the terrain camera's own way: `takes`)
      if (sheet === null || (files === null && !came)) return false;
      const d = before(view, SAME), r = cellsOf(d), L = lightsIn(view, d.sun, SAME); d.sun = L.sun; const look = lookNow(litOver(unit(d.at), d.sun, Math.hypot(...d.at)), L, d.ahead, view.palette, world); Object.assign(SEEN, { afar: { d, r, look }, look });
      if (view.camera === undefined) pace();
      // (The card is busy with its programs meanwhile, out of sight.)
      const can = loaded && grow === null && files !== null && !tired; if (share <= 0) { if (can && !ready && view.camera === undefined) cardBall(d, look, r, null, w, h); return false; }
      const to = share >= 1 ? pixels : (beside !== null && beside.cells.length === pixels.length ? beside.cells : new Uint32Array(pixels.length)); if (to !== pixels) to.set(pixels);
      const laid = can && view.camera === undefined && (!ready || r > AFAR.from) && cardBall(d, look, r, ready ? to : null, w, h); if (dead) return false;
      if (!laid) drawAfar(to, w, h, sheet, look, d);
      if (view.camera === undefined) layClouds(world, view, d, r, to, w, h); // (today's own, in both, so none of them goes with the old ball)
      stands.set(world, { stood: view, point: null }); SEEN.pictures += 1;
      if (view.camera !== undefined) this.takes(world, view, w, h);
      if (to === pixels) return true;
      beside = { cells: to, x0: Math.max(0, Math.floor(d.cx - r * 1.1 - 4)), y0: Math.max(0, Math.floor(d.cy - r * 1.1 - 4)), x1: Math.min(w, Math.ceil(d.cx + r * 1.1 + 4)), y1: Math.min(h, Math.ceil(d.cy + r * 1.1 + 4)), on: true };
      return false;
    },
    over(world, pixels, w, h) {
      if (beside === null || !beside.on || world !== mine) return; beside.on = false; patches.ready(w, h); const { cells, x0, y0, x1, y1 } = beside, turnOf = patches.turn(), to = share * 256;
      for (let y = y0; y < y1; y += 1) for (let x = x0, k = y * w + x0; x < x1; x += 1, k += 1) if (turnOf[k] < to) pixels[k] = cells[k];
    },
    takes(world, view, w, h) {
      if (dead || world !== mine || view.inks !== undefined || files === null || !loaded || grow !== null || view.frame === undefined || view.fovHalf === undefined || view.camera === undefined || tired && share <= 0) return null;
      drawn = true; if (share <= 0 && ready && up < FROM) return null; // (lower than that nothing comes, so nothing is drawn for it)
      const M = view.frame, b = view.camera, sun = unit([0, 1, 2].map((r) => M[r * 3] * view.lx + M[r * 3 + 1] * view.ly + M[r * 3 + 2] * view.lz) as Three), L = lightsIn(view, sun, SAME);
      const away = Math.hypot(b.px, b.py, b.pz), g: Three = [b.px / away, b.py / away, b.pz / away], high = Math.max(STAND * 0.5, (away - 1) * RADIUS), tall = tallAt(high);
      const want = files.height(g, Math.max(0, Math.min(10, Math.ceil(Math.log((2 * RADIUS) / CORE / Math.max(0.05, high / 60)) / Math.log(4)))));
      ground = Number.isNaN(ground) || Math.abs(want - ground) < 1e-3 ? want : ground + (want - ground) * (1 - Math.exp(-gone / (Math.abs(want - ground) > 3 ? 0.4 : 0.12)));
      const r = RADIUS + ground * tall + high, ahead: Three = [b.fx, b.fy, b.fz];
      const it: Eye = (eye = { at: [g[0] * r, g[1] * r, g[2] * r], right: [b.rx, b.ry, b.rz], down: [b.dx, b.dy, b.dz], ahead, cell: Math.tan(view.fovHalf) / view.r, w, h, tall, rest: 0, up: high });
      const look = lookNow(litOver(g, L.sun, away), L, ahead, view.palette, world); drawer(look); Object.assign(SEEN, { eye, look });
      owes = ready && share >= 1; if (!owes) { patches.ready(w, h); return null; }
      // (The page's ball a little smaller than the land's, or it stands out past it by a cell.)
      const top = Math.max(r, RADIUS + high) / RADIUS, rim = Math.asin(1 / top) - 1.5 * it.cell;
      return 1 / Math.sin(rim) - away;
    },
    show(context, image) {
      const it = eye, owed = owes, its = round; eye = null; owes = false; if (dead || it === null || its === null) return owed ? 'again' : 'old';
      if (!owed && !ready && !rested()) return 'old';
      const got = byCard(image, it, its); if (got === null) return owed ? 'again' : 'old';
      if (!ready) { drew(its); return 'old'; }
      pace();
      if (!owed) { if (share <= 0) return 'old'; context.putImageData(image, 0, 0); patches.lay(context, got.picture, share); SEEN.pictures += 1; return 'shown'; }
      context.globalCompositeOperation = 'copy'; context.imageSmoothingEnabled = false; context.drawImage(got.picture, 0, 0); context.globalCompositeOperation = 'source-over';
      if (CARE.lost()) { stop('the card was lost'); return 'again'; }
      SEEN.land = true; SEEN.pictures += 1; return 'shown';
    },
  };
  return hand;
}
