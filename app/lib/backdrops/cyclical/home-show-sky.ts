import { dye, mix, type DYES, type Palette, type Reading } from '../engine';
import { sunRadiusOf, WHOLE } from '../starfieldplus/powers';
import { galaxyCameraOf, type StarState } from '../starfieldplus/sim';
import { NEAR_PLANE, project, type Camera, type Projected } from '../starfieldplus/universe';
import { BREATH_RING } from './home-arrival';
import { lifeOfWorld, readShowAction, SHOW_READINGS, showAt, sunLifeLine, type HomeShow, type ShowCount, type ShownWorld, type SunShow } from './home-show';

/**
 * HOME's LIFE and ENTROPY keys, the sky's half (LIFE-LAYER.md §15.1 steps 3 and 4): light and dots over HOME's suns, at the
 * moment the TIMELINE's clock shows. Nothing here moves or is kept but which of the two is shown. `dive.ts` calls it.
 */

/** What is kept for a sky: what it shows, and the last moment worked out (one picture and its readings ask for the same one). */
type Worlds = ReadonlyMap<number, Pick<ShownWorld, 'facts'>>;
type Kept = { show: HomeShow; years: number; worlds: Worlds | null; home: number; on: string; suns: SunShow[]; count: ShowCount };
const KEPT = new WeakMap<object, Kept>();
const NONE: ShowCount = { green: 0, stirring: 0, worlds: 0, room: 0, suns: 0 };

/** Takes the page's word on what to show; false when the action is not one. It is no touch: the view's drift goes on. */
export function takeShow(sky: object, action: string): boolean {
  const show = readShowAction(action);
  if (show === undefined) return false;
  const kept = KEPT.get(sky);
  if (kept === undefined) KEPT.set(sky, { show, years: NaN, worlds: null, home: -1, on: '', suns: [], count: NONE });
  else kept.show = show;
  return true;
}

/** HOME's worlds as a list (made once for each sky's). */
const LISTS = new WeakMap<Worlds, ShownWorld[]>();
function listOf(worlds: Worlds): ShownWorld[] {
  let list = LISTS.get(worlds);
  if (list === undefined) LISTS.set(worlds, (list = [...worlds].map(([key, { facts }]) => ({ key, facts }))));
  return list;
}

export const homeShowOf = (sky: object): HomeShow => KEPT.get(sky)?.show ?? 'off';

/** The moment and place asked about: HOME's galaxy, its worlds, the suns on its chart, the home picked (its key, -1 none), the universe's age. */
export type ShowAsk = { galaxy: StarState; worlds: Worlds; count: number; home: number; years: number };

/** The suns to light and their counts, worked out once a moment. */
function workedOut(sky: object, ask: ShowAsk): Kept | null {
  const kept = KEPT.get(sky);
  if (kept === undefined || kept.show === 'off') return null;
  const { sb } = ask.galaxy;
  // Which suns are out: the SKY dial's first so many, and any it must not hide (the sim's own rule, `sunOn`), less any that is
  // no longer whole: swallowed (not drawn), or blown apart (its planets thrown off it, so nothing is left round it).
  let spent = 0;
  for (let k = 0; k < sb.how.length; k += 1) if (sb.how[k] !== WHOLE) spent += 1;
  const on = `${ask.count} ${sb.pinTop} ${spent}`;
  if (kept.years !== ask.years || kept.worlds !== ask.worlds || kept.home !== ask.home || kept.on !== on) {
    Object.assign(kept, { years: ask.years, worlds: ask.worlds, home: ask.home, on }, showAt(listOf(ask.worlds), (k) => (k < ask.count || sb.pins[k] === 1) && sb.how[k] === WHOLE, ask.home, ask.years));
  }
  return kept;
}

/**
 * The lights. LIFE: a sun whose world stirs has a faint blue glow (the sea's, §2's STIRRING), a green one the hue the guide's
 * breath has, and a ring of dots, so it reads by more than its colour. ENTROPY: a wide soft haze, no dots. `size` in the
 * galaxy's own units (its suns lie some 50 apart), so the lights shrink with the galaxy; kept between `least` and `most`
 * cells. `light`: the most mixed in, at the middle.
 */
export const LIGHTS: Readonly<Record<'stirring' | 'green' | 'entropy', { dye: (typeof DYES)[number]; size: number; least: number; most: number; light: number }>> = {
  stirring: { dye: 'light-blue', size: 10, least: 2, most: 5, light: 0.6 },
  green: { dye: 'emerald', size: 12, least: 2, most: 6, light: 0.75 },
  entropy: { dye: 'daffodil', size: 26, least: 2.5, most: 14, light: 0.55 },
};
/** A green sun's dots, at its light's edge: how many, and the least reach (cells) at which there is room for them. */
export const GREEN_DOTS = { dots: 8, from: 3.5 } as const;

/**
 * How much of a light a cell's own brightness keeps off, so it lies mostly on the sky between the suns and never outshines
 * them: a white sun takes a quarter of it, empty sky all of it.
 */
export const SPARE = 0.75;

/** A light on one cell. An empty cell starts from the theme's ground: the ground is painted in after, so a light mixed from black would be a dark spot. */
function shine(pixels: Uint32Array, i: number, ground: number, ink: number, part: number): void {
  const was = pixels[i];
  const bright = Math.max(was & 255, (was >>> 8) & 255, (was >>> 16) & 255) / 255;
  pixels[i] = mix(was === 0 ? ground : was, ink, part * (1 - SPARE * bright));
}

/**
 * The glows of one picture before they are put on it: each cell keeps only the strongest, so suns close together never build
 * up into a solid patch. Emptied as it is put on.
 */
const GLOW = { strength: new Float32Array(0), ink: new Uint32Array(0), cells: new Int32Array(0), count: 0 };

function glowRoom(cells: number): void {
  if (GLOW.strength.length >= cells) return;
  GLOW.strength = new Float32Array(cells);
  GLOW.ink = new Uint32Array(cells);
  GLOW.cells = new Int32Array(cells);
  GLOW.count = 0;
}

/** A soft round light at a place, strongest in the middle and nothing at its edge. */
function addGlow(w: number, h: number, sx: number, sy: number, reach: number, ink: number, light: number): void {
  const [cx, cy] = [Math.round(sx), Math.round(sy)];
  const r = Math.ceil(reach);
  for (let y = Math.max(0, cy - r); y <= Math.min(h - 1, cy + r); y += 1) {
    for (let x = Math.max(0, cx - r); x <= Math.min(w - 1, cx + r); x += 1) {
      const u = 1 - ((x - cx) * (x - cx) + (y - cy) * (y - cy)) / (reach * reach);
      const a = u > 0 ? light * u : 0;
      const i = y * w + x;
      if (a > GLOW.strength[i]) {
        if (GLOW.strength[i] === 0) GLOW.cells[GLOW.count++] = i;
        GLOW.strength[i] = a;
        GLOW.ink[i] = ink;
      }
    }
  }
}

function putGlows(pixels: Uint32Array, ground: number): void {
  for (let n = 0; n < GLOW.count; n += 1) {
    const i = GLOW.cells[n];
    shine(pixels, i, ground, GLOW.ink[i], GLOW.strength[i]);
    GLOW.strength[i] = 0;
  }
  GLOW.count = 0;
}

/** A ring of dots round a place. */
function drawDots(pixels: Uint32Array, w: number, h: number, ground: number, sx: number, sy: number, r: number, dots: number, ink: number, light: number): void {
  for (let n = 0; n < dots; n += 1) {
    const a = (2 * Math.PI * n) / dots;
    const [x, y] = [Math.round(sx + r * Math.cos(a)), Math.round(sy + r * Math.sin(a))];
    if (x >= 0 && x < w && y >= 0 && y < h) shine(pixels, y * w + x, ground, ink, light);
  }
}

const CAMERA: Camera = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, focal: 1, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
const WHERE: Projected = { sx: 0, sy: 0, depth: 0 };

/** The widest glow round a sun come up to, in cells: past this its disc is so large that a dotted ring alone marks it. */
export const SUN_GLOW_MOST = 30;

type Ring = { sx: number; sy: number; reach: number; dots: number; ink: number; part: number };

/**
 * One sun's light, seen through `camera`: its glow added (`putGlows` puts it on) and its ring of dots listed in `rings`.
 * `near`: the camera is up at this sun, so the light goes round its disc rather than shrinking with the galaxy.
 */
function lightSun(sun: SunShow, life: boolean, galaxy: StarState, camera: Camera, near: boolean, palette: Palette, w: number, h: number, rings: Ring[]): void {
  const light = life ? sun.glow : sun.room;
  if (light <= 0) return;
  const system = galaxy.systems[sun.system];
  const k3 = sun.system * 3;
  const { off } = galaxy.sb;
  project(camera, system.x + off[k3], system.y + off[k3 + 1], system.z + off[k3 + 2], w, h, WHERE);
  if (WHERE.depth < NEAR_PLANE) return;
  const kind = !life ? LIGHTS.entropy : sun.green > 0 ? LIGHTS.green : LIGHTS.stirring;
  const disc = near ? (sunRadiusOf(galaxy.sb, system, sun.system) * galaxy.drawnSize * camera.focal) / WHERE.depth : 0;
  const reach = near ? disc + kind.most : Math.min(kind.most, Math.max(kind.least, (kind.size * camera.focal) / WHERE.depth));
  if (WHERE.sx < -reach || WHERE.sx > w + reach || WHERE.sy < -reach || WHERE.sy > h + reach) return;
  const ink = dye(palette, kind.dye);
  if (reach > SUN_GLOW_MOST) {
    const r = disc + BREATH_RING.out;
    rings.push({ sx: WHERE.sx, sy: WHERE.sy, reach: r, dots: Math.round((2 * Math.PI * r) / BREATH_RING.every), ink, part: 0.3 + 0.6 * light });
    return;
  }
  addGlow(w, h, WHERE.sx, WHERE.sy, reach, ink, kind.light * light);
  if (kind === LIGHTS.green && reach >= GREEN_DOTS.from) rings.push({ sx: WHERE.sx, sy: WHERE.sy, reach, dots: GREEN_DOTS.dots, ink, part: sun.green });
}

/** The glows put on, then the rings, so none is lost under a neighbour's glow. */
function putLights(pixels: Uint32Array, w: number, h: number, ground: number, rings: readonly Ring[]): void {
  putGlows(pixels, ground);
  for (const { sx, sy, reach, dots, ink, part } of rings) drawDots(pixels, w, h, ground, sx, sy, reach, dots, ink, part);
}

/**
 * The picture's own part. At GALAXY scale every sun is lit where it is drawn (the galaxy's own camera, so true distances hold);
 * from SYSTEM scale in, each of the visited sun's worlds that is on the screen by a ring of dots just outside it (`planetAt`:
 * where one is drawn), its light brighter the more there is; and at SYSTEM scale that sun too.
 */
export function drawHomeShow(sky: object, ask: ShowAsk, scale: number, planetAt: (system: number, planet: number) => { sx: number; sy: number; r: number } | null, pixels: Uint32Array, palette: Palette, w: number, h: number, ground: number): void {
  const kept = workedOut(sky, ask);
  if (kept === null) return;
  const life = kept.show === 'life';
  const { galaxy } = ask;
  const rings: Ring[] = [];
  glowRoom(w * h);
  if (scale >= 2) {
    const visiting = galaxy.visit?.system ?? -1;
    if (visiting >= 0 && galaxy.sb.how[visiting] !== WHOLE) return;
    // The sun visited keeps its mark: at their true distances its worlds are mostly far off the screen, and their rings with them.
    // At SYSTEM scale only: at a world, the sun may be behind it, and its glow would lie on the world's dark side.
    const own = kept.suns.find((each) => each.system === visiting);
    if (own !== undefined && scale === 2) lightSun(own, life, galaxy, galaxy.camera, true, palette, w, h, rings);
    putLights(pixels, w, h, ground, rings);
    for (const world of listOf(ask.worlds)) {
      if (Math.floor(world.key / 256) !== visiting) continue;
      const now = life ? lifeOfWorld(world, ask.home, ask.years) : null;
      const room = life ? 0 : showAt([world], () => true, -1, ask.years).suns[0]?.room ?? 0;
      const light = now === null ? room : now.glow;
      if (light <= 0) continue;
      const at = planetAt(visiting, world.key % 256);
      if (at === null) continue;
      const { dye: name } = now === null ? LIGHTS.entropy : now.green > 0 ? LIGHTS.green : LIGHTS.stirring;
      const r = at.r + BREATH_RING.out;
      drawDots(pixels, w, h, ground, at.sx, at.sy, r, Math.max(8, Math.round((2 * Math.PI * r) / BREATH_RING.every)), dye(palette, name), 0.3 + 0.6 * light);
    }
    return;
  }
  const camera = galaxyCameraOf(galaxy, CAMERA);
  for (const sun of kept.suns) lightSun(sun, life, galaxy, camera, false, palette, w, h, rings);
  putLights(pixels, w, h, ground, rings);
}

/** The counts for the panel, as quiet readings; none while neither is shown. */
export function showReadings(sky: object, ask: ShowAsk): Reading[] {
  const kept = workedOut(sky, ask);
  if (kept === null) return [];
  const { count } = kept;
  const one = (id: string, label: string, value: number, most: number): Reading => ({ id, label, value, most: Math.max(1, most), quiet: true });
  return [
    one(SHOW_READINGS.green, 'GREEN', count.green, count.worlds),
    one(SHOW_READINGS.stirring, 'STIRRING', count.stirring, count.worlds),
    one(SHOW_READINGS.worlds, 'WORLDS', count.worlds, count.worlds),
    one(SHOW_READINGS.room, 'ROOM', count.room, count.suns),
    one(SHOW_READINGS.suns, 'SUNS', count.suns, count.suns),
  ];
}

/** A sun's hover words while LIFE is shown, with its life added (a planet's say it already: `worldLine`). */
export function withLife(sky: object, ask: ShowAsk, under: readonly [number, number] | null, words: string | null): string | null {
  if (words === null || under === null || under[1] >= 0 || homeShowOf(sky) !== 'life' || ask.galaxy.sb.how[under[0]] !== WHOLE) return words;
  const line = sunLifeLine(listOf(ask.worlds), under[0], ask.home, ask.years);
  return line === null ? words : `${words} · ${line}`;
}
