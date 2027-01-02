/**
 * LAND FOR EVERYBODY, FINDING IT (`LAND_MARK`, a switch of its own, off): the world whose land lies ready wears a mark, on the web and in its galaxy, in the signs and words the map has already: HOME's dotted ring (`cyclical/map-marks.ts`; one
 * ring, where HOME has two), the letters and the dotted line at the edge that show the way to the light (`cyclical/light-way.ts`), and the ground's own word LAND. Off the screen the line points to it and says how far; in its galaxy the word says how far it is from the eye, which grows less as one nears. Quiet: nothing moves.
 * It goes when one is on the way to the world itself, when what is left of its time is shorter than a fall and a look round, and wherever the land can't be had.
 */
import { measuresAt } from './cyclical/cosmology';
import type { OmegaState } from './cyclical/dive';
import { galaxySeed } from './cyclical/galaxies';
import { LY_PER_UNIT } from './cyclical/layout';
import { drawLightWay, lightWay, WORDS } from './cyclical/light-way';
import { edged, MAP_MARKS, MARK_INK, RING, ring, ringRadius } from './cyclical/map-marks';
import { LETTER, wordCells, wordWidth } from './cyclical/map-words';
import { lyWords } from './cyclical/readout';
import { H, W } from './cyclical/rails';
import { dotAt, dotZoom, panesShown, UNIVERSE_LY, type CyclicalState } from './cyclical/sim';
import { distanceShare } from './cyclical/width-words';
import { dye, mix, pixel, type EngineEnv, type Palette } from './engine';
import { LAND_MARK, LAND_NOW, type HourWorld } from './land-for-all';
import { galaxyCameraOf, inFrameDrawn, orbitTime, type StarState } from './starfieldplus/sim';
import { NEAR_PLANE, placeOnOrbit, project, type Camera, type Projected } from './starfieldplus/universe';

/** The word; the ring's least radius (cells), so that a point too wears one. */
export const SAYS = 'LAND', LEAST = 6;

/** Which dot of the web its galaxy is, looked for once a cycle: -1, none any more. */
const DOTS = new WeakMap<object, { galaxy: number; dot: number }>();
export function dotOf(state: CyclicalState, one: HourWorld): number {
  const had = DOTS.get(state.cycle), m = state.cycle.matter; if (had !== undefined && had.galaxy === one.galaxy) return had.dot;
  let dot = -1; for (let i = 0; i < m.n && dot < 0; i += 1) if (galaxySeed(state.u, state.n, m, i) === one.galaxy) dot = i;
  DOTS.set(state.cycle, { galaxy: one.galaxy, dot }); return dot;
}
/** Whether there is time left for it, at the share `f` of its universe. */
export const timeFor = (one: HourWorld, f: number): boolean => f >= (one.from ?? 0) && ((one.until ?? 1) - f) * one.minutes >= LAND_MARK.left;

/** On which side of it its words stood last. */
const SIDE_OF = new WeakMap<CyclicalState, number>();
const at = { x: 0, y: 0, z: 0 }, on: Projected = { sx: 0, sy: 0, depth: 0 }, eye: Camera = { x: 0, y: 0, z: 0 } as Camera;
/** Where the world is in the galaxy's picture (cells; `depth` under NEAR_PLANE: behind one), which way it lies, and how far (light years). */
function inGalaxy(galaxy: StarState, one: HourWorld, env: EngineEnv): { sx: number; sy: number; r: number; seen: boolean; dx: number; dy: number; ly: number } | null {
  const system = galaxy.systems[one.system], planet = system?.planets[one.planet]; if (system === undefined || planet === undefined || planet.gone === true) return null;
  const k = one.system; placeOnOrbit(planet, orbitTime(galaxy, k), at); const { off } = galaxy.sb;
  inFrameDrawn(galaxy, system.x + off[k * 3] + at.x, system.y + off[k * 3 + 1] + at.y, system.z + off[k * 3 + 2] + at.z, k, at);
  const c = galaxy.camera, p = project(c, at.x, at.y, at.z, env.w, env.h, on), d = [at.x - c.x, at.y - c.y, at.z - c.z], g = galaxyCameraOf(galaxy, eye);
  return { sx: p.sx, sy: p.sy, r: Math.max(1, (planet.radius * c.focal) / Math.max(NEAR_PLANE, p.depth)), seen: p.depth >= NEAR_PLANE, dx: d[0] * c.rx + d[1] * c.ry + d[2] * c.rz, dy: -(d[0] * c.ux + d[1] * c.uy + d[2] * c.uz), ly: Math.hypot(system.x - g.x, system.y - g.y, system.z - g.z) * LY_PER_UNIT };
}
/** A ring round it and its words beside that, or the line at the edge that points there with the same words. */
function mark(cosmos: CyclicalState, pixels: Uint32Array, palette: Palette, env: EngineEnv, cell: number, ground: number, it: { dot: number; x: number; y: number; r: number; bold: boolean; shown: boolean; dx: number; dy: number; says: string[] }): void {
  const { w, h } = env, ink = mix(ground, dye(palette, 'moon-ink'), MARK_INK.home);
  if (!it.shown || it.x < 0 || it.y < 0 || it.x >= w || it.y >= h) { const way = lightWay(cosmos, env, cell, { dot: it.dot, dx: it.dx, dy: it.dy, says: it.says }); if (way !== null) drawLightWay(cosmos, pixels, palette, env, cell, ground, way); return; }
  ring(pixels, w, h, it.x, it.y, it.r, ink, ground, it.bold ? 2 : 1);
  // (Its letters as tall as the way's: never under what is easily read.)
  const size = Math.max(1, Math.ceil(WORDS.tall / (LETTER.h * cell))), wide = Math.max(...it.says.map(wordWidth)) * size, tall = (it.says.length * (LETTER.h + 2) - 2) * size, out = Math.round(it.r) + 2 + 2 * size, cells = new Set<number>(), X = Math.round(it.x), Y = Math.round(it.y);
  // (Beside it where the least lies under it: a word mustn't cover what is there to be seen. Where it stood last it stays unless another side is far emptier.)
  const sides = [[X + out, Y - Math.round((LETTER.h * size) / 2)], [X - out - wide, Y - Math.round((LETTER.h * size) / 2)], [X - (wide >> 1), Y + out], [X - (wide >> 1), Y - out - tall]].map(([x, y], n) => { let light = x < 0 || y < 0 || x + wide > w || y + tall > h ? 1e9 : n * 20; for (let b = Math.max(0, y - 2); b < Math.min(h, y + tall + 2); b += 1) for (let a = Math.max(0, x - 2); a < Math.min(w, x + wide + 2); a += 1) { const c = pixels[b * w + a]; if (c !== ground) light += ((c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255)) / 255; } return { x, y, light }; });
  const had = SIDE_OF.get(cosmos), best = sides.reduce((a, b) => (b.light < a.light ? b : a)), stays = had !== undefined && sides[had].light < best.light * 2 + 60 ? had : sides.indexOf(best); SIDE_OF.set(cosmos, stays); const { x: x0, y: y0 } = sides[stays];
  it.says.forEach((text, n) => { const across = wordWidth(text); for (const c of wordCells(text, 0, 0, across, LETTER.h)) for (let k = 0; k < size * size; k += 1) { const x = x0 + (c % across) * size + (k % size), y = y0 + (n * (LETTER.h + 2) + Math.floor(c / across)) * size + Math.floor(k / size); if (x >= 0 && x < w && y >= 0 && y < h) cells.add(y * w + x); } });
  edged(pixels, w, h, cells, ink, ground);
}
/** Its mark now, if it has one (`cyclical/dive.ts` asks, over the finished picture). */
export function drawLandMark(state: OmegaState, pixels: Uint32Array, palette: Palette, env: EngineEnv, cell: number): void {
  const { one, there } = LAND_NOW, { cosmos, galaxy } = state; if (one === null || there || !MAP_MARKS.on || cosmos.n !== one.n || !timeFor(one, cosmos.rails.f)) return;
  const ground = env.ground === undefined || env.ground === 0 ? pixel(0, 0, 0) : env.ground;
  if (state.rung !== 'galaxy' || galaxy === null) {
    const dot = panesShown(cosmos) === 1 ? dotOf(cosmos, one) : -1; if (dot < 0 || cosmos.rails.matterIn[dot] === 1) return;
    const p = dotAt(cosmos, dot, env), { cam } = cosmos.root, { matterX, matterY, f } = cosmos.rails, near = (d: number, span: number): number => d - span * Math.round(d / span), dx = near(matterX[dot] - cam.x, W), dy = near(matterY[dot] - cam.y, H), far = Math.hypot(dx, dy);
    // (How far is said only while it isn't in the picture, by the line that points there: across the map from the middle of the view, which is no smaller for rolling in on it.)
    const off = p.x < 0 || p.y < 0 || p.x >= env.w || p.y >= env.h;
    mark(cosmos, pixels, palette, env, cell, ground, { dot, x: p.x, y: p.y, r: Math.max(LEAST, ringRadius(cosmos, dot, RING.home)), bold: dotZoom(cosmos, dot) < 8, shown: true, dx, dy, says: off && measuresAt(f).size ? [SAYS, lyWords(far * UNIVERSE_LY * distanceShare(f))] : [SAYS] }); return;
  }
  if (state.seed !== one.galaxy) return;
  // (In its own system light years are no measure: the word alone.)
  const its = inGalaxy(galaxy, one, env); if (its === null) return;
  mark(cosmos, pixels, palette, env, cell, ground, { dot: state.dot, x: its.sx, y: its.sy, r: Math.max(LEAST, its.r + 3), bold: false, shown: its.seen, dx: its.dx, dy: its.dy, says: galaxy.visit?.system === one.system ? [SAYS] : [SAYS, lyWords(its.ly)] });
}
