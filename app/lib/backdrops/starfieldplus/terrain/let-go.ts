/**
 * WORLDS LET GO: the ground of the last few worlds stays, the others' goes. A world looked at is some 10 to 17 MB (its river net 6.6, its tiles up to 8, its clouds, the world itself 1.2), and
 * every one ever looked at was kept. What goes is made again from its seed when one comes back, the same to the last cell, by the very road of a first visit (`globe.ts` `madeSome`, a slice a
 * picture); only an edited world itself is put aside (`TerrainState.aside`), for its seed does not know the edit.
 *
 * A galaxy one has left gets a new sky when one comes back to it, but the old sky is still held here and there on the page: all its ground goes, once one is in another.
 *
 * Which stay: the one followed or flown to, always, and the one whose colour is being learnt (`own-ink.ts`); then those followed last. Those made only for their colour from afar go first.
 */
import { LAND } from '../../fly-the-land';
import type { StarSystem } from '../universe';
import { BAKE_MS, type TerrainState, dropDrawer, terrainWorld } from './globe';
import type { World } from './planet';
import { TILE, type WorldTiles, bakeSome } from './tiles';

/**
 * How many bytes of worlds may stay. The heaviest world there can be is 17 MB, so whoever goes to and fro between any two finds both, and a third as most worlds are.
 * `waits`: over so many times that, one goes even while a flight or a fall is on (who flies on and on without ever arriving).
 */
export const WORLDS_KEPT = { bytes: 40_000_000, waits: 2 };
/** The world itself, its noises and its climate's means. */
const WORLD_BYTES = 1_200_000;
/** A tile's rows: height, slope, own fine slope, kind, and the slope its kinds go by. */
const tileBytes = (wt: WorldTiles): number => {
  const [t] = wt.roots;
  return t === undefined ? 0 : t.height.byteLength + t.slope.byteLength + t.raw.byteLength + t.biome.byteLength + t.biomeSlope.byteLength + TILE;
};
function groundBytes(wt: WorldTiles | undefined): number {
  if (wt === undefined) return 0;
  let all = wt.count * tileBytes(wt);
  for (const row of Object.values(wt.rivers)) if (ArrayBuffer.isView(row)) all += row.byteLength;
  return all;
}
/** What is kept of a world, in bytes. */
export function worldBytes(ts: TerrainState, w: World): number {
  const seen = ts.seen.get(w.key);
  return WORLD_BYTES + groundBytes(seen?.tiles) + (seen?.detail.byteLength ?? 0) + groundBytes(ts.made?.get(w.key)) + (ts.madeDetail?.get(w.key)?.byteLength ?? 0);
}

/** Every sky whose worlds have ground, and the step (of any of them) it last moved in: one that has stood still for STILL steps, while another moved, has been left. (Two may move side by side.) */
const moved = new Map<TerrainState, number>();
let steps = 0;
const STILL = 120;
function leftOne(ts: TerrainState): TerrainState | null {
  moved.set(ts, (steps += 1));
  for (const [each, at] of moved) if (steps - at > STILL) return each;
  return null;
}
/** The world of a galaxy that goes next: those never followed first, then the one followed longest ago. */
function nextOf(ts: TerrainState, key: string): [string, World] | null {
  const may = (k: string): boolean => k !== key && k !== ts.learns && k !== ts.retune?.key && (ts.worlds.get(k) ?? null) !== null;
  const goes = [...ts.worlds.keys()].find((k) => ts.followed?.has(k) !== true && may(k)) ?? [...(ts.followed ?? [])].find(may);
  const w = goes === undefined ? null : (ts.worlds.get(goes) ?? null);
  return goes === undefined || w === null ? null : [goes, w];
}

/** One world's ground let go. Edited by hand (or about to be made again for it), the world itself is put aside. */
function letGo(ts: TerrainState, key: string, w: World): void {
  if (ts.firstWorlds?.has(key) === true || ts.turning?.has(key) === true) (ts.aside ??= new Map()).set(key, w);
  else {
    ts.madeFrom?.delete(key);
    ts.relook?.delete(key);
  }
  if (ts.rest !== undefined && ts.rest.seen === ts.seen.get(w.key)) ts.rest = undefined;
  dropDrawer(ts, w.key);
  ts.worlds.delete(key);
  ts.seen.delete(w.key);
  ts.made?.delete(w.key);
  ts.madeDetail?.delete(w.key);
  (ts.gone ??= new Set()).add(key);
}

/**
 * A world flown back to is asked for as one sets off, a slice a step, and then its rivers (at the first visit they come while its colour is learnt, which is known by now): so it is there
 * as soon as it was the first time. True once it has both.
 */
function madeAgain(ts: TerrainState, systems: readonly StarSystem[], system: number, planet: number, clock: number): boolean {
  const w = terrainWorld(ts, systems, system, planet);
  // (Known and none: EDIT has made it a world without ground meanwhile, so nothing comes. Not known yet: it is being made.)
  if (w === null) return ts.worlds.has(`${system}:${planet}:-1`);
  const wt = ts.seen.get(w.key)?.tiles ?? ts.made?.get(w.key);
  if (wt === undefined || wt.rivers.baked) return true;
  bakeSome(wt, clock, BAKE_MS, () => performance.now(), ts.frame);
  return wt.rivers.baked;
}

/**
 * A step's share of it (`step.ts`): at most one world goes. `to`: the planet followed or flown to. `rests`: neither a flight nor a fall is on.
 */
export function keepWorlds(ts: TerrainState, systems: readonly StarSystem[], to: { system: number; planet: number } | null, rests: boolean, clock: number): void {
  const key = to === null || to.planet < 0 ? '' : `${to.system}:${to.planet}:-1`;
  const followed = (ts.followed ??= new Set());
  if (key !== '' && to !== null) {
    // (Last of the row: followed last.)
    followed.delete(key);
    followed.add(key);
    if (ts.gone?.has(key) === true && madeAgain(ts, systems, to.system, to.planet, clock)) ts.gone.delete(key);
  }
  // (With FLY THE LAND's key worlds are drawn from afar by what is kept of them, and one of them is not of its seed: there all stay.)
  if (LAND.hand !== null) return;
  const old = leftOne(ts);
  if (old !== null && rests) {
    old.learns = old.retune = undefined;
    const goes = nextOf(old, '');
    if (goes === null) {
      moved.delete(old);
      dropDrawer(old);
    } else letGo(old, ...goes);
    return;
  }
  let all = 0;
  for (const w of ts.worlds.values()) if (w !== null) all += worldBytes(ts, w);
  if (all <= WORLDS_KEPT.bytes * (rests ? 1 : WORLDS_KEPT.waits)) return;
  const goes = nextOf(ts, key);
  if (goes !== null) letGo(ts, ...goes);
}
