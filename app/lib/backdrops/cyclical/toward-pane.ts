import { dye, type EngineEnv, type Palette } from '../engine';
import type { OmegaState } from './dive';
import { baseOf } from './lift';
import { starsOver, type HaloEye } from './toward-draw';
import { wideOf as haloWide, type Age, type Galaxy } from './toward-halo';
import { ownAt, STATIONS, type Station, type TowardAsked } from './toward-make';
import { WEB_LY } from './map-width';
import { CYCLICAL_CLOCK } from './sim';
import { inLight, inMaps, MAP_WIDE } from './toward-pull';
import type { Way } from './toward-way';
import { WIDTH, widthAt } from './cosmology';
import { INKS, keptBytes, PANE as UNDER, ROW, underCovers, underGoes, underSlid, underWeb } from './under-pane';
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
  /** Of the quick row only from here: every fourth leaf is another web to the eye, so till then the one that is there stays. */
  quick: [4.2e6, 2.6e6] as readonly number[],
  /** AND NEVER QUICKER THAN SO, in or out, however one rolls or whenever a picture comes: so many steps for all of it. */
  goes: 66,
  /** And from one picture to the next (two steps) the light changes by no more than so for it (on the logarithm). */
  even: 0.05,
  /** And where it has to be quick. */
  quickest: 0.085,
  /** Rolling out, however fast, it begins to give way no sooner than so many times narrower than where its pictures end. */
  ends: 6,
  /** And for one of its own pictures to take another's place. */
  turns: 39,
  /** From the first width to the last a picture is made (light-years). */
  from: 2.27e7, to: 1.4e5,
  /** How the web under the map gets darker near the galaxy (`veilAt`): from this width on (light-years), by that power of it. */
  veils: { from: 1.3e7, by: 1 },
  /** So many steps for a picture that has just come to be all there. */
  rises: 60,
  /** Of the hour that long after it was made, or with the galaxy elsewhere on the screen by so much of its width, they are made again. */
  lasts: 1.5, off: 0.12,
  /** While one is elsewhere (ms): so long its helper keeps its work (some 200 MB) for a row that isn't all there (for one that is it goes at once); and so long the pictures there are stay (2 MB each): whoever has stood among its stars for some minutes rolls out into them. */
  stays: [5_000, 600_000] as readonly number[],
  /** How heavy a galaxy's halo is (suns), and its scale radius against an ordinary spiral's: by kind (Behroozi 2019, from its suns' weight). */
  halo: { dwarf: 1e11, spiral: 1.3e12, giant: 6e12 } as Record<Way['kind'], number>,
  /** When its threads come whole, and from when on none do (minutes of the hour). */
  ages: [15, 31] as readonly number[],
};
type There = { station: Station; age: number; /** Of the row made of all leaves. */ whole: boolean };
type Pane = { key: string; way: string; minute: number; off: readonly [number, number]; asked: TowardAsked; done: boolean; /** Its helper has let its work go. */ rests: boolean; /** Which row is coming. */ phase: 1 | 2; out: boolean; failed: number; there: There[]; before: There[]; stars: Float32Array | null; tick: number; caster: Caster; /** How far the web under the map lies slid for the galaxy (`underSlid`). */ slid: readonly number[]; /** The last finished picture: how bright it was, how far this web had taken over in it, and by how much the light then changes for all of that (its logarithm). */ light: number; was: number; turn: number; /** How far this web has taken over (0 to 1), and the step's share of that. */ gone: number; steps: number; /** Steps since the last picture, how wide one saw then, and how fast that grows (its logarithm, a step). */ moved: number; wide: number; pace: number; /** The picture that stands, and the one that comes over it or that it gives way to: how far. */ stands: There | null; next: { it: There; much: number } | null };
let pane: Pane | null = null;
export const endToward = (): void => {
  if (pane !== null) underGoes()?.helper.away();
  pane = null;
  UNDER.theirs = 0;
  Object.assign(PAGE, { bytes: keptBytes(), makes: false });
  ROW.wanted = false;
  UNDER.left = 1;
};
/** Its helper lets its work go; the pictures stay. */
const laidBy = (its: Pane): void => {
  its.rests = true;
  PAGE.makes = false;
  underGoes()?.helper.away();
};
/** On the map, or among the galaxy's stars: the web under the map is whole again. */
export const towardAway = (): void => {
  UNDER.left = 1;
  ROW.wanted = false;
  // (Nobody has been on this way for a while: its pictures go. They are made again as they were.)
  if (pane === null) return;
  const gone = CYCLICAL_CLOCK.now() - pane.tick;
  if (gone > PANE.stays[pane.there.length + pane.before.length > 0 ? 1 : 0]) endToward();
  else if (!pane.rests && gone > PANE.stays[0]) laidBy(pane);
};
/** Something is still to come. */
export const towardMakes = (): boolean => pane !== null && !pane.done;
/** For the benches: how far it has come. */
export const towardSays = (): string => (pane === null ? 'nothing asked' : `row ${pane.phase}: ${pane.there.map(({ station }) => (station.wide / 1e6).toFixed(2)).join(' ')} of minute ${pane.minute.toFixed(2)} (before: ${pane.before.length})${pane.done ? ', all' : ''}${pane.out ? ', one asked' : ''}${pane.failed > 0 ? ', failed' : ''}; helper ${underGoes() === null ? 'none' : underGoes()?.idle ? (underGoes()?.pin === pane.asked.pin ? 'free' : 'at another galaxy') : 'busy with the map'}`);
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
/**
 * NEAR A GALAXY BLACK IS RIGHT: its strands are wider than the window there, or fall into it as thin streams. The galaxy's own web gets darker so by itself, and the map's, where it still has to stand for that one, about as much (a third of its light is left at 4.2 million light-years, a sixth at 2.1),
 * by nearness alone, in as out.
 */
const veilAt = (wide: number): number => Math.min(1, (wide / PANE.veils.from) ** PANE.veils.by);
/** NO PICTURE IS SHOWN MUCH LARGER THAN IT WAS MADE FOR (`UNDER.blocks`): from the first number on it goes out by its light, evenly, and at the second it is gone. Drawn out farther a web is nothing but blocks. */
const drawnOut = (by: number): number => 1 - between(by, UNDER.blocks);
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
/** The map's own lens: the longer the wider the map has spread by now, and so much farther off stands its eye (`Stand.lens` in `under-pane.ts`). By a shorter one what lies before and behind the galaxy would stand up to a tenth farther out than on the map. */
const lensOf = (w: number, h: number, f: number): number => w / 2 / (baseOf(w, h) * widthAt(f));

function lightOf(ink: Uint32Array, ground: number): number {
  const at = (v: number): number => (77 * (v & 255) + 151 * ((v >>> 8) & 255) + 28 * ((v >>> 16) & 255)) / 256;
  const dark = at(ground);
  let sum = 0;
  for (let i = 0; i < ink.length; i += 11) sum += ink[i] === 0 ? 0 : Math.max(0, at(ink[i]) - dark);
  return (sum * 11) / ink.length;
}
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
    if (step.station === null) return void (step.done && laidBy(its));
    // (The whole row takes the quick one's place, once all of it is there.)
    if (step.phase === 2 && its.phase === 1) {
      its.phase = 2;
      if (its.there.length > 0 && !its.before.some((it) => it.whole)) its.before = its.there;
      its.there = [];
    }
    its.there.push({ station: step.station, age: 0, whole: step.phase === 2 });
    if (step.done) laidBy(its);
  });
}
/** A picture of a place carried to where one is (`over` in kernel.c). */
function byOf(it: Station, at: readonly number[], turned: number, focal: number, w: number, h: number): number[] {
  const [c, s] = [Math.cos(turned) / focal, Math.sin(turned) / focal];
  return [0, 0, 1, c, s, (-c * w - s * h) / 2, -s, c, (s * w - c * h) / 2, at[0] - it.at[0], at[1] - it.at[1], at[2] + it.size, it.focal, it.size, (it.deep * it.size * (it.w / 2)) / it.focal];
}
/** On the way there, or nearly: what is wanted is asked for. */
export function towardSoon(state: OmegaState, env: EngineEnv, palette: Palette, seen: Way): void {
  const way = atWidest(seen, state.cosmos.rails.f);
  const { w, h } = env;
  // (Farther out than two rolls before any of it is seen nothing is made for it, and what there is stays as long as when one is on the map.)
  if (way.wide > PANE.from) return towardAway();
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
  if (pane === null || pane.way !== name || (pane.rests && !pane.done) || Math.abs(minute - pane.minute) > PANE.lasts || (moved && pane.done)) {
    const suns = PANE.halo[way.kind];
    const galaxy: Galaxy = { seed: way.seed, suns, disc: way.size, up: upOf(way), age: ageAt(minute) };
    const key = `${name} ${minute.toFixed(3)} ${off.map(Math.round).join(' ')}`;
    // (The last row that is all there: of one just begun hardly a picture is.)
    const kept = pane !== null && pane.way === name ? (pane.done || pane.before.length === 0 ? pane.there : pane.before) : [];
    pane = { key, way: name, minute, off, asked: { key, ly: WEB_LY, palette: { ...palette }, ground, pin: way.dot, galaxy, scale: haloWide(suns) / 12, minute, until: minute, w, h, lens: lensOf(w, h, state.cosmos.rails.f), off, wides: widesFrom(way.wide) }, done: false, rests: false, phase: 1, out: false, failed: 0, there: [], before: kept, stars: pane !== null && pane.way === name ? pane.stars : null, tick: now, caster: pane?.caster ?? newCaster(), slid: pane !== null && pane.way === name ? pane.slid : [0, 0, 0], light: pane !== null && pane.way === name ? pane.light : 0, was: pane !== null && pane.way === name ? pane.gone : 0, turn: 1, gone: pane !== null && pane.way === name ? pane.gone : 0, steps: 0, moved: 0, wide: way.wide, pace: 0, stands: pane !== null && pane.way === name ? pane.stands : null, next: null };
  }
  const its = pane;
  const steps = env.still === true ? 1000 : Math.max(0, Math.min(30, ((now - its.tick) * 60) / 1000));
  its.tick = now;
  its.steps += steps;
  for (const it of its.there) it.age = Math.min(1, it.age + steps / PANE.rises);
  its.failed = Math.max(0, its.failed - Math.max(0.5, steps));
  // (What one comes to next is made first.)
  its.asked = { ...its.asked, slid: underSlid(), wides: widesFrom(way.wide) };
  if (its.failed === 0) ask(its);
  PAGE.makes = !its.done;
  ROW.wanted = !its.done && its.failed === 0;
  UNDER.theirs = [...its.there, ...its.before].reduce((sum, { station }) => sum + station.ink.byteLength + station.far.byteLength, 0);
  PAGE.bytes = UNDER.theirs + keptBytes();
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
  if (pane === null || !covered(pane, way.wide)) return 0;
  return pane.gone;
}
/** Whether a picture of a row covers the window from here. */
const covers = (list: readonly There[], w: number, wide: number): boolean => list.some(({ station }) => reaches(station, w) >= wide && station.wide < wide * 2.9);
const covered = ({ there, before, asked: { w } }: Pane, wide: number): boolean => covers(there, w, wide) || covers(before, w, wide);
/** One step on: how far this web should have taken over by now, and how far it has. */
function taking(its: Pane, way: Way, onMap: boolean): void {
  const { steps, asked: { w } } = its;
  its.steps = 0;
  its.moved = steps;
  if (!covered(its, way.wide)) {
    its.gone = 0;
    return;
  }
  const by = covers([...its.there, ...its.before].filter((it) => it.whole), w, way.wide) ? PANE.comes : PANE.quick;
  const to = Math.max(0, Math.min(1, Math.log(way.wide / by[0]) / Math.log(by[1] / by[0])));
  // (Rolling out it stays till there is a picture of the other that fills the window: what is on the screen comes first.)
  let goal = to < its.gone && onMap && !underCovers() ? its.gone : to;
  const goes = PANE.goes;
  // (And rolling out of a row that isn't made so far out yet it has given way before its last picture ends: it begins as early as that takes at the pace one goes.)
  if (steps > 0) its.pace += (Math.log(way.wide / its.wide) / steps - its.pace) * 0.25;
  its.wide = way.wide;
  let quick = 1 / goes;
  let even = PANE.even;
  let must = 0;
  if (its.pace > 1e-4) {
    const end = [...its.there, ...its.before].reduce((v, { station }) => Math.max(v, reaches(station, w)), 0);
    // (So many steps are left till then, but for a few.)
    const left = Math.max(1, Math.log(end / way.wide) / its.pace - 10);
    if (left < 1.6 * goes * its.gone && way.wide * PANE.ends > end) {
      goal = 0;
      must = (steps * its.gone) / left;
      quick = Math.max(quick, its.gone / left);
      even = PANE.quickest;
    }
  }
  const most = steps * quick;
  // STEERED BY THE LIGHT ITSELF: how much the last picture's own light changed for the step it took (`turns` below) says how large the next step may be.
  // (But where its pictures are about to end it has to be done by then, whatever the light says: a cut is worse.)
  const may = Math.max(must, Math.min(most, (even * Math.max(1, steps)) / 2 / Math.max(1e-3, its.turn)));
  its.gone += Math.max(-may, Math.min(may, goal - its.gone));
}
/** What a finished picture's light says of the step that led to it. */
function turns(its: Pane, pixels: Uint32Array, ground: number): void {
  const now = 1 + lightOf(pixels, ground);
  const by = Math.abs(its.gone - its.was);
  // (A step's own share of it: the most seen of late, so that it is ready for more of the same.)
  // (Never taken for more than so: the wheel changes the light too, and by a small step that would look like very much.)
  if (by > 1e-4 && its.light > 0) its.turn = Math.min(6, Math.max(Math.abs(Math.log(now / its.light)) / Math.max(by, 0.008), its.turn * 0.85));
  else if (its.gone <= 0 || its.gone >= 1) its.turn = 1;
  its.light = now;
  its.was = its.gone;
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
  // (That one was drawn out already, by as much as `UNDER.out` says.)
  const fades = drawnOut(UNDER.out / by) * veilAt(way.wide) / Math.max(1e-6, veilAt(at.wide));
  if (by > 1.05 || fades < 0.004) return;
  const [c, s] = [Math.cos(way.turned) * by, Math.sin(way.turned) * by];
  const dims = much * Math.min(1, fades);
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
  taking(its, way, state.rung === 'cosmos');
  const share = shareOf(way);
  WIDE.share = share;
  // (One web, not two: what this one has taken over the other no longer lays.)
  // (Where its pictures are about to end the other is laid one picture sooner: never neither.)
  UNDER.left = (covered(its, way.wide * 1.12) ? 1 - share : 1) * veilAt(way.wide);
  if (share <= 0) turns(its, pixels, state.cosmos.ground === 0 ? 0xff000000 : state.cosmos.ground);
  // (Where the row's own pictures end, or where this web gives way: there the other has to stand ready.)
  const end = [...its.there, ...its.before].reduce((v, { station }) => Math.max(v, reaches(station, w)), 0);
  UNDER.back = WEB_LY / (1.15 * Math.min(PANE.comes[1], Math.max(way.wide / 1.15, (end / 1.3) * Math.exp(-0.6 * Math.max(0, its.pace) * PANE.goes))));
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
  // The one that lies nearest to how wide one sees, of the best row that has one: only those that cover the window from here, and aren't made for one who stands far off (laid alone a narrower one would show its edge).
  if (its.done && its.there.every((it) => it.age >= 1)) its.before = [];
  const fits = ({ station: s }: There): boolean => reaches(s, w) >= way.wide && s.wide < way.wide * 2.9;
  const rank = (it: There): number => (it.whole ? 0 : 2) + (its.there.includes(it) ? 0 : 1);
  // (Rolling out the one that comes next is taken early enough to be all there before this one ends.)
  const soon = way.wide * Math.exp(Math.min(0.6, 1.4 * PANE.turns * Math.max(0, its.pace)));
  const fitting = [...its.there, ...its.before].filter(fits);
  const far = fitting.filter(({ station: s }) => reaches(s, w) >= soon);
  const best = (far.length > 0 ? far : fitting).sort((a, b) => rank(a) - rank(b) || Math.abs(Math.log(a.station.wide / way.wide)) - Math.abs(Math.log(b.station.wide / way.wide)))[0];
  if (best === undefined) return;
  // (IT COMES BY TIME, however fast one rolls: over the one that stands, or from under it, if it is the wider.)
  if (its.next !== null) {
    its.next.much += its.moved / PANE.turns;
    if (its.next.much >= 1 || its.stands === null || !fits(its.stands)) [its.stands, its.next] = [its.next.it, null];
  }
  if (its.stands === null || !fits(its.stands)) [its.stands, its.next] = [best, null];
  else if (its.next === null && best !== its.stands) its.next = { it: best, much: 0 };
  const { stands: now, next } = its;
  const t = next === null ? 0 : ease(next.much);
  const seen = next === null || !fits(next.it) ? [{ it: now, much: 1 }] : next.it.station.wide > now.station.wide ? [{ it: next.it, much: 1 }, { it: now, much: 1 - t }] : [{ it: now, much: 1 }, { it: next.it, much: t }];
  // (Where the web under the map hands over its cloth lies slid for the galaxy, and so does this one, as far as that had gone when it was made; the rest is made up here. As one comes nearer all of it settles about the galaxy itself.)
  const slides = 1 - ownAt(way.wide);
  if (state.rung === 'cosmos') its.slid = underSlid();
  const { caster } = its;
  const eye = { at: [0, 0, 0], right: [c, -s1, 0], down: [s1, c, 0], ahead: [0, 0, 1], lens } as const;
  const shown = share * drawnOut(now.station.wide / way.wide);
  const rests = seen.map(({ it: { station: s }, much }) => ({ lit: NO_LIGHT, inked: s.ink, far: s.far, w: s.w, h: s.h, much, by: byOf(s, [...at, -size].map((v, c) => v - its.slid[c] * slides + s.slid[c]), way.turned, focal, w, h), whole: true, woven: true }));
  const carried = caster.carry?.(rests, w, h);
  if (carried === undefined) return;
  const ground = state.cosmos.ground === 0 ? 0xff000000 : state.cosmos.ground;
  // (Light over light: the map's own galaxies and the one steered at stand in it. A cell no picture reaches has nothing.)
  const [g0, g1, g2] = [ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255];
  // (Half of each at once is light and light together; alone, the brighter of what is there: a galaxy keeps its own ink.)
  const both = 4 * share * (1 - share);
  const mix = (was: number, its2: number, g: number): number => {
    const v = its2;
    const [low, high] = was < v ? [was, v] : [v, was];
    const sum = high + Math.max(0, low - g) * both;
    return sum >= 255 ? 255 : (sum + 0.5) | 0;
  };
  for (let i = 0, o = 0; i < pixels.length; i += 1, o += 4) {
    let r = carried[o];
    let g = carried[o + 1];
    let l = carried[o + 2];
    if (r <= g0 + 0.5 && g <= g1 + 0.5 && l <= g2 + 0.5) continue;
    if (shown < 1) {
      const its2 = INKS.dimmed((0xff000000 | ((l & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0, shown);
      [r, g, l] = [its2 & 255, (its2 >>> 8) & 255, (its2 >>> 16) & 255];
    }
    const under = pixels[i];
    let [a, b, d] = [g0, g1, g2];
    if (under !== 0) {
      a = under & 255;
      b = (under >>> 8) & 255;
      d = (under >>> 16) & 255;
    }
    const x = mix(a, r, g0);
    const y = mix(b, g, g1);
    const z = mix(d, l, g2);
    pixels[i] = (0xff000000 | (z << 16) | (y << 8) | x) >>> 0;
  }
  const halo = its.asked.galaxy;
  const its1: HaloEye = { at: [...at.map(inLight), -inLight(size)], right: eye.right, down: eye.down, ahead: eye.ahead, focal, w, h, size: inLight(size), wide: way.wide };
  const [vellum, rose, amber, pale] = (['vellum', 'light-red', 'tangerine', 'light-blue'] as const).map((name) => rgb(palette, name));
  shine(pixels, way, w, h, share, ground, mixed(amber, vellum, 0.55), halo.age === 'old' ? rose : pale);
  if (its.stars !== null) starsOver(pixels, { stars: its.stars }, its1, [pale, vellum, amber, rose], share, ground);
  turns(its, pixels, ground);
}
