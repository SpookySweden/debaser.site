import { dye, type EngineEnv, type Palette } from '../engine';
import type { OmegaState } from './dive';
import { baseOf } from './lift';
import { starsOver, type HaloEye } from './toward-draw';
import { wideOf as haloWide, type Age, type Galaxy } from './toward-halo';
import { STATIONS, type Station, type TowardAsked } from './toward-make';
import { WEB_LY } from './map-width';
import { CYCLICAL_CLOCK } from './sim';
import { inLight, inMaps, MAP_WIDE } from './toward-pull';
import type { Way } from './toward-way';
import { WIDTH, widthAt } from './cosmology';
import { PANE as UNDER, underGoes, underWeb } from './under-pane';
import { newCaster, type Caster } from './web-cast';
import { PAGE } from './web-hold';
import { ease } from './web-ripples';
import { HOUR } from './web-words';

/**
 * FROM THE ROPE TO ONE GALAXY, the page's side: what lies between the map's last roll and the galaxy whole, laid into the picture. The helper that makes the web under the map goes on to a row of pictures from half a doubling to half a doubling
 * (`toward-make.ts`); here the two about where one is are carried to it, each cell by its own depth, and inked as one web; over that its haze, its dwarfs and torn streams. Till they are there the web under the map stays: soft, never black.
 */
export const PANE = {
  /** The web under the map goes over into this between these widths (light-years). */
  comes: [1.25e7, 7.6e6] as readonly number[],
  /** From the first width to the last a picture is made (light-years). */
  from: 1.6e7, to: 1.4e5,
  /** So many steps for a picture that has just come to be all there. */
  rises: 60,
  /** Of the hour that long after it was made, or with the galaxy elsewhere on the screen by so much of its width, they are made again. */
  lasts: 1.5, off: 0.12,
  /** So long they are kept while one is elsewhere (ms). */
  stays: 30_000,
  /** How heavy a galaxy's halo is (suns), and its scale radius against an ordinary spiral's: by kind (Behroozi 2019, from its suns' weight). */
  halo: { dwarf: 1e11, spiral: 1.3e12, giant: 6e12 } as Record<Way['kind'], number>,
  /** When its threads come whole, and from when on none do (minutes of the hour). */
  ages: [15, 31] as readonly number[],
};
type There = { station: Station; age: number };
type Pane = { key: string; way: string; minute: number; off: readonly [number, number]; asked: TowardAsked; done: boolean; /** Which row is coming. */ phase: 1 | 2; out: boolean; failed: number; there: There[]; before: There[]; stars: Float32Array | null; tick: number; caster: Caster };
let pane: Pane | null = null;
export const endToward = (): void => {
  pane = null;
  Object.assign(PAGE, { bytes: 0, makes: false });
  UNDER.left = 1;
};
/** On the map, or among the galaxy's stars: the web under the map is whole again. */
export const towardAway = (): void => {
  UNDER.left = 1;
  // (Nobody has been on this way for a while: its pictures go. They are made again as they were.)
  if (pane !== null && CYCLICAL_CLOCK.now() - pane.tick > PANE.stays) endToward();
};
/** Something is still to come. */
export const towardMakes = (): boolean => pane !== null && !pane.done;
/** For the benches: how far it has come. */
export const towardSays = (): string => (pane === null ? 'nothing asked' : `row ${pane.phase}: ${pane.there.map(({ station }) => (station.wide / 1e6).toFixed(2)).join(' ')} (before: ${pane.before.length})${pane.done ? ', all' : ''}${pane.out ? ', one asked' : ''}${pane.failed > 0 ? ', failed' : ''}; helper ${underGoes() === null ? 'none' : underGoes()?.idle ? (underGoes()?.pin === pane.asked.pin ? 'free' : 'at another galaxy') : 'busy with the map'}`);
/** For the benches. */
export const towardThere = (): number => pane?.there.length ?? 0;

/**
 * ONE MEASURE WITH THE MAP. The web's cloth is counted in maps, and the map spreads as the hour runs: a picture of it at a zoom is so much narrower in light-years early in the hour than late, and holds the same cloth. The helper's light-years are those of the map at its WIDEST; so all
 * that is asked of it, and every width held against one of its pictures, is told in those. (Else the web about the galaxy is another size than the web it takes over from: 1.13 times at minute 24, 1.76 at minute 12.)
 */
const atWidest = (way: Way, f: number): Way => {
  const by = WIDTH.widest / widthAt(f);
  return { ...way, wide: way.wide * by, size: way.size * by, whole: way.whole * by };
};
const between = (v: number, [from, to]: readonly number[]): number => ease(Math.max(0, Math.min(1, Math.log(v / from) / Math.log(to / from))));
/** Which way its disc is turned, from how it stands on the screen: its long half `tilt` from level, `flat` its short half over its long. */
const upOf = ({ tilt: now, turned, flat }: Way): readonly number[] => {
  const s = Math.sqrt(Math.max(0, 1 - flat * flat));
  // (As it stands on the map, whose camera the pictures are made for.)
  const tilt = now - turned;
  return [-Math.sin(tilt) * s, Math.cos(tilt) * s, -flat];
};
const ageAt = (minute: number): Age => (minute < PANE.ages[0] ? 'young' : minute < PANE.ages[1] ? 'grown' : 'old');
/** The widths of the row, the nearest to where one is first, then what one comes to rolling on. */
function widesFrom(wide: number): number[] {
  const all: number[] = [];
  for (let v = PANE.from; v > PANE.to / STATIONS.step; v /= STATIONS.step) all.push(v);
  return all.sort((a, b) => (Math.abs(Math.log(a / wide)) + (a < wide ? 0 : 0.2)) - (Math.abs(Math.log(b / wide)) + (b < wide ? 0 : 0.2)));
}
/** The map's own lens: its picture is as wide as it is far off, by the window's shape. */
const lensOf = (w: number, h: number): number => w / 2 / baseOf(w, h);

function ask(its: Pane): void {
  const goes = underGoes();
  if (its.done || its.out || goes === null || !goes.idle || goes.pin !== its.asked.pin) return;
  its.out = true;
  goes.helper.toward(its.asked, (step) => {
    its.out = false;
    if (step === null || step.failed === true) {
      // (The web under the map was on its way elsewhere: asked again a little later.)
      its.failed = 90;
      return;
    }
    if (step.key !== its.key) return;
    its.done = step.done;
    if (step.stars !== null) its.stars = step.stars;
    if (step.station === null) return;
    // (The whole row takes the quick one's place, once all of it is there.)
    if (step.phase === 2 && its.phase === 1) {
      its.phase = 2;
      if (its.there.length > 0) its.before = its.there;
      its.there = [];
    }
    its.there.push({ station: step.station, age: 0 });
  });
}
/** A picture of a place carried to where one is (`over` in kernel.c). */
function byOf(it: Station, at: readonly number[], turned: number, size: number, focal: number, w: number, h: number): number[] {
  const [c, s] = [Math.cos(turned) / focal, Math.sin(turned) / focal];
  return [0, 0, 1, c, s, (-c * w - s * h) / 2, -s, c, (s * w - c * h) / 2, at[0] - it.at[0], at[1] - it.at[1], it.size - size, it.focal, it.size, (it.deep * it.size * (it.w / 2)) / it.focal];
}
/** On the way there, or nearly: what is wanted is asked for. */
export function towardSoon(state: OmegaState, env: EngineEnv, palette: Palette, seen: Way): void {
  const way = atWidest(seen, state.cosmos.rails.f);
  const { w, h } = env;
  // (By the clock on the wall: the map's own steps stand still while one is in a galaxy's sky.)
  const now = CYCLICAL_CLOCK.now();
  const minute = state.cosmos.rails.f * 60;
  // (Before the map's last zoom the web under it is all there; past that `towardPane` says how much.)
  UNDER.left = 1;
  if (minute < HOUR.from || minute >= HOUR.to) {
    if (pane !== null) endToward();
    return;
  }
  // (Where it is on the screen, before the view turned.)
  const [c0, s0] = [Math.cos(way.turned), Math.sin(way.turned)];
  const [dx, dy] = [way.centre.x - w / 2, way.centre.y - h / 2];
  const off = [dx * c0 + dy * s0, dy * c0 - dx * s0] as const;
  const ground = state.cosmos.ground === 0 ? 0xff000000 : state.cosmos.ground;
  // (Another theme has other dyes: inked anew.)
  const name = `${state.cosmos.u} ${state.cosmos.n} ${way.dot} ${w} ${h} ${ground} ${palette.orchid} ${palette.tangerine}`;
  const moved = pane !== null && Math.max(Math.abs(off[0] - pane.off[0]), Math.abs(off[1] - pane.off[1])) > PANE.off * w;
  if (pane === null || pane.way !== name || Math.abs(minute - pane.minute) > PANE.lasts || (moved && pane.done)) {
    const suns = PANE.halo[way.kind];
    const galaxy: Galaxy = { seed: way.seed, suns, disc: way.size, up: upOf(way), age: ageAt(minute) };
    const key = `${name} ${minute.toFixed(3)} ${off.map(Math.round).join(' ')}`;
    const kept = pane !== null && pane.way === name ? (pane.there.length > 0 ? pane.there : pane.before) : [];
    pane = { key, way: name, minute, off, asked: { key, ly: WEB_LY, palette: { ...palette }, ground, pin: way.dot, galaxy, scale: haloWide(suns) / 12, minute, until: minute, w, h, lens: lensOf(w, h), off, wides: widesFrom(way.wide) }, done: false, phase: 1, out: false, failed: 0, there: [], before: kept, stars: pane !== null && pane.way === name ? pane.stars : null, tick: now, caster: pane?.caster ?? newCaster() };
  }
  const its = pane;
  const steps = env.still === true ? 1000 : Math.max(0, Math.min(30, ((now - its.tick) * 60) / 1000));
  its.tick = now;
  for (const it of its.there) it.age = Math.min(1, it.age + steps / PANE.rises);
  its.failed = Math.max(0, its.failed - Math.max(0.5, steps));
  // (What one comes to next is made first.)
  its.asked = { ...its.asked, wides: widesFrom(way.wide) };
  if (its.failed === 0) ask(its);
  PAGE.makes = !its.done;
  PAGE.bytes = [...its.there, ...its.before].reduce((sum, { station }) => sum + station.ink.byteLength + station.far.byteLength, 0);
}
/** (Its colours are told instead.) */
const NO_LIGHT = new Float32Array(0);
const rgb = (palette: Palette, name: Parameters<typeof dye>[1]): [number, number, number] => [0, 8, 16].map((by) => (dye(palette, name) >>> by) & 255) as [number, number, number];
const mixed = (a: readonly number[], b: readonly number[], t: number): [number, number, number] => a.map((v, i) => v + (b[i] - v) * t) as [number, number, number];
/** How wide a picture is that this one covers (light-years), but for its last soft cells. */
const reaches = (s: Station, w: number): number => (s.wide * (s.w - 40)) / w;
/** How much of the way's own web stands in the picture (the rest is the web under the map). */
export const towardShare = (way: Way | null): number => (way === null ? 0 : WIDE.share);
const WIDE = { share: 0 };
function shareOf(way: Way): number {
  if (pane === null) return 0;
  const most = [...pane.there, ...pane.before].reduce((v, { station, age }) => (reaches(station, pane?.asked.w ?? 1) >= way.wide && station.wide < way.wide * 2.9 ? Math.max(v, pane?.before.some((it) => it.station === station) ? 1 : age) : v), 0);
  return between(way.wide, PANE.comes) * ease(most);
}
/** THE GALAXY STEERED AT, while it is a mark of a few cells: its own light, all of it in so few, so the brightest small thing on its strand: a warm heart in a disc as it lies. It goes as its own picture comes. */
function shine(web: Uint32Array, way: Way, w: number, h: number, share: number, ground: number, heart: readonly number[], disc: readonly number[]): void {
  const much = share * between(way.wide, [1.5e7, 9e6]) * (1 - between(way.wide, [1.9e6, 1.2e6]));
  if (much <= 0) return;
  const long = Math.max(1.5, (way.size / way.wide) * w * 0.8);
  const short = Math.max(0.9, long * way.flat);
  const [c, s] = [Math.cos(way.tilt), Math.sin(way.tilt)];
  const r = Math.ceil(long * 1.6);
  for (let y = Math.max(0, Math.floor(way.centre.y - r)); y <= Math.min(h - 1, way.centre.y + r); y += 1) for (let x = Math.max(0, Math.floor(way.centre.x - r)); x <= Math.min(w - 1, way.centre.x + r); x += 1) {
    const [dx, dy] = [x + 0.5 - way.centre.x, y + 0.5 - way.centre.y];
    const [a, b] = [(dx * c + dy * s) / long, (dy * c - dx * s) / short];
    const q = a * a + b * b;
    const v = much * Math.exp(-1.6 * q);
    if (v < 0.04) continue;
    const t = Math.exp(-5 * q);
    const was = web[y * w + x] || ground;
    let to = 255 << 24;
    for (let k = 0; k < 3; k += 1) {
      const old = (was >>> (k * 8)) & 255;
      to |= Math.max(old, Math.round(old + (disc[k] + (heart[k] - disc[k]) * t - old) * v)) << (k * 8);
    }
    web[y * w + x] = to >>> 0;
  }
}
/** WHERE THERE IS NO PICTURE YET, and the galaxy's own sky has come up, so that the web under the map is no longer drawn: its last picture stays, drawn out as one goes on, soft and dimmer the farther. Never black. */
const LAST: { at: { wide: number; x: number; y: number } | null } = { at: null };
const STAYS = 0.8;
function stays(pixels: Uint32Array, way: Way, w: number, h: number, much: number, ground: number): void {
  const web = underWeb();
  const { at } = LAST;
  if (web === null || at === null || web.length !== w * h) return;
  const by = way.wide / at.wide;
  if (by > 1.05 || by < 0.02) return;
  const [c, s] = [Math.cos(way.turned) * by, Math.sin(way.turned) * by];
  const dims = much * Math.pow(by, 0.35);
  const g = [ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255];
  const floor = ground >>> 0;
  for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) {
    const [dx, dy] = [x + 0.5 - way.centre.x, y + 0.5 - way.centre.y];
    const u = at.x + dx * c + dy * s - 0.5;
    const v = at.y + dy * c - dx * s - 0.5;
    const [a, b] = [Math.floor(u), Math.floor(v)];
    if (a < 0 || b < 0 || a >= w - 1 || b >= h - 1) continue;
    const o = b * w + a;
    const [p, q, r, t] = [web[o] || floor, web[o + 1] || floor, web[o + w] || floor, web[o + w + 1] || floor];
    if (p === floor && q === floor && r === floor && t === floor) continue;
    const [fu, fv] = [u - a, v - b];
    const was = pixels[i] || floor;
    let to = 0xff000000;
    for (let k = 0; k < 3; k += 1) {
      const n = k * 8;
      const l = (((p >>> n) & 255) * (1 - fu) + ((q >>> n) & 255) * fu) * (1 - fv) + (((r >>> n) & 255) * (1 - fu) + ((t >>> n) & 255) * fu) * fv;
      const old = (was >>> n) & 255;
      const its = g[k] + (l - g[k]) * dims;
      to |= (its > old ? its : old) << n;
    }
    pixels[i] = to >>> 0;
  }
}
export function towardPane(pixels: Uint32Array, state: OmegaState, env: EngineEnv, palette: Palette, seen1: Way): void {
  towardSoon(state, env, palette, seen1);
  const way = atWidest(seen1, state.cosmos.rails.f);
  WIDE.share = 0;
  const { w, h } = env;
  if (pane === null) return;
  const its = pane;
  MAP_WIDE.ly = WEB_LY;
  const share = shareOf(way);
  WIDE.share = share;
  // (One web, not two: what this one has taken over the other no longer lays. This one comes up first, then the other goes: both half there at once the light would sag.)
  UNDER.left = 1 - ease(Math.max(0, Math.min(1, (share - 0.45) / 0.55)));
  if (state.rung === 'cosmos') LAST.at = underWeb() === null ? null : { wide: way.wide, x: way.centre.x, y: way.centre.y };
  else if (share < 1) stays(pixels, way, w, h, (1 - share) * STAYS, state.cosmos.ground === 0 ? 0xff000000 : state.cosmos.ground);
  if (share <= 0) return;
  const lens = its.asked.lens;
  const size = inMaps(way.wide) / (2 * lens);
  const focal = w / 2 / lens;
  // (Its own sky turns the view level as one comes to it: all that lies about it turns with it.)
  const [c, s1] = [Math.cos(way.turned), Math.sin(way.turned)];
  const [ox, oy] = [((way.centre.x - w / 2) * size) / focal, ((way.centre.y - h / 2) * size) / focal];
  const at = [-(ox * c + oy * s1), -(oy * c - ox * s1)];
  // The next wider picture, whole; and over it the next narrower, the more the nearer one is to it. What was made before stands till those are there.
  const pick = (list: readonly There[]): { it: There; much: number }[] => {
    // (Only those that cover the window from here, and aren't made for one who stands far off: laid alone a narrower one would show its edge. Till there is one of the new row the old one stands.)
    const sorted = list.filter(({ station: s }) => reaches(s, w) >= way.wide && s.wide < way.wide * 2.9).sort((a, b) => b.station.wide - a.station.wide);
    const i = sorted.filter((it) => it.station.wide >= way.wide * 0.999).length - 1;
    const [far, near] = i < 0 ? [sorted[0], undefined] : [sorted[i], sorted[i + 1]];
    if (far === undefined) return [];
    // (One hands over to the next in the middle third of the way between them; before and after that one alone is enough, and crisper.)
    const t = near === undefined || i < 0 ? 0 : Math.log(far.station.wide / way.wide) / Math.log(far.station.wide / near.station.wide);
    const next = near === undefined ? 0 : ease(Math.max(0, Math.min(1, (t - 0.35) / 0.3)));
    if (near !== undefined && next >= 1) return [{ it: near, much: 1 }];
    return [{ it: far, much: 1 }, ...(near === undefined || next <= 0 ? [] : [{ it: near, much: next }])];
  };
  const old = its.before.length > 0 && !(its.done && its.there.every((it) => it.age >= 1)) ? pick(its.before) : [];
  if (old.length === 0) its.before = [];
  const now = pick(its.there).map(({ it, much }) => ({ it, much: old.length > 0 || much < 1 ? much * ease(it.age) : much }));
  const seen = [...old, ...now];
  if (seen.length === 0) return;
  const { caster } = its;
  const eye = { at: [0, 0, 0], right: [c, -s1, 0], down: [s1, c, 0], ahead: [0, 0, 1], lens } as const;
  const rests = seen.map(({ it: { station: s }, much }) => ({ lit: NO_LIGHT, inked: s.ink, far: s.far, w: s.w, h: s.h, much, by: byOf(s, at, way.turned, size, focal, w, h), whole: true, woven: true }));
  const carried = caster.carry?.(rests, w, h);
  if (carried === undefined) return;
  const ground = state.cosmos.ground === 0 ? 0xff000000 : state.cosmos.ground;
  // (Light over light: the map's own galaxies and the one steered at stand in it. A cell no picture reaches has nothing.)
  const [g0, g1, g2] = [ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255];
  for (let i = 0, o = 0; i < pixels.length; i += 1, o += 4) {
    const r = carried[o];
    const g = carried[o + 1];
    const l = carried[o + 2];
    if (r <= g0 + 0.5 && g <= g1 + 0.5 && l <= g2 + 0.5) continue;
    const under = pixels[i];
    let [a, b, d] = [g0, g1, g2];
    if (under !== 0) {
      a = under & 255;
      b = (under >>> 8) & 255;
      d = (under >>> 16) & 255;
    }
    const x = (g0 + (r - g0) * share + 0.5) | 0;
    const y = (g1 + (g - g1) * share + 0.5) | 0;
    const z = (g2 + (l - g2) * share + 0.5) | 0;
    pixels[i] = (0xff000000 | ((z > d ? z : d) << 16) | ((y > b ? y : b) << 8) | (x > a ? x : a)) >>> 0;
  }
  const halo = its.asked.galaxy;
  const its1: HaloEye = { at: [...at.map(inLight), -inLight(size)], right: eye.right, down: eye.down, ahead: eye.ahead, focal, w, h, size: inLight(size), wide: way.wide };
  const [vellum, rose, amber, pale] = (['vellum', 'light-red', 'tangerine', 'light-blue'] as const).map((name) => rgb(palette, name));
  shine(pixels, way, w, h, share, ground, mixed(amber, vellum, 0.55), halo.age === 'old' ? rose : pale);
  if (its.stars !== null) starsOver(pixels, { stars: its.stars }, its1, [pale, vellum, amber, rose], share, ground);
}
