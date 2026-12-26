import { dye, type Palette } from '../engine';
import { newCaster, type Caster } from './web-cast';
import { gasInto, hazeOver, hazeSeen, risen, type HaloEye } from './toward-draw';
import { edgeOf, HALO, haloOf, wideOf as haloWide, type Galaxy, type Halo } from './toward-halo';
import { HAZE, hazeOf, matterOf, type Haze } from './toward-haze';
import { EVEN, MAP_WIDE, pullOf } from './toward-pull';
import { bentLeaf } from './under-bend';
import type { Laid } from './web-strands';
import type { UnderCloth } from './under-hairs';
import { wideOf } from './web-hairs';
import { leavesOf, rankOf, type Leaf } from './web-leaves';
import { together } from './web-loom';
import { thinnest } from './web-still';
import { goneAt, halfOf, holdLeaf, holdNone, letGo, setsOut, slicesOf, THROW, throwWoven, type Held, type HeldLeaf } from './web-throw';
import { gathered, partsOf, threadRoom, type Ground, type Woven } from './web-weave';
import { nearer, type Run } from './web-zoom';

/**
 * FROM THE ROPE TO ONE GALAXY, the helper's side. One goes straight in and straight out about one galaxy; so the way is a row of PLACES TO LOOK FROM, half a doubling apart, and at each the cloth is drawn once (`Station`). The page carries the two nearest
 * (`toward-pane.ts`). They hang on the galaxy and the hour alone: the same for everybody, in as out.
 * Made a step at a time (one question, one step), so that the helper is never long away.
 */
export type TowardAsked = { /** The way it belongs to: another one begins anew. */ key: string; /** How wide the map is (light-years): the page tells it (`WEB_LY`). */ ly: number; pin: number; galaxy: Galaxy; /** Its halo's scale radius (light-years). */ scale: number; minute: number; until: number; w: number; h: number; /** The map's own lens (`Eye.lens`). */ lens: number; /** The page's dyes and its ground, for the ink. */ palette: Palette; ground: number; /** Where the galaxy is on the screen, from its middle (cells). */ off: readonly [number, number]; /** How far the web under the map lies slid for this galaxy, right, down and behind (map widths): where this one takes over from it, it lies so too. */ slid?: readonly number[]; /** How wide the pictures are (light-years), those looked at first before the others. */ wides: readonly number[] };
/** A picture of the cloth from one place, a little wider than the window. */
export type Station = { wide: number; w: number; h: number; /** Where the eye stood from the galaxy: right, down (map widths), and how far off. */ at: readonly [number, number]; size: number; focal: number; deep: number; /** How far its cloth is slid (`TowardAsked.slid`). */ slid: readonly number[]; /** Its colours, inked here once (red, green, blue, a byte each), and how deep each cell's matter lies. */ ink: Uint32Array; far: Float32Array };
export type TowardStep = { key: string; done: boolean; /** Nothing to be made: the web under the map isn't there. */ failed?: boolean; station: Station | null; /** 1: of the quick row; 2: of the whole one, which takes its place. */ phase?: 1 | 2; /** With the first of them: the halo's stars. */ stars: Float32Array | null; ms: number };

/** `wider`: a picture covers so much more than the window, for the way to the next is as long. */
export const STATIONS = { wider: 1.3, /** And near the galaxy, where its own sky turns the view level, so much more: for the corners. */ turned: { from: 1.1e6, wider: 1.95 }, step: Math.SQRT2, coarse: 4, fine: 5, /** So many dots its runs have: as many as the map's own patches (`DOTS` in `under-hairs.ts`), whose threads they go on with. */ dots: 220_000, mesh: 128, stars: 0.2 };
/** How the cloth is laid: of what is hot only the cold share shows as thread, and about the galaxy it is gone. */
export const CLOTH = { cold: HAZE.half, rim: HALO.rim };
/** For the benches: what the last way was made of. */
export const MADE_OF: { now: Work | null } = { now: null };
type Work = { key: string; near: Run | null; ground: { coarse: Ground | null; fine: Ground; /** The finer one without the galaxy's pull. */ free: Ground } | null; /** The coarser cloth's run, when it is wanted. */ coarser: (() => { ground: Ground; leaves: Leaf[] }) | null; leaves: { k: 4 | 5; leaf: Leaf; first: boolean }[]; phase: 1 | 2; dealt: 0 | 1 | 2; many: Record<4 | 5, number>; /** Both in one kernel, which goes with them once the row is whole. */ held: Record<4 | 5, Held>; /** The finer cloth's leaves, held; and where the dots of each lie without the pull, till it knows (`setsOut`). */ sets: { leaf: Leaf; its: HeldLeaf }[]; from: Map<Leaf, Int16Array> | null; all: Leaf[]; /** The run's matter to the leaves'. */ evens: number; /** The finer cloth's leaves, till its matter is dealt out. */ woven: Pick<Woven, 'kept' | 'step' | 'stands' | 'wide'>[]; halo: Halo | null; haze: Haze | null; made: Set<number>; told: boolean };

/**
 * ONE CLOTH WITH THE MAP'S. Where the web under the map hands over (`near[0]`, light-years, and wider) a picture here is made by that one's own rules: the same leaves, laid by the same bend, drawn into strands by the same tide, all of its matter in the same inks. What this way has of its own comes from nothing as one
 * comes nearer, all of it at `near[1]`, by nearness alone and the same on the way out: the galaxy's pull (each thread sets out from where the map has it: `setsOut`), what is hot going over from thread to haze, the darker ground.
 */
export const OWN = { near: [1.05e7, 1.1e6] as readonly [number, number], /** The deepest inks the web under the map has (`INKED` in `web-still.ts`), and how bright its small galaxies are (`PANE.shine` in `under-pane.ts`). */ inks: 3.5, stars: 0.5 };
export const ownAt = (wide: number): number => {
  const t = Math.max(0, Math.min(1, Math.log(OWN.near[0] / wide) / Math.log(OWN.near[0] / OWN.near[1])));
  return t * t * (3 - 2 * t);
};
/** The finer cloth is whole within so much of its picture. */
const BALL = 0.6;
/** A picture so narrow that the finer cloth fills it. */
const aloneAt = (wide: number, { off, w }: TowardAsked): boolean => wide * (wide < STATIONS.turned.from ? STATIONS.turned.wider : STATIONS.wider) * 1.1 + (2 * Math.abs(off[0]) * wide) / w < 2 * BALL * wideOf(5) * MAP_WIDE.ly;
/** `asked` null: nobody is on the way any more; all of it is let go. */
export function makeToward(cloth: () => UnderCloth | null): (asked: TowardAsked | null) => TowardStep {
  let work: Work | null = null;
  let bend: NonNullable<Laid['bend']> | null = null;
  /** One for the whole row: each picture begins in it as in a new one. */
  let caster: Caster | null = null;
  const free = (): void => {
    if (work !== null) letGo(threadRoom(), [work.held[4], work.held[5]], () => true);
  };
  const step = (asked: TowardAsked): Omit<TowardStep, 'key' | 'ms'> => {
    MAP_WIDE.ly = asked.ly;
    if (work === null || work.key !== asked.key) {
      // (Whatever another way left lies there no more; and all of it is made and thrown in the thread's one kernel.)
      const room = threadRoom();
      free();
      work = { key: asked.key, near: null, ground: null, coarser: null, leaves: [], phase: 1, dealt: 0, many: { 4: 0, 5: 0 }, held: { 4: holdNone(wideOf(4), room), 5: holdNone(wideOf(5), room) }, sets: [], from: null, all: [], evens: 1, woven: [], halo: null, haze: null, made: new Set(), told: false };
    }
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
      bend = !had.to ? null : { levels: had.levels, to: had.to };
      const mesh = [STATIONS.mesh, STATIONS.mesh, STATIONS.mesh] as const;
      const { pull } = law;
      law.pull = null;
      const above4 = had.runs[4] ?? nearer(law, above, at, 0.68 * wideOf(4), gs, STATIONS.dots, mesh);
      // (The map's own finest run, if it is there: of that its threads are made. A step of its own only where there is none.)
      const free = had.runs[5] ?? nearer(law, above4, at, 0.68 * wideOf(5), gs, STATIONS.dots, mesh);
      law.pull = pullOf(at, asked.galaxy.suns, asked.scale, gs[gs.length - 1]);
      try {
        // (The web under the map has the fourth depth already: the finer cloth is made of that. A run of its own for the coarser cloth comes when its leaves are wanted.)
        its.near = nearer(law, had.runs[4] ?? nearer(law, above, at, 0.68 * wideOf(4), gs, STATIONS.dots, mesh), at, 0.68 * wideOf(5), gs, STATIONS.dots, mesh);
      } finally {
        law.pull = pull;
      }
      const ground = (near: Run, far: Run, k: 4 | 5): Ground => ({ law, near, far, gs, middle: at, wide: wideOf(k), depth: k });
      const outer = had.runs[4] ?? above;
      its.ground = { fine: ground(its.near, outer, 5), free: ground(free, outer, 5), coarse: null };
      its.coarser = () => {
        const far = nearer(law, above, at, 0.68 * wideOf(4), gs, STATIONS.dots, mesh);
        const list = leavesOf(far, 4, wideOf(4), 2).filter((leaf) => rankOf(leaf.number, leaf.stands) < 2);
        return { ground: ground(far, above, 4), leaves: list };
      };
      // (One looks along the depth all the way: only the leaves square to it are ever seen. Every fourth first, of the coarser cloth no more than every second.)
      const fine = leavesOf(its.near, 5, wideOf(5), 2);
      its.many = { 4: 0, 5: fine.length };
      its.all = fine;
      const first = ({ number, stands }: Leaf): boolean => rankOf(number, stands) === 0;
      its.leaves = fine.map((leaf) => ({ k: 5 as const, leaf, first: first(leaf) }));
      // (Where none of them is a fourth one there is nothing to be quick with.)
      if (!its.leaves.some((it) => it.k === 5 && it.first)) its.phase = 2;
      return going;
    }
    // FIRST A QUICK ROW OF PICTURES, of every fourth leaf, each a doubling apart, those near the galaxy before the wide ones, which want the coarser cloth too; so a hand that rolls straight in finds something true there. Then all the leaves, and the whole row anew.
    const quick = its.phase === 1;
    const wanted = (k: 4 | 5): boolean => its.leaves.some((it) => it.k === k && (!quick || it.first));
    /** (One cloth, one bend, one tide: a strand of it lies where the map's own web has it.) */
    const cut = (of: Ground, leaves: readonly Leaf[], many: number, take: (woven: Woven) => void): void => {
      const room = threadRoom();
      const laid: Laid = { ground: of, bend: bend ?? undefined };
      gathered(room, of, leaves, (sheet) => {
        if (bend !== null) {
          // (The coarser cloth goes by the coarser patches' alone, as there.)
          bentLeaf(bend.levels.slice(0, of.depth), sheet.at, sheet.middle, bend.to, sheet.wide);
          sheet.middle = bend.to;
        }
        take(partsOf(room, sheet, many, true, laid));
      });
    };
    const weave = (k: 4 | 5): Omit<TowardStep, 'key' | 'ms'> => {
      const mine = its.leaves.filter((it) => it.k === k && (!quick || it.first));
      const next = mine.slice(0, together(mine.map(({ leaf }) => leaf)));
      its.leaves = its.leaves.filter((it) => !next.includes(it));
      const ground = its.ground as NonNullable<Work['ground']>;
      const come: Woven[] = [];
      cut(k === 5 ? ground.fine : (ground.coarse as Ground), next.map(({ leaf }) => leaf), its.many[k], (woven) => void come.push(woven));
      // (They stay in the same kernel: laid there when what they were made in has been given back.)
      for (const [i, woven] of come.entries()) {
        const leaf = holdLeaf(its.held[k], woven);
        if (k === 5) its.sets.push({ leaf: next[i].leaf, its: leaf });
        if (k === 5) its.woven.push({ kept: woven.kept, step: woven.step, stands: woven.stands, wide: woven.wide });
      }
      if (!wanted(k)) its.held[k].stage[2] = quick ? 0 : k === 5 ? 2 : 1;
      return going;
    };
    // (Where their dots lie without the pull: from there they set out. First of all, while little else lies in the kernel; not for the quick row, which is for whoever is nearer than where it matters.)
    if (!quick && its.from === null) {
      its.from = new Map();
      for (let k = 0; k < its.all.length; ) {
        const some = its.all.slice(k, k + together(its.all.slice(k)));
        cut(its.ground.free, some, its.many[5], ({ kept, number }) => void its.from?.set(some.find((leaf) => leaf.number === number) as Leaf, kept ?? new Int16Array(0)));
        k += some.length;
      }
      return going;
    }
    if (wanted(5)) return weave(5);
    if (!quick) for (const { leaf, its: held } of its.sets.splice(0)) setsOut(its.held[5], held, its.from?.get(leaf) ?? new Int16Array(0));
    if (its.dealt !== its.phase) {
      its.dealt = its.phase;
      // (Till the others are there each stands for four.)
      deal(its, asked, quick ? 4 : 1);
      return going;
    }
    const alone = (wide: number): boolean => aloneAt(wide, asked);
    const row = asked.wides.filter((v) => !its.made.has(v) && (!quick || Math.round(Math.log2(asked.wides.reduce((m, o) => Math.max(m, o), 0) / v) * 2) % 2 === 0));
    const near = row.find(alone);
    if (near === undefined && its.coarser !== null) {
      const { ground, leaves } = its.coarser();
      its.coarser = null;
      its.ground.coarse = ground;
      its.many[4] = leaves.length;
      its.leaves.push(...leaves.map((leaf) => ({ k: 4 as const, leaf, first: rankOf(leaf.number, leaf.stands) === 0 })));
      return going;
    }
    if (near === undefined && wanted(4)) return weave(4);
    const wide = near ?? row[0];
    if (wide === undefined) {
      if (!quick) return { ...going, done: true };
      its.phase = 2;
      its.made.clear();
      return going;
    }
    its.made.add(wide);
    const station = stationAt(its, asked, wide);
    const stars = its.told ? null : (its.halo as Halo).stars;
    its.told = true;
    return { done: !quick && row.length <= 1, phase: its.phase, station, stars };
  };
  /** The leaves' matter dealt out: what is haze, what falls on. */
  function deal(its: Work, { galaxy }: TowardAsked, stands: number): void {
    const ly = MAP_WIDE.ly;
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
    its.evens = Math.max(0.6, Math.min(1.7, within(near.dots, () => one) / Math.max(1e-30, stands * within(matter.dots, (i) => matter.weigh[i]))));
    for (let i = 0; i < matter.weigh.length; i += 1) matter.weigh[i] *= stands * its.evens;
    its.haze = hazeOf(matter, wideOf(5));
    its.halo = haloOf(galaxy, matter.dots.map((v, i) => (i % 4 === 3 ? v : v * ly)), matter.weigh.map((v) => v * ly * ly * ly * EVEN));
  }
  /** The cloth, the falling gas in it and the haze, from so far that the picture is `wide`. */
  function stationAt({ held, halo, haze, evens }: Work, asked: TowardAsked, wide: number): Station {
    const { w, h, lens, galaxy, off, palette, ground, minute } = asked;
    const ly = MAP_WIDE.ly;
    const size = wide / ly / (2 * lens);
    const wider = wide < STATIONS.turned.from ? STATIONS.turned.wider : STATIONS.wider;
    const [w1, h1] = [w, h].map((v) => 2 * Math.round((v * wider) / 2));
    const depth = Math.min(6, 1 + Math.log(ly / wide) / Math.log(4));
    const eye = { right: [1, 0, 0], down: [0, 1, 0], ahead: [0, 0, 1] };
    const view = { ...eye, lens: (lens * w1) / w, size, w: w1, h: h1, depth, fine: 1 };
    const into = slicesOf(held[5].room, w1, h1);
    const [lit, far] = [new Float32Array(w1 * h1 * 4), new Float32Array(w1 * h1)];
    // (The map's own camera: it looks straight down the depth, and a galaxy beside the middle is seen from beside.)
    const aside = [0, 1].map((c) => (-off[c] * 2 * lens * size) / w) as [number, number];
    const at = [...aside, -size];
    const slid = (asked.slid ?? [0, 0, 0]).map((v) => v * (1 - ownAt(wide)));
    const from = at.map((v, c) => v - slid[c]);
    const edge = edgeOf(galaxy.suns) / ly;
    const own = ownAt(wide);
    // (Of what is hot less and less shows as thread.)
    const cold = own <= 0 ? 0 : CLOTH.cold / (own * own);
    const ball = BALL * wideOf(5);
    // (Nearer than the cloth's own end what is left of it stands before one and behind: it goes.)
    const left = Math.max(0, Math.min(1, (wide / edgeOf(galaxy.suns) - 0.5) / 0.8));
    const deep = 2 * Math.max(THROW.half, halfOf(wideOf(5), wideOf(5) / (2 * view.lens * size), goneAt(depth, 5)), halfOf(wideOf(4), (2 * wideOf(4)) / (2 * view.lens * size), 1));
    const there = left * left * (3 - 2 * left);
    if (there > 0) {
      const alone = aloneAt(wide, asked);
      const pieces = alone ? [{ it: held[5], ball: -edge, gone: own, rim: CLOTH.rim }] : [{ it: held[5], ball, gone: own }, { it: held[5], ball: edge, gone: own, rim: CLOTH.rim, less: true }, { it: held[4], ball: -ball, gone: 1 }];
      for (const { it, ball: b, ...more } of pieces as { it: Held; ball: number; gone: number; rim?: number; less?: boolean }[]) throwWoven(it, into, { at: from, ball: b, middle: [0, 0, 0], cold, rim: more.rim, less: more.less }, view, more.gone, [0, 0, 1], deep);
      into.put(lit, far);
    } else into.put(lit, far);
    for (let i = 0; i < far.length; i += 1) {
      far[i] = lit[i * 4] > 0 ? far[i] / lit[i * 4] : 0.5;
      if (there < 1) for (let c = 0; c < 4; c += 1) lit[i * 4 + c] *= there;
      for (let c = 0; c < 2; c += 1) lit[i * 4 + c] *= own * evens + 1 - own;
      // (Its small galaxies fainter than in the web alone: the one steered at is the brightest thing on its strand.)
      for (let c = 2; c < 4; c += 1) lit[i * 4 + c] *= OWN.stars + (STATIONS.stars - OWN.stars) * own;
    }
    const seen: HaloEye = { ...eye, at: at.map((v) => v * ly), focal: w / 2 / lens, w: w1, h: h1, size: size * ly, wide: (wide * w1) / w };
    const before = new Float32Array(w1 * h1);
    for (let i = 0; i < before.length; i += 1) before[i] = lit[i * 4];
    gasInto(lit, halo as Halo, seen);
    // (The gas lies about the galaxy, in the middle of the depth.)
    for (let i = 0; i < before.length; i += 1) if (lit[i * 4] > before[i]) far[i] = (far[i] * before[i] + 0.5 * (lit[i * 4] - before[i])) / lit[i * 4];
    risen(lit, wide);
    const glow = hazeSeen(haze as Haze, seen, ly, (halo as Halo).edge);
    if (there * own < 1) for (let i = 0; i < glow.lit.length; i += 1) glow.lit[i] *= there * own;
    // (Within a great knot all of the picture lies in it: the eye takes to that, and sees where there is more.)
    const middle = glow.lit.slice().sort()[glow.lit.length >> 1];
    const eases = 1 / Math.max(1, middle / 2.2);
    if (eases < 1) for (let i = 0; i < glow.lit.length; i += 1) glow.lit[i] *= eases;
    // THE INK, once and here: the page only carries it. (Painted twice: the first time says how warm all of it is, which the second goes by.)
    const px = new Uint32Array(w1 * h1).fill(ground);
    caster ??= newCaster();
    caster.anew?.();
    const look = { about: [0, 0, 0], open: 1, near: 0, clear: 1, haze: 1, from: 1, cap: 8, cut: null } as const;
    const rests = [{ lit, far, w: w1, h: h1, much: 1, by: [0, 0, 1, 1, 0, -w1 / 2, 0, 1, -h1 / 2, 0, 0, 0, 1, 1, 0], whole: true, woven: true, least: thinnest(lit) }];
    for (let turn = 0; turn < 2; turn += 1) caster.paint(px, w1, h1, 0, { at: [0, 0, 0], right: [1, 0, 0], down: [0, 1, 0], ahead: [0, 0, 1], lens }, look, { light: 1 }, palette, ground, minute, 0, Object.assign([], { depth: inkDepth(wide), rests }), null);
    const rgb = (name: Parameters<typeof dye>[1]): number[] => [0, 8, 16].map((by) => (dye(palette, name) >>> by) & 255);
    const mixed = (a: readonly number[], b: readonly number[], t: number): [number, number, number] => a.map((v, i) => v + (b[i] - v) * t) as [number, number, number];
    const [violet, rose, amber] = [rgb('orchid'), rgb('light-red'), rgb('tangerine')];
    hazeOver(px, seen, haloWide(galaxy.suns), mixed(violet, rose, 0.45), mixed(rose, amber, 0.6), galaxy.age === 'young' ? 0.5 : galaxy.age === 'old' ? 1.35 : 1, [{ much: 1, lit: glow.lit, w: glow.w, h: glow.h, grows: 1, from: [w1 + 2 * off[0], h1 + 2 * off[1]] }]);
    return { wide, w: w1, h: h1, at: aside, size, focal: w / 2 / lens, deep, slid, ink: px, far };
  }
  const over = (): void => {
    free();
    MADE_OF.now = work = null;
    caster = null;
  };
  return (asked) => {
    const t0 = performance.now();
    if (asked === null) {
      over();
      return { key: '', done: true, station: null, stars: null, ms: 0 };
    }
    const got = step(asked);
    // (The whole row is there: nothing of what it was made of is asked for again.)
    if (got.done) over();
    return { ...got, key: asked.key, ms: performance.now() - t0 };
  };
}
export const towardLists = ({ station, stars }: TowardStep): ArrayBuffer[] => [...(station === null ? [] : [station.ink.buffer, station.far.buffer]), ...(stars === null ? [] : [stars.buffer])] as ArrayBuffer[];
/** How deep one looks in the inks of a depth, at a width: where the web under the map hands over, in that one's own. */
export const inkDepth = (wide: number): number => {
  const depth = Math.min(5.6, 1 + Math.log(MAP_WIDE.ly / wide) / Math.log(4));
  return Math.min(OWN.inks, depth) + (depth - Math.min(OWN.inks, depth)) * ownAt(wide);
};
