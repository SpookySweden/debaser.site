import { dye, mix, pixel, type EngineEnv, type Palette } from '../engine';
import type { AtlasStore } from '../starfieldplus/atlas';
import { galaxySeed, HOME_SEED } from './galaxies';
import { OMEGA_VISITS } from './omega-atlas';
import { dotAt, dotZoom, homeDotOf, panesShown, SMUDGE, webOvalOf, type CyclicalState } from './sim';
import { shownScale as scaleAt } from './darkmatter';

/**
 * MAP INTUITIVE N1, HOME AND BEEN-THERE RINGS (Luke, 2026-12-12: "Build all five"; MAP-INTUITIVE.md N1), drawn over the web
 * after its own picture (`dive.ts`'s `renderOmega` calls `drawMapMarks`):
 * - HOME (the dot that started nearest the universe's middle, the one the corner's `HOME ... LY` measures to) wears two
 *   dotted rings at every zoom, round the oval the web draws it with;
 * - HOME off the screen: a short dotted line at the screen's edge points to it (its distance is the corner's words);
 * - a galaxy you have been inside wears one faint dotted ring (the ring a visited sun wears inside a galaxy), until the cycle
 *   turns (its seed with it) or FORGET VISITS. The seeds are kept in this browser (`OMEGA_VISITS`), read once.
 * Dotted rings and a dotted line: tile marks in the theme's moon-ink, not drawings (art.md).
 */

/** Off: no marks over the web (for checks that hold OMEGA's web picture dot for dot against CYCLICAL's own). */
export const MAP_MARKS = { on: true };
/** How far toward moon-ink from the ground: HOME's rings, a visited galaxy's ring, HOME's edge line. */
export const MARK_INK = { home: 0.9, visited: 0.45, edge: 0.8 };
/** HOME's rings: the inner this many cells outside its oval, the outer this many more; a visited ring's gap. */
export const RING = { home: 2, apart: 2, visited: 2, least: 3 };
/** HOME's edge line: cells in from the edge it starts at, and how long it is. */
export const EDGE = { inset: 2, long: 9 };

/** The galaxies gone into (their seeds), as this browser remembers them. */
export const VISITS: { seeds: Set<number>; loaded: boolean; version: number; store: AtlasStore | null } = { seeds: new Set(), loaded: false, version: 0, store: null };

function loadVisits(): void {
  if (VISITS.loaded) return;
  VISITS.loaded = true;
  VISITS.store = OMEGA_VISITS.of();
  VISITS.store?.load((list) => {
    for (const seed of list) VISITS.seeds.add(seed);
    VISITS.version += 1;
  });
}

/** Galaxy `seed` gone into (`dive.ts`'s `dive`): it wears the visited ring from now on. HOME has its own two. */
export function markVisited(seed: number): void {
  loadVisits();
  if (seed === HOME_SEED || VISITS.seeds.has(seed)) return;
  VISITS.seeds.add(seed);
  VISITS.version += 1;
  VISITS.store?.save([seed]);
}

/** FORGET VISITS: no galaxy is ringed any more (HOME's two stay). */
export function forgetVisited(): void {
  loadVisits();
  VISITS.seeds.clear();
  VISITS.version += 1;
  VISITS.store?.save([], true);
}

/** The dots of a cycle that are visited galaxies, worked out again only when the cycle or the visits change. */
const visitedDots = new WeakMap<object, { version: number; dots: number[] }>();
export function visitedDotsOf(state: CyclicalState): number[] {
  const m = state.cycle.matter;
  const kept = visitedDots.get(state.cycle);
  if (kept !== undefined && kept.version === VISITS.version) return kept.dots;
  const dots: number[] = [];
  if (VISITS.seeds.size > 0) for (let i = 0; i < m.n; i += 1) if (VISITS.seeds.has(galaxySeed(state.u, state.n, m, i))) dots.push(i);
  visitedDots.set(state.cycle, { version: VISITS.version, dots });
  return dots;
}

/** A dotted ring round (cx, cy): STARFIELDPLUS's sun ring (`dottedRing`), every dot a cell. */
function ring(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, colour: number): void {
  const dots = Math.max(12, Math.min(400, Math.round(r * 3.1)));
  for (let d = 0; d < dots; d += 1) {
    const a = (d / dots) * Math.PI * 2;
    const x = Math.floor(cx + Math.cos(a) * r);
    const y = Math.floor(cy + Math.sin(a) * r);
    if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = colour;
  }
}

/** The radius a ring round dot `i` sits at outside its drawn oval and the halo round it (`gap` cells out), never under RING.least. */
export function ringRadius(state: CyclicalState, i: number, gap: number): number {
  return Math.max(RING.least, webOvalOf(state, i, dotZoom(state, i)).half * SMUDGE.halo + gap);
}

/**
 * Where HOME's edge line is when HOME is off the screen (null while it is on it): the cell at the edge it starts at, and its
 * direction toward HOME (a unit step); the line runs EDGE.long cells back from there into the screen.
 */
export function homeEdge(state: CyclicalState, env: EngineEnv): { x: number; y: number; ux: number; uy: number } | null {
  const { w, h } = env;
  const p = dotAt(state, homeDotOf(state.cycle), env);
  if (p.x >= 0 && p.x < w && p.y >= 0 && p.y < h) return null;
  const cx = w / 2;
  const cy = h / 2;
  const dx = p.x - cx;
  const dy = p.y - cy;
  const d = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / d, dy / d];
  // Along the line from the middle, to where it meets the screen's edge less the inset.
  const reachX = ux === 0 ? Infinity : (cx - EDGE.inset) / Math.abs(ux);
  const reachY = uy === 0 ? Infinity : (cy - EDGE.inset) / Math.abs(uy);
  const t = Math.min(reachX, reachY);
  return { x: cx + ux * t, y: cy + uy * t, ux, uy };
}

/** The rings and the edge line over the web as drawn: one universe on the screen at full size only, as the corner's HOME is. */
export function drawMapMarks(state: CyclicalState, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  if (!MAP_MARKS.on || panesShown(state) !== 1 || scaleAt(state.rails.f) < 1) return;
  loadVisits();
  const { w, h } = env;
  const ground = state.ground === 0 ? pixel(0, 0, 0) : state.ground;
  const ink = dye(palette, 'moon-ink');
  const visitedInk = mix(ground, ink, MARK_INK.visited);
  for (const i of visitedDotsOf(state)) {
    if (state.rails.matterIn[i] === 1) continue;
    const p = dotAt(state, i, env);
    const r = ringRadius(state, i, RING.visited);
    if (p.x < -r || p.y < -r || p.x > w + r || p.y > h + r) continue;
    ring(pixels, w, h, p.x, p.y, r, visitedInk);
  }
  const home = homeDotOf(state.cycle);
  const edge = homeEdge(state, env);
  if (edge === null) {
    const p = dotAt(state, home, env);
    const homeInk = mix(ground, ink, MARK_INK.home);
    const r = ringRadius(state, home, RING.home);
    ring(pixels, w, h, p.x, p.y, r, homeInk);
    ring(pixels, w, h, p.x, p.y, r + RING.apart, homeInk);
    return;
  }
  // Every other cell back from the edge, toward the middle: a dotted line pointing out at HOME.
  const edgeInk = mix(ground, ink, MARK_INK.edge);
  for (let k = 0; k < EDGE.long; k += 2) {
    const x = Math.floor(edge.x - edge.ux * k);
    const y = Math.floor(edge.y - edge.uy * k);
    if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = edgeInk;
  }
}
