import { dye, type Palette } from '../engine';
import { newCaster } from './web-cast';
import { gasInto, hazeOver, hazeSeen, risen, type HaloEye } from './toward-draw';
import { edgeOf, HALO, haloOf, wideOf as haloWide, type Galaxy, type Halo } from './toward-halo';
import { HAZE, hazeOf, matterOf, type Haze } from './toward-haze';
import { EVEN, MAP_WIDE, pullOf } from './toward-pull';
import type { UnderCloth } from './under-hairs';
import { wideOf } from './web-hairs';
import { leavesOf, rankOf, type Leaf } from './web-leaves';
import { thinnest } from './web-still';
import { goneAt, halfOf, holdLeaf, holdNone, join, slicesOf, THROW, throwWoven, type Held } from './web-throw';
import { gather, newWeaveRoom, partsOf, type Ground, type WeaveRoom, type Woven } from './web-weave';
import { FLOWS, nearer, type Run } from './web-zoom';

/**
 * FROM THE ROPE TO ONE GALAXY, the helper's side. One goes straight in and straight out about one galaxy; so the way is a row of PLACES TO LOOK FROM, half a doubling apart, and at each the cloth is drawn once (`Station`). The page carries the two nearest
 * (`toward-pane.ts`). They hang on the galaxy and the hour alone: the same for everybody, in as out.
 * Made a step at a time (one question, one step), so that the helper is never long away.
 */
export type TowardAsked = { /** The way it belongs to: another one begins anew. */ key: string; /** How wide the map is (light-years): the page tells it (`MAP_LY`). */ ly: number; pin: number; galaxy: Galaxy; /** Its halo's scale radius (light-years). */ scale: number; minute: number; until: number; w: number; h: number; /** The map's own lens (`Eye.lens`). */ lens: number; /** The page's dyes and its ground, for the ink. */ palette: Palette; ground: number; /** Where the galaxy is on the screen, from its middle (cells). */ off: readonly [number, number]; /** How wide the pictures are (light-years), those looked at first before the others. */ wides: readonly number[] };
/** A picture of the cloth from one place, a little wider than the window. */
export type Station = { wide: number; w: number; h: number; /** Where the eye stood from the galaxy: right, down (map widths), and how far off. */ at: readonly [number, number]; size: number; focal: number; deep: number; /** Its colours, inked here once (red, green, blue, 0 to 255; the fourth: more than the bare ground), and how deep each cell's matter lies. */ lit: Float32Array; far: Float32Array };
export type TowardStep = { key: string; done: boolean; /** Nothing to be made: the web under the map isn't there. */ failed?: boolean; station: Station | null; /** With the first of them: the halo's stars. */ stars: Float32Array | null; ms: number };

/** `wider`: a picture covers so much more than the window, for the way to the next is as long. */
export const STATIONS = { wider: 1.3, /** And near the galaxy, where its own sky turns the view level, so much more: for the corners. */ turned: { from: 1.1e6, wider: 1.95 }, step: Math.SQRT2, coarse: 4, fine: 5, dots: 700_000, mesh: 128, stars: 0.2 };
/** How the cloth is laid: of what is hot only the cold share shows as thread, and about the galaxy it is gone. */
export const CLOTH = { cold: HAZE.half, rim: HALO.rim };
/** For the benches: what the last way was made of. */
export const MADE_OF: { now: Work | null } = { now: null };
type Work = { key: string; near: Run | null; far: Run | null; ground: { coarse: Ground; fine: Ground } | null; leaves: { k: 4 | 5; leaf: Leaf }[]; many: Record<4 | 5, number>; held: Record<4 | 5, Held>; joined: boolean; /** The run's matter to the leaves'. */ evens: number; /** The finer cloth's leaves, till its matter is dealt out. */ woven: Woven[]; halo: Halo | null; haze: Haze | null; made: Set<number>; told: boolean };

export function makeToward(cloth: () => UnderCloth | null): (asked: TowardAsked) => TowardStep {
  let room: WeaveRoom | null = null;
  let loose: WeaveRoom | null = null;
  let work: Work | null = null;
  const step = (asked: TowardAsked): Omit<TowardStep, 'key' | 'ms'> => {
    MAP_WIDE.ly = asked.ly;
    const ly = MAP_WIDE.ly;
    if (work === null || work.key !== asked.key) work = { key: asked.key, near: null, far: null, ground: null, leaves: [], many: { 4: 0, 5: 0 }, held: { 4: holdNone(wideOf(4)), 5: holdNone(wideOf(5)) }, joined: false, evens: 1, woven: [], halo: null, haze: null, made: new Set(), told: false };
    const its = work;
    MADE_OF.now = its;
    const going = { done: false, station: null, stars: null };
    if (its.ground === null) {
      const had = cloth();
      const above = had?.runs[3];
      if (had === null || above === undefined || had.at === null || had.pin !== asked.pin) return { ...going, failed: true, done: true };
      // (Of the moment it was asked for: without the step the chain runs on.)
      const gs = had.gs.slice(0, had.steps + 1);
      const { law, at } = had;
      const mesh = [STATIONS.mesh, STATIONS.mesh, STATIONS.mesh] as const;
      const [flows, pull] = [FLOWS.on, law.pull];
      FLOWS.on = true;
      law.pull = pullOf(at, asked.galaxy.suns, asked.scale, gs[gs.length - 1]);
      try {
        if (its.far === null) {
          its.far = nearer(law, above, at, 0.68 * wideOf(4), gs, STATIONS.dots, mesh, true);
          return going;
        }
        its.near = nearer(law, its.far, at, 0.68 * wideOf(5), gs, STATIONS.dots, mesh, true);
      } finally {
        FLOWS.on = flows;
        law.pull = pull;
      }
      const ground = (near: Run, far: Run, k: 4 | 5): Ground => ({ law, near, far, gs, middle: at, wide: wideOf(k), depth: k });
      its.ground = { coarse: ground(its.far, above, 4), fine: ground(its.near, its.far, 5) };
      // (One looks along the depth all the way: only the leaves square to it are ever seen. Every fourth first, of the coarser cloth no more than every second.)
      const [fine, coarse] = [leavesOf(its.near, 5, wideOf(5), 2), leavesOf(its.far, 4, wideOf(4), 2).filter((leaf) => rankOf(leaf.number, leaf.stands) < 2)];
      its.many = { 4: coarse.length, 5: fine.length };
      its.leaves = [...fine.map((leaf) => ({ k: 5 as const, leaf })), ...coarse.map((leaf) => ({ k: 4 as const, leaf }))];
      return going;
    }
    const next = its.leaves.shift();
    if (next !== undefined) {
      room ??= newWeaveRoom(512);
      const k = next.k;
      const woven = partsOf(room, gather(room, k === 5 ? its.ground.fine : its.ground.coarse, next.leaf), its.many[k], true);
      holdLeaf(its.held[k], woven);
      if (k === 5) its.woven.push(woven);
      its.held[k].stage[2] = its.leaves.some((it) => it.k === k) ? -1 : k === 5 ? 2 : 1;
      return going;
    }
    if (!its.joined) {
      join(its.held[5], its.held[4]);
      its.joined = true;
      const matter = matterOf(its.woven);
      // (Leaves are samples of the web, a quarter of a picture apart: together they may hold a little more or less than there is. The run knows: by that all of it is weighed.)
      const within = (dots: Float32Array, weigh: (i: number) => number): number => {
        const far = (0.55 * wideOf(5)) ** 2;
        let sum = 0;
        for (let i = 0; i < dots.length; i += 4) if (dots[i] * dots[i] + dots[i + 1] * dots[i + 1] + dots[i + 2] * dots[i + 2] < far) sum += weigh(i >> 2);
        return sum;
      };
      const near = its.near as Run;
      const one = near.d * near.d * near.d;
      its.evens = Math.max(0.7, Math.min(1.4, within(near.dots, () => one) / Math.max(1e-30, within(matter.dots, (i) => matter.weigh[i]))));
      for (let i = 0; i < matter.weigh.length; i += 1) matter.weigh[i] *= its.evens;
      its.haze = hazeOf(matter, wideOf(5));
      its.halo = haloOf(asked.galaxy, matter.dots.map((v, i) => (i % 4 === 3 ? v : v * ly)), matter.weigh.map((v) => v * ly * ly * ly * EVEN));
      its.woven = [];
      return going;
    }
    const wide = asked.wides.find((v) => !its.made.has(v));
    if (wide === undefined) return { ...going, done: true };
    its.made.add(wide);
    const station = stationAt(its, asked, wide);
    const stars = its.told ? null : (its.halo as Halo).stars;
    its.told = true;
    return { done: its.made.size >= asked.wides.length, station, stars };
  };
  /** The cloth, the falling gas in it and the haze, from so far that the picture is `wide`. */
  function stationAt({ held, halo, haze, evens }: Work, { w, h, lens, galaxy, off, palette, ground, minute }: TowardAsked, wide: number): Station {
    const ly = MAP_WIDE.ly;
    const size = wide / ly / (2 * lens);
    const wider = wide < STATIONS.turned.from ? STATIONS.turned.wider : STATIONS.wider;
    const [w1, h1] = [w, h].map((v) => 2 * Math.round((v * wider) / 2));
    const depth = Math.min(6, 1 + Math.log(ly / wide) / Math.log(4));
    const eye = { right: [1, 0, 0], down: [0, 1, 0], ahead: [0, 0, 1] };
    const view = { ...eye, lens: (lens * w1) / w, size, w: w1, h: h1, depth, fine: 1 };
    loose ??= newWeaveRoom(256);
    const into = slicesOf(loose, w1, h1);
    const [lit, far] = [new Float32Array(w1 * h1 * 4), new Float32Array(w1 * h1)];
    // (The map's own camera: it looks straight down the depth, and a galaxy beside the middle is seen from beside.)
    const aside = [0, 1].map((c) => (-off[c] * 2 * lens * size) / w) as [number, number];
    const at = [...aside, -size];
    const edge = edgeOf(galaxy.suns) / ly;
    const ball = 0.6 * wideOf(5);
    // (Nearer than the cloth's own end what is left of it stands before one and behind: it goes.)
    const left = Math.max(0, Math.min(1, (wide / edgeOf(galaxy.suns) - 0.5) / 0.8));
    const deep = 2 * Math.max(THROW.half, halfOf(wideOf(5), wideOf(5) / (2 * view.lens * size), goneAt(depth, 5)), halfOf(wideOf(4), (2 * wideOf(4)) / (2 * view.lens * size), 1));
    const there = left * left * (3 - 2 * left);
    if (there > 0) {
      const alone = wide * wider * 1.1 + (2 * Math.abs(off[0]) * wide) / w < 2 * ball * ly;
      const pieces = alone ? [{ it: held[5], ball: -edge, gone: 1, rim: CLOTH.rim }] : [{ it: held[5], ball, gone: goneAt(depth, 5) }, { it: held[5], ball: edge, gone: goneAt(depth, 5), rim: CLOTH.rim, less: true }, { it: held[4], ball: -ball, gone: 1 }];
      for (const { it, ball: b, ...more } of pieces as { it: Held; ball: number; gone: number; rim?: number; less?: boolean }[]) throwWoven(it, into, { at, ball: b, middle: [0, 0, 0], cold: CLOTH.cold, rim: more.rim, less: more.less }, view, more.gone, [0, 0, 1], deep);
      into.put(lit, far);
    } else into.put(lit, far);
    for (let i = 0; i < far.length; i += 1) {
      far[i] = lit[i * 4] > 0 ? far[i] / lit[i * 4] : 0.5;
      if (there < 1) for (let c = 0; c < 4; c += 1) lit[i * 4 + c] *= there;
      for (let c = 0; c < 2; c += 1) lit[i * 4 + c] *= evens;
      // (Its small galaxies fainter than in the web alone: the one steered at is the brightest thing on its strand.)
      for (let c = 2; c < 4; c += 1) lit[i * 4 + c] *= STATIONS.stars;
    }
    const seen: HaloEye = { ...eye, at: at.map((v) => v * ly), focal: w / 2 / lens, w: w1, h: h1, size: size * ly, wide: (wide * w1) / w };
    const before = new Float32Array(w1 * h1);
    for (let i = 0; i < before.length; i += 1) before[i] = lit[i * 4];
    gasInto(lit, halo as Halo, seen);
    // (The gas lies about the galaxy, in the middle of the depth.)
    for (let i = 0; i < before.length; i += 1) if (lit[i * 4] > before[i]) far[i] = (far[i] * before[i] + 0.5 * (lit[i * 4] - before[i])) / lit[i * 4];
    risen(lit, wide);
    const glow = hazeSeen(haze as Haze, seen, ly, (halo as Halo).edge);
    if (there < 1) for (let i = 0; i < glow.lit.length; i += 1) glow.lit[i] *= there;
    // (Within a great knot all of the picture lies in it: the eye takes to that, and sees where there is more.)
    const middle = glow.lit.slice().sort()[glow.lit.length >> 1];
    const eases = 1 / Math.max(1, middle / 2.2);
    if (eases < 1) for (let i = 0; i < glow.lit.length; i += 1) glow.lit[i] *= eases;
    // THE INK, once and here: the page only carries it. (Painted twice: the first time says how warm all of it is, which the second goes by.)
    const px = new Uint32Array(w1 * h1).fill(ground);
    const caster = newCaster();
    const look = { about: [0, 0, 0], open: 1, near: 0, clear: 1, haze: 1, from: 1, cap: 8, cut: null } as const;
    const rests = [{ lit, far, w: w1, h: h1, much: 1, by: [0, 0, 1, 1, 0, -w1 / 2, 0, 1, -h1 / 2, 0, 0, 0, 1, 1, 0], whole: true, woven: true, least: thinnest(lit) }];
    for (let turn = 0; turn < 2; turn += 1) caster.paint(px, w1, h1, 0, { at: [0, 0, 0], right: [1, 0, 0], down: [0, 1, 0], ahead: [0, 0, 1], lens }, look, { light: 1 }, palette, ground, minute, 0, Object.assign([], { depth: inkDepth(wide), rests }), null);
    const rgb = (name: Parameters<typeof dye>[1]): number[] => [0, 8, 16].map((by) => (dye(palette, name) >>> by) & 255);
    const mixed = (a: readonly number[], b: readonly number[], t: number): [number, number, number] => a.map((v, i) => v + (b[i] - v) * t) as [number, number, number];
    const [violet, rose, amber] = [rgb('orchid'), rgb('light-red'), rgb('tangerine')];
    hazeOver(px, seen, haloWide(galaxy.suns), mixed(violet, rose, 0.45), mixed(rose, amber, 0.6), galaxy.age === 'young' ? 0.5 : galaxy.age === 'old' ? 1.35 : 1, [{ much: 1, lit: glow.lit, w: glow.w, h: glow.h, grows: 1, from: [w1 + 2 * off[0], h1 + 2 * off[1]] }]);
    for (let i = 0; i < px.length; i += 1) {
      const v = px[i];
      lit[i * 4] = v & 255;
      lit[i * 4 + 1] = (v >>> 8) & 255;
      lit[i * 4 + 2] = (v >>> 16) & 255;
      lit[i * 4 + 3] = 1;
    }
    return { wide, w: w1, h: h1, at: aside, size, focal: w / 2 / lens, deep, lit, far };
  }
  return (asked) => {
    const t0 = performance.now();
    const got = step(asked);
    return { ...got, key: asked.key, ms: performance.now() - t0 };
  };
}
export const towardLists = ({ station, stars }: TowardStep): ArrayBuffer[] => [...(station === null ? [] : [station.lit.buffer, station.far.buffer]), ...(stars === null ? [] : [stars.buffer])] as ArrayBuffer[];
/** How deep one looks in the inks of a depth, at a width. */
export const inkDepth = (wide: number): number => Math.min(5.6, 1 + Math.log(MAP_WIDE.ly / wide) / Math.log(4));
