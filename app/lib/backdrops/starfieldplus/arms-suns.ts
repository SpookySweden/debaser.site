/**
 * GALAXY SUNS (docs/lanes/galaxy-suns/BRIEF.md): the suns one flies among in a galaxy. Every glow is made of suns; they stand in clouds and gaps; a sun is a point however near it is: near, it is only brighter. Its clouds are the
 * other lane's (`arms-clouds.ts`), its clusters and its heart `arms-knots.ts`; the two lanes meet in `arms-seam.ts`.
 *
 * SPACE IS LAID OUT IN BOXES of a few sizes; a box always holds the same suns, dealt from its own number and its place, so a picture hangs on where the eye is and on nothing else, and nothing is kept. In the great boxes lie the few
 * bright ones, seen from afar; in the small ones the many faint ones, seen from near by. Each comes up from nothing. The sums are a small kernel's (`arms-suns-kernel.ts`, from `Temp/posts2/suns.c`); here is what it is told.
 *
 * WHY IT IS STILL: a sun shares its light between the dots it stands between, so it glides and never hops; and few great ones stand near. (On the bench nearly all the flashes were true motion: a great sun a hundredth of a radius off
 * crosses 17 dots in one picture of a slow roll. No way of laying dots mends that, so the light here comes from great suns farther off: `docs/lanes/galaxy-suns/REPORT.md`.)
 */
import type { ArmsLook } from './arms-seam';
import type { Camera } from './universe';
import { seam, VEIL_DEEP } from './arms-seam';
import { ballTable, clusters, ownSuns } from './arms-knots';
import { SUNS } from './arms-suns-kernel';
import { BOX, MAPS, SIDE } from './hearth';
import { seenThrough } from './posts-haze';

type Kernel = {
  readonly memory: WebAssembly.Memory;
  open(): number; window(cells: number): number; at(what: number): number; begin(W: number, H: number, by: number, veiled: number): void; eye(w: number, h: number): void;
  field(from: number, to: number, seed: number, box: number, arms: number, strong: number): void; toward(t: number): void;
  family(which: number, seed: number): void; own(from: number, to: number, near: number, most: number): void; balls(from: number, to: number, room: number, see: number): void; crowd(w: number, h: number, most: number, keeps: number, cap: number, mist: number): void; lay(w: number, h: number): void; grid(): number; listed(): number; asked(): number;
};
/** The galaxy they are drawn of; and how far it is from being a disc: 0 (not given) a great spiral, 1 a small loose heap (`arms-small.ts`), with no heart, no stream, few clusters, its suns as thick one way as another. */
export type SunsLook = ArmsLook & { readonly loose?: number; /** (Of a small one:) how many times 384 x 216 dots the window has: a sun is one dot in any of them, so in a wide one its thin halo has more of them, or it would be the emptier. */ readonly wide?: number };
/** One size of boxes: how wide, how far off its suns are seen (in boxes), how many it holds where the galaxy is as bright as it gets, how bright they are. */
type Size = { readonly box: number; readonly sees: number; readonly many: number; readonly bright: number };
/**
 * THE LAW, one for every galaxy. `small`: suns of one dot at the most, by how near they are; `least`: the faintest of them. `great`: by their true light, few great and many small, over the square of how far off (`soft`: nearer than this
 * they grow no more). `strong`: how deep the gaps between their clouds are; `arms`: how much the suns a while old count, in a young galaxy and in an old one; `blue`: how many more dots so much young light makes; `thick`: how far
 * out of the disc's middle they lie, old and young; `knots`: how much the young crowd together. `bare`: how many more of the old ones there are, and how much brighter, where there is no gas left for their light to meet. `near`: nearer
 * than this a sun goes out softly as one passes it, small ones and great.
 */
export const LAW = {
  small: [{ box: 0.32, sees: 7, many: 130, bright: 2 }, { box: 0.16, sees: 7, many: 120, bright: 2 }, { box: 0.08, sees: 7, many: 165, bright: 2 }, { box: 0.04, sees: 8, many: 172, bright: 2 }] as Size[],
  great: [{ box: 0.32, sees: 5, many: 250, bright: 24 }, { box: 0.16, sees: 7, many: 46, bright: 22 }] as Size[],
  least: 0.12, most: 1, top: 44, soft: 0.09, strong: 1.15, arms: [0.35, 2.5] as readonly [number, number], blue: 2.4, bare: [0.76, 1.9] as readonly [number, number], near: [0.04, 0.1] as readonly [number, number],
  thick: [0.045, 0.016] as readonly [number, number], knots: 0.5, spill: 11, crisp: 0.9, faintest: 0.06, dust: [1.4, 3] as readonly [number, number],
  heart: 1.3, stream: 1, halo: 1, disc: 1, room: 9, reach: 0.45,
  /** How much of a place's dots suns may light (more is a glow), and how much of the light over that the glow keeps. */
  crowd: 0.3, keeps: 0.5, cap: 110,
  /** What is otherwise in a small loose galaxy (`loose`): how thick its suns lie and how far out there are any; how many of them stand where its own light is as strong, small ones, great ones, and of the young ones so many of those; how deep its gaps are; how much farther each is seen, there being nothing before it; `bare` again, for them; `halo`: how many suns lie in a wide thin halo round it, and how wide that is; and how much of their light is a thin glow, for there is no gas's to see (`leaves`: gone between so far off its middle and so far). */
  heap: { thick: 0.13, tall: 0.5, many: 0.62, great: 0.24, blue: 0.26, strong: 1.8, mist: 0.85, leaves: [0.5, 1.2] as readonly [number, number], far: 2, bare: [0.33, 1.15] as readonly [number, number], halo: [1.1, 0.85] as readonly [number, number] },
};
/** Colours of suns that are no dyes of a background's (`DYES` in `engine.ts`: any other name comes back white), mixed of those that are, so much of each: as near as they come to the page's own of that name. */
const MIXED: Readonly<Record<string, readonly (readonly [string, number])[]>> = { butter: [['sepia-paper', 0.45], ['tangerine', 0.3], ['daffodil', 0.25]], amber: [['sepia-paper', 0.42], ['tangerine', 0.38], ['daffodil', 0.2]], apricot: [['tangerine', 0.82], ['daffodil', 0.18]], cream: [['vellum', 0.9], ['tangerine', 0.1]], 'lilac-white': [['moon-ink', 0.5], ['white', 0.5]] };
/** Their inks by name, an old galaxy's beside a young one's: between the two, each goes over from the one to the other. Small old ones, young ones; then the great. */
const INKS: readonly (readonly [readonly string[], readonly string[]])[] = [
  [['vellum', 'butter', 'butter', 'apricot', 'tangerine', 'cream', 'white', 'butter'], ['butter', 'butter', 'amber', 'apricot', 'apricot', 'tangerine', 'light-red', 'vellum']],
  [['light-blue', 'lilac-white', 'white', 'light-blue'], ['vellum', 'vellum', 'white', 'butter']],
  [['butter', 'apricot', 'white', 'vellum', 'tangerine', 'white', 'cream', 'apricot'], ['tangerine', 'apricot', 'butter', 'tangerine', 'light-red', 'vellum', 'amber', 'apricot', 'butter', 'tangerine', 'butter', 'apricot', 'amber', 'tangerine', 'vellum', 'butter']],
  [['light-blue', 'white', 'lilac-white', 'light-blue'], ['vellum', 'white', 'butter', 'vellum']],
];

let kernel: Kernel | null | undefined;
function open(): Kernel | null {
  if (kernel !== undefined) return kernel;
  try {
    kernel = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(SUNS), (c) => c.charCodeAt(0)))).exports as unknown as Kernel;
    if (kernel.open() === 0) kernel = null;
    else floats(kernel, 7, 512 * 5).set(ballTable());
  } catch {
    kernel = null;
  }
  return kernel;
}
const floats = (k: Kernel, what: number, many: number): Float32Array => new Float32Array(k.memory.buffer, k.at(what), many);

/** Whose suns stand in the kernel, and what is being made: the field where they stand, some rows a picture. */
const now = { /** Whether the kernel's list of suns is the one last made for `LAST`; and whose dust and clouds were before them then. */ stands: false, behind: '', seed: Number.NaN, map: null as Float32Array | null, row: 0, turns: 0, there: 0, law: '', inked: '', heart: 0, halo: 0, many: 0, stream: 0, room: 0 };
/** All the numbers the kernel is told for this picture, and was for the one its list was made for. */
const TOLD = new Float32Array(256);
const LAST = new Float32Array(256);
/** Rows of the field worked out in one picture; and in how many pictures the same galaxy, a little older, goes over into what it is now. */
const ROWS = 32;
const TURNS = 60;
/** Ready to be drawn? If not, some of it is made. To be asked while one is still outside (the clouds' lane does): then they are there in time. Not asked, they come up over a third of a second, once they are made. */
export function sunsReady(look: SunsLook): boolean {
  const k = open();
  if (k === null) return false;
  const loose = look.loose ?? 0;
  const wide = Math.round(10 * Math.max(1, Math.min(2, look.wide ?? 1))) / 10;
  const law = `${loose}|${wide}|${LAW.strong}|${LAW.arms}|${Math.round(look.young * 50)}`;
  if (now.seed !== look.seed || now.map !== look.map || now.law !== law) {
    if (now.seed !== look.seed) Object.assign(now, { there: 0, turns: 0 });
    Object.assign(now, { seed: look.seed, map: look.map, law, row: 0 });
    const raw = floats(k, 3, SIDE * SIDE * MAPS);
    raw.set(look.map);
    // (Round a small one lies a wide thin halo of old suns, too thin for the map of it from outside: at its ragged edge too one stands among suns.)
    for (let j = 0; j < SIDE; j += 1) for (let i = 0; i < SIDE; i += 1) raw[(j * SIDE + i) * MAPS + 4] = loose <= 0 ? 0 : (loose * wide * LAW.heap.halo[0]) / (1 + ((((i + 0.5) / SIDE - 0.5) ** 2 + ((j + 0.5) / SIDE - 0.5) ** 2) * BOX ** 2) / LAW.heap.halo[1] ** 2) ** 2;
  }
  if (now.row < SIDE) {
    const old = 1 - Math.min(1, look.young * 1.5);
    k.field(now.row, now.row + ROWS, look.seed & 0xffff, BOX, LAW.arms[0] + (LAW.arms[1] - LAW.arms[0]) * old, LAW.strong + (LAW.heap.strong - LAW.strong) * loose);
    now.row += ROWS;
    if (now.row < SIDE) return now.turns > 0;
    const own = ownSuns(look.seed & 0xffff);
    const balls = clusters(look.seed & 0xffff, look.map, look.young, loose);
    floats(k, 5, own.list.length).set(own.list);
    floats(k, 6, balls.list.length).set(balls.list);
    Object.assign(now, { stands: false, heart: own.heart, stream: own.list.length / 5, halo: balls.halo, many: balls.many });
    // (The first time all of it at once: nobody sees it yet.)
    if (now.turns === 0) k.toward(1);
    now.turns = now.turns === 0 ? 1 : TURNS;
  }
  return true;
}

const rgb = (p: number): readonly [number, number, number] => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
function inkOf(look: ArmsLook, name: string): readonly [number, number, number] {
  const of = MIXED[name];
  if (of === undefined) return rgb(look.dye(name));
  const out: [number, number, number] = [0, 0, 0];
  for (const [dye, much] of of) rgb(look.dye(dye)).forEach((v, c) => (out[c] += v * much));
  return out;
}
function inked(k: Kernel, look: ArmsLook): void {
  const young = Math.min(1, look.young * 1.5);
  const key = `${look.seed}|${young.toFixed(2)}|${look.dye('tangerine')}|${look.dye('daffodil')}`;
  if (now.inked === key) return;
  const out = floats(k, 2, 64 * 4);
  INKS.forEach(([fresh, old], set) => {
    for (let n = 0; n < 16; n += 1) {
      const [a, b] = [inkOf(look, fresh[n % fresh.length]), inkOf(look, old[n % old.length])];
      for (let c = 0; c < 3; c += 1) out[(set * 16 + n) * 4 + c] = b[c] + (a[c] - b[c]) * young;
    }
  });
  now.inked = key;
  now.stands = false;
}

/** What the last picture had: how many suns were asked and how many stand in it, and where (the checks: across, down, how far off, how bright, which ink). */
export function sunsSeen(): { readonly asked: number; readonly many: number; readonly x: Float32Array; readonly y: Float32Array; readonly far: Float32Array; readonly light: Float32Array; readonly ink: Uint32Array; readonly inks: Float32Array; /** The glow of those too thick to tell apart: four numbers a square of eight dots, so many a row. */ readonly glow: Float32Array; readonly row: number } | null {
  const k = open();
  if (k === null) return null;
  const many = k.listed();
  return { asked: k.asked(), many, x: floats(k, 8, many), y: floats(k, 9, many), far: floats(k, 10, many), light: floats(k, 11, many), ink: new Uint32Array(k.memory.buffer, k.at(12), many), inks: floats(k, 2, 256), glow: floats(k, 18, 48_000), row: k.grid() };
}

/** One picture's suns, over what is there: the brighter of the two in every dot. (`arms-seam.ts` says what each is.) */
export function sunsIn(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, look: SunsLook, share: number): void {
  if (share <= 0 || !sunsReady(look)) return;
  const k = open();
  if (k === null) return;
  if (now.room !== w * h) {
    if (k.window(w * h) === 0) return;
    now.room = w * h;
    now.stands = false;
  }
  const loose = look.loose ?? 0;
  now.there = Math.min(1, now.there + 1 / 20);
  if (now.turns > 1) {
    now.stands = false;
    k.toward(1 / now.turns);
    now.turns -= 1;
  }
  inked(k, look);
  const { buffer } = k.memory;
  // (A small galaxy has no march before it: what the last one saw was another galaxy.)
  const dusty = loose < 1 && seenThrough.upto !== null && seenThrough.by > 0 && Math.ceil(w / seenThrough.by) === seenThrough.W && Math.ceil(h / seenThrough.by) === seenThrough.H;
  TOLD.set([camera.x / unit, camera.y / unit, camera.z / unit, camera.fx, camera.fy, camera.fz, camera.rx, camera.ry, camera.rz, camera.ux, camera.uy, camera.uz, camera.focal, share * (now.there >= 1 ? 1 : now.there), LAW.dust[0], LAW.dust[1], 0, 1 / BOX, LAW.spill, LAW.faintest, VEIL_DEEP, 1 / LAW.crisp, 0.16 + (LAW.heap.tall - 0.16) * loose]);
  const veiled = seam.w === w && seam.h === h;
  const blue = LAW.blue * look.young;
  const thick = LAW.thick.map((v) => v + (LAW.heap.thick - v) * loose);
  const bare = 1 - Math.min(1, look.gas * 1.4);
  const [more, brighter] = [0, 1].map((k) => 1 + (LAW.bare[k] + (LAW.heap.bare[k] - LAW.bare[k]) * loose - 1) * bare);
  const sizes = [...LAW.small, ...LAW.great];
  const F = TOLD.subarray(64);
  sizes.forEach(({ box, sees, many, bright }, n) => {
    const great = n >= LAW.small.length;
    const heaped = 1 + ((great ? LAW.heap.great : LAW.heap.many) - 1) * loose;
    const wide = 1 + (LAW.heap.far - 1) * loose;
    F.set([box, sees * box * (great || box < 0.08 ? 1 : wide), !great && box >= 0.08 ? 1 : 0, many * more * heaped, many * blue * heaped * (1 + (LAW.heap.blue - 1) * loose), LAW.least, great ? 0.02 * (box / 0.016) * box * box * bright * brighter : 3 * box * bright * brighter * wide, great ? LAW.top : LAW.most, great ? 1 : 0, LAW.soft, great ? LAW.near[1] : LAW.near[0], thick[0], thick[1], box <= 0.16 ? LAW.knots : 0, n + 1, 1], n * 16);
  });
  // (Of a small one's glow there is the less, the farther one has come out of it.)
  const out = Math.max(0, Math.min(1, (Math.hypot(camera.x, camera.y, camera.z) / unit - LAW.heap.leaves[0]) / (LAW.heap.leaves[1] - LAW.heap.leaves[0])));
  TOLD.set([LAW.heap.mist * loose * Math.max(1, Math.min(2, look.wide ?? 1)) * (1 - out * out * (3 - 2 * out)), LAW.heart, LAW.stream, LAW.halo, LAW.disc, LAW.room, LAW.reach, LAW.crowd, LAW.keeps, LAW.cap, loose], 32);
  // (While nothing has moved, neither the eye nor what stands before them, they are the very same suns: they are only laid again.)
  const behind = `${look.seed}|${w}|${h}|${veiled ? seam.made : -1}|${dusty ? seenThrough.made : -1}`;
  if (!now.stands || now.behind !== behind || !TOLD.every((v, n) => v === LAST[n])) {
    LAST.set(TOLD);
    Object.assign(now, { stands: true, behind });
    floats(k, 0, 64).set(TOLD.subarray(0, 64));
    floats(k, 1, sizes.length * 16).set(F.subarray(0, sizes.length * 16));
    if (dusty) floats(k, 16, seenThrough.W * seenThrough.H * 4).set(seenThrough.upto as Float32Array);
    if (veiled) {
      floats(k, 14, w * h).set(seam.veil);
      floats(k, 15, w * h).set(seam.veilFar);
      if (seam.square !== null) {
        const { through, farthest } = seam.square;
        const to = floats(k, 19, through.length * 2);
        for (let n = 0; n < through.length; n += 1) {
          to[n * 2] = through[n];
          to[n * 2 + 1] = farthest[n];
        }
      }
    }
    k.begin(dusty ? seenThrough.W : 0, seenThrough.H, seenThrough.by, veiled ? (seam.square === null ? 1 : 2) : 0);
    k.eye(w, h);
    for (let n = 0; n < sizes.length; n += 1) k.family(n, look.seed & 0xffff);
    if (LAW.heart > 0 && loose < 1) k.own(0, now.heart, 0.75 * LAW.heart, 1.5);
    if (LAW.stream > 0 && loose < 1) k.own(now.heart, now.stream, 0.9 * LAW.stream, 1.5);
    if (LAW.halo > 0) k.balls(0, now.halo, LAW.room, 99);
    if (LAW.disc > 0) k.balls(now.halo, now.many, LAW.room, LAW.reach);
    k.crowd(w, h, LAW.crowd, LAW.keeps, LAW.cap, TOLD[32]);
  }
  new Uint32Array(buffer, k.at(0), 64)[16] = look.ground >>> 0;
  const picture = new Uint32Array(buffer, k.at(13), w * h);
  picture.set(pixels.length === w * h ? pixels : pixels.subarray(0, w * h));
  k.lay(w, h);
  pixels.set(picture);
}
