/**
 * TRUE COLOUR (Luke, 2026-12-11: "some planets and stars are changing colour entirely at a distance, its okay sometimes for
 * that to happen tho, like yellow to white"): a planet keeps one colour at every distance.
 *
 * A rocky planet you follow is drawn close up by TERRAIN, in natural land colours (Luke's "Natural, tinted"), so the dot it
 * was from afar, in an ink of its own off the colour wheel, was often another colour altogether: a pink dot, a green world.
 * So from afar it wears the hue of what it shows most of instead (its sea, its sand, its ice, its rock), as vivid as the ink
 * it would have had (coordinator-1211: "Keep it as vivid as today's dots, so a system seen from afar is still a colourful
 * one"). TERRAIN tints its land with that same ink, so worlds of one kind still come out apart, and a green world's sea and
 * forests together give it a teal of its own. Never the mean of everything: blue sea and tan sand make a grey of neither.
 *
 * THE HUE RULE (TERRAIN P4, terrain/hue.ts): a world whose land is drawn in its own colour (fully, or in part: graded) shows
 * that tinted land from afar too: the dot of a world with seas leans from its sea's colour toward it, by the share of dry
 * ground it covers, never further than LEAN (a blend further off is the colour of neither: green land and blue sea make a
 * teal no part of the close-up has). Natural land stays out, as before: from afar it reads as its sea.
 */
import { mix, pixel, type Palette } from '../engine';
import { LOOK } from './edits';
import { bodiesOf } from './layers';
import type { TerrainState } from './terrain';
import { bareInks } from './terrain/alive';
import { BIOME, BIOMES } from './terrain/biome';
import { hueOf, huesApart, shareAt } from './terrain/hue';
import { GROWN } from './terrain/grown/dry';
import { huedPaletteOf, paletteOf, TONES } from './terrain/palette';
import { sharesOf, type First } from './terrain/climate-first';
import { hueWorldOf, worldBasics, type HueWorld, type World, type WorldKind } from './terrain/planet';
import { type StarSystem } from './universe';

type Face = readonly (readonly [number, number])[];
/** What each kind of world shows most of: its biomes, by share. Where there are two faces, the world's own ink picks. */
const FACES: Partial<Record<WorldKind, readonly Face[]>> = {
  ocean: [[[BIOME.SEA, 0.5], [BIOME.DEEP, 0.5]]],
  temperate: [[[BIOME.SEA, 0.5], [BIOME.DEEP, 0.5]], [[BIOME.SEA, 0.41], [BIOME.DEEP, 0.41], [BIOME.FOREST, 0.18]]],
  desert: [[[BIOME.DUNES, 1]]],
  ice: [[[BIOME.SEA_ICE, 0.7], [BIOME.ICE, 0.3]]],
  volcanic: [[[BIOME.BASALT, 1]]],
  metal: [[[BIOME.METAL, 0.6], [BIOME.MIRROR, 0.4]]],
  // (EYE WORLDS: the scorched middle is what its lit side shows most of.)
  eye: [[[BIOME.DUNES, 1]]],
  drowned: [[[BIOME.SEA, 0.5], [BIOME.DEEP, 0.5]]],
  salt: [[[BIOME.SALT, 1]]],
  // (SHATTERED WORLDS: their one rock: its bare slabs are the same, paler: read.ts.)
  shattered: [[[BIOME.BASALT, 1]]],
  airless: [[[BIOME.REGOLITH, 1]]],
};
/** ...and a SALT world whose pans are dried seas (terrain/grown/dry.ts): more mud than salt. */
const DRIED: readonly Face[] = [[[BIOME.MUD, 0.65], [BIOME.SALT, 0.35]]];
/** CLIMATE FIRST: what a world shows most of, by its own shares and not by its name: its largest. (Never the mean of all: see above.) */
function facesOf(f: First): readonly Face[] {
  const { sea, ice, sand, fire: burnt, green: wood } = sharesOf(f);
  const parts: (readonly [number, number])[] = [[BIOME.SEA, sea * 0.5], [BIOME.DEEP, sea * 0.5], [BIOME.SEA_ICE, ice * f.water], [BIOME.ICE, ice * (1 - f.water)], [BIOME.DUNES, sand], [BIOME.BASALT, burnt], [BIOME.FOREST, wood]];
  const most = Math.max(sea, ice, sand, burnt, wood);
  const of = most === sea ? [BIOME.SEA, BIOME.DEEP] : most === ice ? [BIOME.SEA_ICE, BIOME.ICE] : most === sand ? [BIOME.DUNES] : most === burnt ? [BIOME.BASALT] : [BIOME.FOREST];
  const kept = parts.filter(([b]) => (of as readonly number[]).includes(b));
  const all = kept.reduce((sum, [, share]) => sum + share, 0) || 1;
  return [kept.map(([b, share]) => [b, share / all] as const)];
}
/** The land a world with seas shows beside them when the hue rule colours it. */
const LAND_OF: Partial<Record<WorldKind, number>> = { ocean: BIOME.FOREST, temperate: BIOME.FOREST, ice: BIOME.ICE };
/** Land this near grey (its brightest channel less its darkest, of its brightest) has no hue of its own. */
const GREY_LAND = 0.06;
/** The furthest (degrees of hue) a world's dot leans from its sea toward its tinted land. */
const LEAN = 35;
/** A graded world's tinted share of its land is read at this height and sun (hue.ts `shareAt`): a plain under a mid sun. */
const PLAIN_H = 0.7;
const PLAIN_MU = 0.5;

const red = (c: number): number => c & 255;
const green = (c: number): number => (c >>> 8) & 255;
const blue = (c: number): number => (c >>> 16) & 255;

/** What kind of world planet `p` of system `k` is (`terrain/planet.ts`'s own first facts, without making the world). */
export function worldKindOf(ts: TerrainState, systems: readonly StarSystem[], k: number, p: number): WorldKind {
  // (The sky's own body list, the one EDIT writes on the rails: `layers.ts`, `edits.ts`.)
  ts.bodies ??= bodiesOf(systems);
  const sys = ts.bodies[k];
  const body = sys?.bodies.find((b) => b.planet === p && b.moon === -1);
  if (body === undefined) return 'gas';
  return worldBasics(body, sys.suns[0]).kind;
}

/** What the hue rule reads of planet `p` of system `k` (null for a gas giant or a missing body), as TERRAIN makes it. */
export function hueWorldAt(ts: TerrainState, systems: readonly StarSystem[], k: number, p: number): HueWorld | null {
  ts.bodies ??= bodiesOf(systems);
  const sys = ts.bodies[k];
  const body = sys?.bodies.find((b) => b.planet === p && b.moon === -1);
  return body === undefined || body.kind === 'gas' || body.kind === 'anomaly' ? null : hueWorldOf(body, sys.suns[0]);
}

/**
 * The colour a world of `kind` is from afar, its own ink `own` and its sun's `sun`; `hw` (the hue rule's reading of it) when
 * its land may be drawn in its own colour.
 */
export function faceInk(kind: WorldKind, palette: Palette, own: number, sun: number, hw: HueWorld | null = null, bare?: { bears: boolean }): number {
  const faces = hw?.first !== undefined ? facesOf(hw.first) : kind === 'salt' && GROWN.dry ? DRIED : FACES[kind];
  if (faces === undefined) return own;
  const look = hw === null ? 'not' : hueOf(hw).look;
  const inks = (look === 'not' || hw === null ? paletteOf({ seed: 0, kind } as World, palette, { world: own, sun }) : huedPaletteOf(hw, palette, { world: own, sun }));
  const land = bare === undefined ? inks : bareInks(inks, bare.bears, () => paletteOf({ seed: 0, kind } as World, palette, { world: own, sun }));
  // (A green ink's world shows its forests with its sea; any other, its sea.)
  const face = faces.length > 1 && green(own) > red(own) && green(own) > blue(own) ? faces[1] : faces[0];
  let r = 0;
  let g = 0;
  let b = 0;
  for (const [biome, share] of face) {
    // (By day: half its own tone, half its lit one. Land on a hued world as the close-up draws it: wholly its hued half when
    // fully hued, half and half when graded; water is natural in either half.)
    const natural = mix(land[biome * TONES + 2], land[biome * TONES + 3], 0.5);
    const hued = mix(land[(biome + BIOMES) * TONES + 2], land[(biome + BIOMES) * TONES + 3], 0.5);
    const c = look === 'not' ? natural : look === 'fully' || kind === 'shattered' ? hued : mix(natural, hued, 0.5);
    r += red(c) * share;
    g += green(c) * share;
    b += blue(c) * share;
  }
  // A hued world's tinted land beside its sea: how much of the world it covers (the sea is set to cover `water` of it:
  // planet.ts), and no further than LEAN from the sea's own colour.
  const shore = hw?.first !== undefined ? (hw.first.ice > 0.6 ? BIOME.ICE : hw.first.dry > 0.55 ? BIOME.DUNES : BIOME.FOREST) : LAND_OF[kind];
  if (hw !== null && look !== 'not' && hw.hasSea && shore !== undefined && !face.some(([at]) => at === shore)) {
    const tinted = mix(land[(shore + BIOMES) * TONES + 2], land[(shore + BIOMES) * TONES + 3], 0.5);
    const dry = (1 - hw.water) * (look === 'fully' ? 1 : shareAt(hueOf(hw), PLAIN_H, PLAIN_MU));
    const sea = pixel(Math.round(r), Math.round(g), Math.round(b));
    const t = dry / (hw.water + dry);
    const blend = mix(sea, tinted, t);
    const off = huesApart(sea, blend);
    const at = off > LEAN ? mix(sea, tinted, (t * LEAN) / off) : blend;
    r = red(at);
    g = green(at);
    b = blue(at);
  }
  const most = Math.max(r, g, b);
  const least = Math.min(r, g, b);
  if (most - least < GREY_LAND * most) return own;
  // Its hue, as bright and as far from grey as its own ink.
  const top = Math.max(red(own), green(own), blue(own));
  const low = Math.min(red(own), green(own), blue(own));
  const at = (v: number): number => Math.round(low + ((v - least) / (most - least)) * (top - low));
  return pixel(at(r), at(g), at(b));
}

type Kept = { kind: WorldKind; hw: HueWorld | null; look: number; palette: Palette | null; own: number; sun: number; ink: number };
const KEPT = new WeakMap<TerrainState, Map<number, Kept>>();

/**
 * The colour planet `p` of system `k` is drawn in from afar: worked out once, and again only when the inks change, or (BODY
 * EDITOR, caches) when an EDIT on the rails may have changed its kind (a world's TYPE or AIR, its distance out, its sun's
 * heat: `edits.ts`'s LOOK.version moved).
 */
export function trueInk(ts: TerrainState, systems: readonly StarSystem[], k: number, p: number, palette: Palette, own: number, sun: number): number {
  let kept = KEPT.get(ts);
  if (kept === undefined) KEPT.set(ts, (kept = new Map()));
  let known = kept.get(k * 16 + p);
  if (known === undefined) kept.set(k * 16 + p, (known = { kind: worldKindOf(ts, systems, k, p), hw: hueWorldAt(ts, systems, k, p), look: LOOK.version, palette: null, own: 0, sun: 0, ink: 0 }));
  if (known.look !== LOOK.version) {
    const kind = worldKindOf(ts, systems, k, p);
    known.look = LOOK.version;
    // (An edit may change what the hue rule reads too: its air, its sun's heat, its distance out.)
    Object.assign(known, { kind, hw: hueWorldAt(ts, systems, k, p), palette: null });
  }
  if (known.palette !== palette || known.own !== own || known.sun !== sun) Object.assign(known, { palette, own, sun, ink: faceInk(known.kind, palette, own, sun, known.hw) });
  return known.ink;
}

type Bare = { look: number; palette: Palette; own: number; sun: number; ink: number };
const BARE = new WeakMap<TerrainState, Map<number, Bare>>();
/** The colour of planet `p` of system `k` from afar with nothing grown on it yet (`terrain/alive.ts`): its face, in the inks of its bare ground. Worked out once, as `trueInk` is. */
export function bareInk(ts: TerrainState, systems: readonly StarSystem[], k: number, p: number, palette: Palette, own: number, sun: number, bears: boolean): number {
  let kept = BARE.get(ts);
  if (kept === undefined) BARE.set(ts, (kept = new Map()));
  const was = kept.get(k * 16 + p);
  if (was !== undefined && was.look === LOOK.version && was.palette === palette && was.own === own && was.sun === sun) return was.ink;
  const ink = faceInk(worldKindOf(ts, systems, k, p), palette, own, sun, hueWorldAt(ts, systems, k, p), { bears });
  kept.set(k * 16 + p, { look: LOOK.version, palette, own, sun, ink });
  return ink;
}
