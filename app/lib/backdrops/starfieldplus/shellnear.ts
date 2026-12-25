/**
 * WHAT A DYING SUN LETS GO OF, CLOSE BY: the shells of one like ours, lit in order of heat round its bare ember; the two lobes a great one throws; the torn shell of a
 * blast. Seen from its own system, in its first minutes; from farther off it is a cloud of the galaxy's (`nebula/`), made from the same `ShellForm`.
 *
 * It is thin skins of gas, one inside another, that run out together and keep their form: each is a ball unfolded (`giant.ts` wayOf) with how far out it is and how
 * much gas it has, each way. A line of sight goes through each skin twice, before and behind; where it runs along one it is brightest, so a shell seen from
 * outside is a ring with nobody drawing a ring. The light of all of them is added up and laid over the dark in dots.
 */
import { atWay, lot, wayOf } from './giant';
import { many, noise } from './nebula/volume';

export type ShellForm = {
  readonly seed: number;
  /** `ring`: puffs lit by an ember; `lobes`: a great sun's outburst; `torn`: a blast's; `late`: an ember's that was fed too much: nothing but what suns make, so no red gas in it, and rounder. */
  readonly kind: 'ring' | 'lobes' | 'torn' | 'late';
  /** The way it was turned, and how far what went round it (or its own spin) has pressed it in at the waist: 0 round, 1 two lobes. */
  readonly axis: readonly [number, number, number];
  readonly waist: number;
  /** How uneven, 0 to 1: a torn one has whole sides missing. */
  readonly uneven: number;
};
/** How far its gas is lit, 0 (not yet: only the dead sun's last red light on it) to 1; and how far on it is, 0 fresh to 1 gone thin. */
export type ShellMoment = { readonly lit: number; readonly age: number };

/* ------------------------------------------------------------------ what it is made of */
type Rgb = readonly [number, number, number];
/** A skin: how far out, how thick, how bright, when its light reaches it (`at`), its colour lit and unlit, how ragged, threads (1) or soft lumps (0), how fine, how holed. */
type Leaf = { readonly form: ShellForm; readonly salt: number; readonly out: number; readonly thick: number; readonly much: number; readonly at: number; readonly hot: Rgb; readonly cold: Rgb; readonly ragged: number; readonly ridges: number; readonly fine: number; readonly gaps: number };
type Body = { readonly leaves: readonly Leaf[]; readonly fill: { readonly out: number; readonly ink: Rgb; readonly pale: Rgb; readonly much: number } | null };
const clamp = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const EMBER: Rgb = [150, 62, 34];
function bodyOf(form: ShellForm): Body {
  const u = form.uneven;
  const leaf = (salt: number, out: number, thick: number, much: number, at: number, hot: Rgb, cold: Rgb, ragged: number, ridges: number, fine: number, gaps: number, as: ShellForm = form): Leaf => ({ form: as, salt, out, thick, much, at, hot, cold, ragged, ridges, fine, gaps });
  // Hottest and bluest nearest the ember, then green, gold and orange, and dull red where its light runs out. (`at`: how far its light has to have come.)
  if (form.kind === 'ring') return {
    fill: { out: 0.7, ink: [12, 50, 196], pale: [104, 178, 226], much: 0.66 },
    leaves: [
      leaf(1, 0.66, 0.1, 0.55, 0.25, [96, 214, 216], EMBER, 0.1, 0.25, 5, 0),
      leaf(2, 0.8, 0.09, 0.62, 0.45, [236, 222, 176], EMBER, 0.09, 0.35, 7, 0),
      leaf(3, 0.93, 0.06, 0.8, 0.62, [255, 158, 58], EMBER, 0.09, 0.3, 6, 0),
      leaf(4, 1.02, 0.1, 0.5, 0.8, [214, 70, 30], EMBER, 0.24, 0.45, 5, 0.42),
      leaf(5, 1.3, 0.2, 0.26, 0.9, [150, 34, 30], [90, 34, 26], 0.4, 0.7, 4, 0.5),
    ],
  };
  if (form.kind === 'lobes') return {
    fill: null,
    leaves: [
      leaf(1, 0.92, 0.12, 0.8, 0, [232, 212, 226], EMBER, 0.24, 0.2, 9, 0),
      leaf(2, 0.98, 0.05, 0.85, 0, [206, 92, 78], EMBER, 0.26, 0.85, 8, 0),
      leaf(3, 1.35, 0.16, 0.42, 0, [196, 54, 48], EMBER, 0.45, 0.6, 5, 0.52, { ...form, kind: 'torn', waist: 0 }),
    ],
  };
  if (form.kind === 'late') return {
    fill: { out: 0.5, ink: [120, 200, 170], pale: [170, 214, 190], much: 0.35 },
    leaves: [
      leaf(1, 1, 0.04, 1.1, 0, [120, 150, 255], [255, 236, 200], 0.1, 0.9, 5, 0.36),
      leaf(2, 0.9, 0.09, 0.95, 0, [110, 226, 190], [255, 226, 170], 0.16, 0.25, 7, 0.3),
      leaf(3, 0.74, 0.14, 0.7, 0, [250, 206, 116], [255, 206, 130], 0.22, 0.3, 6, 0.4),
    ],
  };
  // The gas it ran into: glowing blue-white where the front has just gone through, red where it cools behind that.
  return {
    fill: null,
    leaves: [
      leaf(1, 1.02, 0.035, 1.5, 0, [112, 208, 222], [255, 214, 160], 1, 1, 3.6, 0.42),
      leaf(2, 0.95, 0.05, 1.2, 0, [74, 146, 206], [255, 190, 120], 1, 1, 4.6, 0.42),
      leaf(3, 0.9, 0.07, 1.7, 0, [240, 58, 74], [255, 140, 70], 1, 1, 3.8, 0.38),
      leaf(4, 0.76, 0.09, 1.1, 0, [190, 36, 66], [255, 110, 60], 1.2, 1, 4.2, 0.46),
      leaf(5, 1.24, 0.05, 1, 0, [84, 158, 172], [255, 190, 120], 0.8, 1, 3.6, 0.44),
    ],
  };
}

/**
 * A blast is mostly holes (the coordinator, 2026-12-24): thin threads of gas in skins one inside another, a bright broken rim, and next to nothing before its middle.
 * `sides`, how much farther out or in whole sides of it are, the same for all its skins; `own`, how much each skin has besides of its own, so that they cross; `lean`, how much farther it got on the side it was thrown
 * to; `missing`, over how much of it there is none, in no skin; `thread`, how thin its threads are, `bright` how bright; `face`, how much is seen of a skin looked straight through, against one looked along.
 */
export const TORN = { sides: 0.2, own: 0.34, lean: 0.24, missing: 0.55, thread: 22, bright: 3.6, face: 0.1 };

/* ------------------------------------------------------------------ made a little a picture (Luke's laptop has 16 thousandths of a second for a picture, all of it) */
/**
 * THREE THINGS ARE KEPT, each worked out some rows a picture and none of them ever whole in one:
 *   its SKINS   how far out each is and how much gas it has, each way; once for a sun (made while it still pulses: `shellSoon`);
 *   its VIEW    what a line of sight goes through, over a square plate as wide as the shell, for the way it is looked at from; made again as the camera goes round;
 *   its SUM     every shell on its way out at once, each at its own width and in its own light, as one plate; made again as they run out, the last one dissolving into the next.
 * Only the sum is laid on the picture, once. For whoever comes in the middle of it, all three are made coarse at once (`COARSE`), and the full ones dissolve in.
 */
export const PLATE = { side: 208, out: 1.75, rows: 9, turned: 0.004 } as const;
const [SIDE, COARSE_SIDE, COARSE_PLATE, UNEVEN] = [88, 22, 52, 64];
/** How much a picture, in rows: of the skins, of a view at the most, of the sum. */
export const A_PICTURE = { skins: 15, view: 24, sum: 14 } as const;
type Skins = { readonly side: number; readonly far: Float32Array[]; readonly gas: Float32Array[]; readonly reach: number[]; readonly uneven: Float32Array | null; readonly wide: number; k: number; row: number; ready: boolean };
/** The camera's own ways, as `universe.ts` Camera has them. */
export type Ways = { readonly rx: number; readonly ry: number; readonly rz: number; readonly ux: number; readonly uy: number; readonly uz: number; readonly fx: number; readonly fy: number; readonly fz: number };
/** (`made`: one higher each time any is begun. A plate is used again and again, so which it is does not tell what is on it.) */
type View = { readonly side: number; readonly data: Float32Array; of: Ways; skins: Skins; made: number };
let begun1 = 0;
type Kept = { readonly name: string; readonly form: ShellForm; readonly body: Body; skins: Skins; coarse: Skins | null; view: View | null; next: View | null; spare: View | null; row: number };
/** So many are kept made, the one longest unseen let go of first. */
const KEEP = 10;
let KEPT = new Map<number, Kept>();
const way = new Float32Array(3);
const waysOf = (w: Ways): Ways => ({ rx: w.rx, ry: w.ry, rz: w.rz, ux: w.ux, uy: w.uy, uz: w.uz, fx: w.fx, fy: w.fy, fz: w.fz });
const apart = (a: Ways, b: Ways): number => Math.abs(a.fx - b.fx) + Math.abs(a.fy - b.fy) + Math.abs(a.fz - b.fz) + Math.abs(a.rx - b.rx) + Math.abs(a.ry - b.ry) + Math.abs(a.rz - b.rz);
/** How many suns' new shells may be begun in one picture, and the share of a picture's rows each sun has. */
const made = { left: 1, share: 1 };
export const shellsMayBeMade = (suns = 1): void => void Object.assign(made, { left: 1, share: Math.max(0.25, 1 / Math.max(1, suns)) });
/** The share of a picture's rows the next sun's shells have. */
export const shellShare = (share: number): void => void (made.share = share);

const newSkins = (body: Body, side: number): Skins => {
  const wide = side === SIDE ? UNEVEN : UNEVEN / 4;
  return { side, far: body.leaves.map(() => new Float32Array(side * side)), gas: body.leaves.map(() => new Float32Array(side * side)), reach: body.leaves.map(() => 0), uneven: body.fill === null ? null : new Float32Array(wide * wide), wide, k: 0, row: 0, ready: false };
};
/** The next row of a sun's skins. */
function skinRow(body: Body, skins: Skins): void {
  const { side } = skins;
  const j = skins.row;
  if (skins.k >= body.leaves.length) {
    // (How uneven the hot thin gas inside is, over the plate.)
    const { wide, uneven } = skins;
    if (uneven !== null) for (let i = 0; i < wide; i += 1) uneven[j * wide + i] = 0.75 + 0.5 * noise((((i + 0.5) / wide) * 2 - 1) * PLATE.out * 3 + 5, (((j + 0.5) / wide) * 2 - 1) * PLATE.out * 3 + 9, body.leaves[0].form.seed % 17);
    skins.row += 1;
    if (uneven === null || skins.row >= wide) skins.ready = true;
    return;
  }
  const l = body.leaves[skins.k];
  const { form, salt, ragged, ridges, fine, gaps } = l;
  const [far, gas] = [skins.far[skins.k], skins.gas[skins.k]];
  const o = lot(form.seed, salt, 1) * 40;
  const [ax, ay, az] = form.axis;
  const [lx, ly, lz] = [lot(form.seed, 9, 2) - 0.5, lot(form.seed, 9, 3) - 0.5, lot(form.seed, 9, 4) - 0.5];
  const ll = 1 / Math.hypot(lx, ly, lz);
  const torn = form.kind === 'torn';
  const from = (form.seed % 97) * 0.7;
  const [none, whole] = [gaps - 0.17, gaps + 0.1];
  for (let i = 0; i < side; i += 1) {
    wayOf(i, j, side, way);
    const x = way[0];
    const y = way[1];
    const z = way[2];
    const c = Math.abs(x * ax + y * ay + z * az);
    const lop = (x * lx + y * ly + z * lz) * ll;
    // Pressed in at the waist it runs out along the way it turned.
    const w = form.waist;
    const shape = form.kind === 'lobes' ? 0.1 + 0.9 * smooth(0.03, 0.78, c) ** 0.75 : 1 + w * (0.42 * c * c - 0.34 * (1 - c) ** 2);
    const big = noise(x * 1.7 + o, y * 1.7 + 3, z * 1.7 + 8) - 0.5;
    const rough = many(x * 4 + o, y * 4 + 11, z * 4, 3) - 0.5;
    // (A blast's skins have a shape of its own each, besides the one they share: all of one outline they looked like the lines on a map.)
    const out = torn
      ? 1 + TORN.sides * (2 * many(x * 1.3 + from, y * 1.3 + 4, z * 1.3, 2) - 1) + TORN.own * ragged * (0.7 * big + 0.8 * rough) + TORN.lean * form.uneven * lop
      : shape * (1 + ragged * (0.5 * big + 0.55 * rough) + form.uneven * 0.16 * lop);
    far[j * side + i] = out;
    if (out * l.out + l.thick > skins.reach[skins.k]) skins.reach[skins.k] = out * l.out + l.thick;
    const bx = x + 0.24 * big;
    const by = y + 0.24 * rough;
    const bz = z - 0.24 * big;
    const lumps = many(bx * fine + o, by * fine, bz * fine + 5, 4);
    const r1 = 1 - Math.abs(2 * many(bx * fine * 0.8 + 17 + o, by * fine * 0.8, bz * fine * 0.8, 3) - 1);
    const thread = torn ? TORN.bright * r1 ** TORN.thread : r1 ** 6;
    const body1 = ridges * thread * 1.5 + (1 - ridges) * smooth(0.3, 0.75, lumps) * 1.15;
    // (Its farthest skin is only there on the side it was thrown to: its long fingers.)
    const through = torn ? smooth(TORN.missing - 0.07, TORN.missing + 0.05, many(x * 1.7 + from + 23, y * 1.7 + from, z * 1.7 + 6, 3) + form.uneven * 0.08 * lop) * (salt === 5 ? smooth(0.1, 0.6, lop) : 1) : 1;
    const holes = through * (gaps <= 0 ? 1 : smooth(none, whole, many(x * 1.25 + 31 + o, y * 1.25 + o, z * 1.25, 3) + form.uneven * 0.2 * lop));
    // (A ring's gas is thickest round its waist.)
    const belt = form.kind === 'ring' ? 0.55 + 0.75 * (1 - c * c) * (0.4 + w) : 1;
    gas[j * side + i] = (0.12 * (1 - ridges) + body1) * holes * belt * (form.kind === 'torn' ? Math.max(0.2, 1 + 1.1 * form.uneven * lop) : 1); // (Thrown harder one way, a blast is brighter that way.)
  }
  skins.row += 1;
  if (skins.row >= side) {
    skins.k += 1;
    skins.row = 0;
  }
}

/** A row of a view: for each place of the plate, how much of each skin's gas lies on the line of sight there. */
function viewRow(kept: Kept, view: View, row: number): void {
  const { out: wide } = PLATE;
  const { side, data, skins, of: ways } = view;
  const { leaves } = kept.body;
  const [ring, lobes, torn] = [kept.form.kind === 'ring', kept.form.kind === 'lobes', kept.form.kind === 'torn'];
  const n = leaves.length;
  const v = ((row + 0.5) / side) * 2 * wide - wide;
  // (Past the farthest any of them reaches there is nothing: wiped in one go, not asked skin by skin. And the way of a line of sight across the plate is one for all its skins.)
  let most = 0;
  for (let k = 0; k < n; k += 1) most = Math.max(most, skins.reach[k]);
  data.fill(0, row * side * n, (row + 1) * side * n);
  const { fx, fy, fz } = ways;
  const [vx, vy, vz] = [v * ways.ux, v * ways.uy, v * ways.uz];
  for (let i = 0; i < side; i += 1) {
    const u = ((i + 0.5) / side) * 2 * wide - wide;
    const b2 = u * u + v * v;
    if (b2 >= wide * wide) continue;
    const b = Math.sqrt(b2);
    if (b > most) continue;
    const ax = u * ways.rx - vx;
    const ay = u * ways.ry - vy;
    const az = u * ways.rz - vz;
    for (let k = 0; k < n; k += 1) {
      const l = leaves[k];
      let sum = 0;
      // (Past the farthest it reaches anywhere there is none of it.)
      if (b <= skins.reach[k]) for (let way1 = -1; way1 <= 1; way1 += 2) {
        // Where the line meets the skin: guessed as a ball, then mended by how far out it is there.
        let deep = Math.sqrt(Math.max(0, l.out * l.out - b2)) * way1;
        let s = 1 / Math.sqrt(b2 + deep * deep + 1e-9);
        const out = l.out * atWay(skins.far[k], skins.side, (ax + deep * fx) * s, (ay + deep * fy) * s, (az + deep * fz) * s);
        if (b > out + l.thick) continue;
        deep = Math.sqrt(Math.max(0, out * out - b2)) * way1;
        s = 1 / Math.sqrt(b2 + deep * deep + 1e-9);
        const gas = atWay(skins.gas[k], skins.side, (ax + deep * fx) * s, (ay + deep * fy) * s, (az + deep * fz) * s);
        // How much of the skin the line goes through: most where it runs along it.
        const along = b < out ? l.thick / Math.sqrt(1 - (b / out) ** 2 + l.thick * 0.9) : (l.thick * 1.05 * (1 - (b - out) / l.thick)) / Math.sqrt(l.thick * 0.9);
        // (An outburst's lobes are thick with dust: lit all over, not only along their rims.)
        // (And the nearer lobe hides the farther one behind it.)
        const behind = lobes && k < 2 && way1 > 0 && sum > 0.02 ? 0.12 : 1;
        sum += lobes && k < 2 ? behind * gas * (0.5 + 1.5 * along) : gas * along * (ring ? Math.min(4.6, 1.2 + 4.2 * along) : torn ? 3.4 * (TORN.face + (1 - TORN.face) * Math.min(1, (along * along * 0.9) / l.thick)) : 3.1);
      }
      data[(row * side + i) * n + k] = sum;
    }
  }
}
const newView = (kept: Kept, side: number, skins: Skins, ways: Ways): View => ({ side, data: new Float32Array(side * side * kept.body.leaves.length), of: waysOf(ways), skins, made: (begun1 += 1) });
/** A view made whole at once: the coarse one, or (nothing moves) the full one. */
function viewAtOnce(kept: Kept, side: number, skins: Skins, ways: Ways): View {
  const view = newView(kept, side, skins, ways);
  for (let row = 0; row < side; row += 1) viewRow(kept, view, row);
  return view;
}

const nameOf = (form: ShellForm): string => `${form.seed}/${form.kind}/${form.waist}/${form.uneven}/${form.axis}`;
function keptOf(which: number, form: ShellForm): Kept {
  const name = nameOf(form);
  let kept = KEPT.get(which);
  if (kept === undefined || kept.name !== name) {
    const body = bodyOf(form);
    kept = { name, form, body, skins: newSkins(body, SIDE), coarse: null, view: null, next: null, spare: null, row: -1 };
  }
  KEPT.delete(which);
  if (KEPT.size >= KEEP) KEPT.delete(KEPT.keys().next().value as number);
  KEPT.set(which, kept);
  return kept;
}
/** A picture's share of what is still to be made: the skins first, then the view. */
function goOn(kept: Kept, ways: Ways): void {
  const { skins } = kept;
  if (!skins.ready) {
    for (let k = Math.max(3, Math.round(A_PICTURE.skins * made.share)); k > 0 && !skins.ready; k -= 1) skinRow(kept.body, skins);
    // (Meanwhile the coarse one is kept to the way you look: it is small.)
    if (kept.view !== null && kept.coarse !== null && apart(kept.view.of, ways) > PLATE.turned * 4) kept.view = viewAtOnce(kept, COARSE_PLATE, kept.coarse, ways);
    return;
  }
  kept.coarse = null;
  const off = kept.view === null ? 0 : apart(kept.view.of, ways);
  if (kept.next === null && (kept.view === null || kept.view.skins !== skins || kept.view.side !== PLATE.side || off > PLATE.turned)) {
    kept.next = kept.spare ?? newView(kept, PLATE.side, skins, ways);
    Object.assign(kept.next, { of: waysOf(ways), skins, made: (begun1 += 1) });
    kept.spare = null;
    kept.row = 0;
  }
  if (kept.next === null) return;
  // (The faster you go round it, the more of it a picture, but never more than there is time for.)
  const most = Math.max(3, Math.round(Math.min(A_PICTURE.view, kept.view === null || kept.view.side !== PLATE.side ? A_PICTURE.view : PLATE.rows * (1 + 40 * off)) * made.share));
  for (let k = 0; k < most && kept.row < PLATE.side; k += 1, kept.row += 1) viewRow(kept, kept.next, kept.row);
  if (kept.row >= PLATE.side) {
    kept.spare = kept.view !== null && kept.view.side === PLATE.side ? kept.view : null;
    kept.view = kept.next;
    kept.next = null;
    kept.row = -1;
  }
}
/** A shell that is on its way (its sun still pulses): made ahead, a little a picture, so that when it comes nothing has to wait for it. */
export function shellSoon(which: number, form: ShellForm, ways: Ways): void {
  const kept = keptOf(which, form);
  if (kept.view === null || kept.view.side !== PLATE.side) goOn(kept, ways);
}
/** (Read by the check.) Whether sun `which`'s shell has been made whole. */
export const shellMade = (which: number): boolean => KEPT.get(which)?.view?.side === PLATE.side;

const BAYER = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (n) => (n + 0.5) / 16);
const STEPS = 11;
const SMALL = 9;
/** Under this many cells to its rim there is room for a warm speck with something blue in it, and no more. */
const TINY = 3;
/**
 * What a blast throws ahead of itself: clumps of the sun's own metal, the most of them to the side it is lopsided to, faster than the shell, each with the streak it leaves. They fade as they thin.
 * (Real ones: Cassiopeia A's knots and its jet.)
 */
function drawClumps(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, form: ShellForm, moment: ShellMoment, much: number, ways: Ways, ground: number, hot: number, inks: From['inks']): void {
  const fades = much * (1 - smooth(0.25, 0.75, moment.age)) * smooth(SMALL, 2 * SMALL, r);
  if (fades < 0.03 || r < SMALL) return;
  const l0 = [lot(form.seed, 9, 2) - 0.5, lot(form.seed, 9, 3) - 0.5, lot(form.seed, 9, 4) - 0.5];
  const ll = 1 / Math.hypot(l0[0], l0[1], l0[2]);
  const count = form.kind === 'late' ? 12 : 34;
  for (let n = 0; n < count; n += 1) {
    // (Two in three with the lean of it, the rest anywhere.)
    const lean = n % 3 === 0 ? 0 : 1.1;
    const d = [0, 1, 2].map((c) => l0[c] * ll * lean + 2 * lot(form.seed, 40 + n, c) - 1);
    const dl = 1 / Math.hypot(d[0], d[1], d[2]);
    const u = (d[0] * ways.rx + d[1] * ways.ry + d[2] * ways.rz) * dl;
    const v = -(d[0] * ways.ux + d[1] * ways.uy + d[2] * ways.uz) * dl;
    const out = 1.08 + 0.42 * lot(form.seed, 40 + n, 4) ** 2 + (lean > 0 ? 0.16 : 0);
    const from = 0.7 * out;
    const thick = Math.max(0.6, r * (0.004 + 0.014 * lot(form.seed, 40 + n, 5)));
    const across = Math.hypot(u, v) * r;
    const steps = Math.max(2, Math.ceil(across * (out - from)));
    const [px, py] = across < 1 ? [0, 0] : [(-v * r) / across, (u * r) / across];
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const at = from + (out - from) * t;
      // A round knot at its head, as long as it is wide, and what it leaves behind it: a streak thinning out toward the shell. (Under a cell and a
      // half across there is no room for a round thing: one bright cell, one cell wide behind it, or it is a small cross.)
      const off = Math.abs(across * (out - from) * (1 - t) - thick) / thick;
      const knot = off < 1 ? Math.sqrt(1 - off * off) : 0;
      const half = thick < 1.5 ? 0 : thick * Math.max(0.12 + 0.3 * t, knot);
      const light = fades * (0.03 + 0.45 * t ** 2 * (t > 0.9 ? 0.4 : 1) + 0.8 * knot) * (0.6 + 0.4 * lot(form.seed, 40 + n, 6));
      for (let q = -Math.ceil(half); q <= Math.ceil(half); q += 1) {
        const x = Math.floor(cx + u * r * at + px * q);
        const y = Math.floor(cy + v * r * at + py * q);
        if (x < 0 || x >= w || y < 0 || y >= h) continue;
        const by = light * Math.max(0, 1 - Math.abs(q) / (half + 0.6));
        if (by <= 0.04 + BAYER[((y & 3) << 2) + (x & 3)] * 0.22) continue;
        const was = pixels[y * w + x] === 0 ? ground : pixels[y * w + x];
        // White-gold as it is thrown, then blue-white at its head and red along its streak.
        const cold = inks === null ? [226 - 90 * t, 70 + 150 * t, 86 + 168 * t] : inks[1];
        const part = (c: number): number => { const own = cold[c] + ([255, 226, 172][c] - cold[c]) * (inks === null ? hot : 0); const b = Math.min(1, by * 1.25); return Math.min(255, ((was >>> (8 * c)) & 255) * (1 - b) + own * b); };
        pixels[y * w + x] = (0xff000000 | (part(2) << 16) | (part(1) << 8) | part(0)) >>> 0;
      }
    }
  }
}
/**
 * HOW IT IS SEEN FROM HERE. `wide`: 1 while its shell truly covers more than a cell, 0 where it is no more than one star; `star`: how much of its light a star shows at that distance; `inks`: what the way of seeing makes
 * of its heart and its rim (null: NATURAL, or none: its own colours).
 */
export type From = { readonly wide: number; readonly star: number; readonly inks: readonly [Rgb, Rgb] | null };
/**
 * A small one: what is hot in its middle, what is cooler round that, by the same colours. Truly smaller than a cell it is ONE cell, a star among the others and no brighter, which adds its light and darkens nothing; its rim
 * comes only as its shell truly covers more. (Nine cells at full strength, kept so that it could be found from afar, were stickers on a galaxy fifty long, 2026-12-25.)
 */
function drawSmall(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, form: ShellForm, moment: ShellMoment, much: number, ground: number, hot: number, from?: From): void {
  const wide = from === undefined ? 1 : from.wide;
  const [core0, rim0] = form.kind === 'ring' ? [[70, 130, 214], [246, 160, 74]] : form.kind === 'lobes' ? [[226, 200, 220], [190, 80, 70]] : form.kind === 'late' ? [[236, 214, 150], [120, 180, 240]] : [[226, 60, 80], [120, 190, 250]];
  const [core, rim] = from === undefined || from.inks === null ? [core0, rim0] : from.inks;
  const gold = from === undefined || from.inks === null ? hot : 0;
  const lit = form.kind === 'ring' ? 0.25 + 0.75 * moment.lit : 1;
  // (A spark sits on its cells whole, as a star does: between them it would shimmer as you go.)
  if (r < 2.4) [cx, cy] = [Math.floor(cx) + 0.5, Math.floor(cy) + 0.5];
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y += 1) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, Math.ceil(cx + r)); x += 1) {
    const q = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
    if (q >= 1) continue;
    // (A spark: its heart in one cell, its rim in the four round it, no dots. A ring's in the four corners too: its ember's own twinkle lies over the others.)
    const spark = r < 2.4;
    const out = spark ? (q < 0.3 ? 0 : 1) : smooth(0.45, 0.8, q);
    const light = much * lit * (1 - 0.6 * moment.age) * (spark ? (q < 0.3 ? 2.8 : q < (form.kind === 'ring' ? 0.95 : 0.8) ? 1.6 : 0) : (0.35 + 0.65 * out) * (1 - smooth(0.82, 1, q)));
    const steps = light * 6;
    const left = q < 0.3 ? wide + (1 - wide) * (from === undefined ? 1 : from.star) : wide;
    const by = spark ? Math.min(1, light) * left : (Math.floor(steps) + (steps % 1 > BAYER[((y & 3) << 2) + (x & 3)] ? 1 : 0)) / 6;
    if (by <= 0) continue;
    const was = pixels[y * w + x] === 0 ? ground : pixels[y * w + x];
    const part = (n: number): number => { const own = core[n] + (rim[n] - core[n]) * out; const as = own + ([255, 200, 130][n] - own) * gold; const under = (was >>> (8 * n)) & 255; const laid = Math.min(255, under * (1 - 0.6 * by) + as * by); return laid < under ? laid + (under - laid) * (1 - wide) : laid; };
    pixels[y * w + x] = (0xff000000 | (part(2) << 16) | (part(1) << 8) | part(0)) >>> 0;
  }
}

/* ------------------------------------------------------------------ all of a sun's shells as one plate */
/** One of them now: how wide (in any unit, the same for all of them), its moment, and how bright all of it is. */
export type Out = { readonly wide: number; readonly lit: number; readonly age: number; readonly much: number };
type Laid = { outs: Out[]; hot: number; kept: Kept; view: View; made: number; ref: number };
/** What was shown last (`seen`): a jump in time is told by that, not by what is kept, which is always a little behind. */
/** (Light on it, red green blue as it is laid, and how much it covers: 0 to 1 for one shell.) `base`: how far the last whole one has dissolved into the newest. */
type Sum = { seen: Laid | null; was: Float32Array; is: Float32Array; next: Float32Array; now: Float32Array; /** From where to where each row of those four has anything (`endsIn`): a shell is round, and its plate a square with a wide rim. */ ends: { was: Int16Array; is: Int16Array; next: Int16Array; now: Int16Array }; of: Laid | null; to: Laid | null; row: number; base: number; glow0: number; glow1: number; shown: number; last: number; live: boolean; coarse: boolean; lo: Int16Array; hi: Int16Array; /** `now` made smaller, by halves (`smaller`): how many of them are of what is shown. */ halves: Half[]; ready: number };
/** A plate of `side` places, and from where to where each of its rows has anything. */
type Half = { readonly side: number; readonly data: Float32Array; readonly lo: Int16Array; readonly hi: Int16Array };
let SUMS = new Map<number, Sum>();
/** What is kept made is each sky's own (`sky`: whose shells are drawn from now on): a new sky begins with none, or its first pictures were other ones when another sky had been there before it. */
type Mine = { readonly kept: Map<number, Kept>; readonly sums: Map<number, Sum> };
const SKIES = new WeakMap<object, Mine>();
export function shellsOf(sky: object): Mine {
  let mine = SKIES.get(sky);
  if (mine === undefined) SKIES.set(sky, (mine = { kept: new Map(), sums: new Map() }));
  KEPT = mine.kept;
  SUMS = mine.sums;
  return mine;
}
/** Notes from where to where row `j` of a plate has anything at all (`side` to -1: nothing). */
function endsIn(data: Float32Array, ends: Int16Array, j: number): void {
  const { side } = PLATE;
  const row = j * side * 4 + 3;
  let first: number = 0;
  while (first < side && data[row + first * 4] === 0) first += 1;
  let last = side - 1;
  while (last > first && data[row + last * 4] === 0) last -= 1;
  ends[j * 2] = first;
  ends[j * 2 + 1] = first === side ? -1 : last;
}
function sumOf(id: number): Sum {
  let sum = SUMS.get(id);
  if (sum === undefined) {
    const { side } = PLATE;
    const empty = (): Float32Array => new Float32Array(side * side * 4);
    const bare = (): Int16Array => Int16Array.from({ length: side * 2 }, (_, n) => (n % 2 === 0 ? side : -1));
    sum = { seen: null, was: empty(), is: empty(), next: empty(), now: empty(), ends: { was: bare(), is: bare(), next: bare(), now: bare() }, of: null, to: null, row: -1, base: 1, glow0: 0, glow1: 0, shown: -1, last: 0, live: true, coarse: false, lo: new Int16Array(side), hi: new Int16Array(side), halves: [], ready: 0 };
  }
  SUMS.delete(id);
  if (SUMS.size >= KEEP) SUMS.delete(SUMS.keys().next().value as number);
  SUMS.set(id, sum);
  return sum;
}
/**
 * What is shown, `times` halved: each place the middle of the four it stands for. FROM AFAR a cell of the picture is many places of the plate wide: taken from between them one shell was met by a cell and missed by
 * the next. So neighbouring shells run together, the thin outer ones first, till there is a small disc left, blue by the ember and warm at its rim; and it gives as much light as all of them did.
 */
function smaller(sum: Sum, times: number): Half {
  let from: Half = { side: PLATE.side, data: sum.now, lo: sum.lo, hi: sum.hi };
  for (let n = 0; n < times; n += 1) {
    const side = from.side >> 1;
    const to = (sum.halves[n] ??= { side, data: new Float32Array(side * side * 4), lo: new Int16Array(side), hi: new Int16Array(side) });
    if (sum.ready <= n) {
      const wide = from.side * 4;
      for (let j = 0; j < side; j += 1) {
        const first = Math.min(from.lo[2 * j], from.lo[2 * j + 1]) >> 1;
        const last = Math.max(from.hi[2 * j], from.hi[2 * j + 1]) >> 1;
        to.data.fill(0, j * side * 4, (j + 1) * side * 4);
        to.lo[j] = last < 0 ? side : first;
        to.hi[j] = last < 0 ? -1 : last;
        for (let i = first; i <= last; i += 1) for (let c = 0, a = 2 * j * wide + 8 * i, o = (j * side + i) * 4; c < 4; c += 1) to.data[o + c] = (from.data[a + c] + from.data[a + 4 + c] + from.data[a + wide + c] + from.data[a + wide + 4 + c]) / 4;
      }
      sum.ready = n + 1;
    }
    from = to;
  }
  return from;
}
/** What each skin gives in this light, for one of the shells: its red, green and blue. */
const inks = new Float32Array(8 * 3);
const acc = new Float32Array(PLATE.side * 4);
/** A row of the sum, of `side` places, each shell laid over the wider ones as light is: the brighter, the more it hides. */
function sumRow(body: Body, form: ShellForm, laid: Laid, side: number, row: number, into: Float32Array, at0: number): void {
  const { out: wide } = PLATE;
  const { view, hot, ref } = laid;
  const { leaves, fill } = body;
  const [ring, blast] = [form.kind === 'ring', form.kind === 'torn' || form.kind === 'late'];
  const n = leaves.length;
  const { side: vs, data } = view;
  const v = ((row + 0.5) / side) * 2 * wide - wide;
  acc.fill(0);
  for (let i = 0; i < side; i += 1) acc[i * 4 + 3] = 1;
  for (const p of laid.outs) {
    const gain = (1 - 0.65 * p.age) * p.much;
    if (gain <= 0 || p.wide <= 0) continue;
    const more = ref / p.wide;
    const pv = v * more;
    const fy = ((pv + wide) * vs) / (2 * wide) - 0.5;
    if (fy < 0 || fy >= vs - 1) continue;
    const j = fy | 0;
    const q = fy - j;
    for (let k = 0; k < n; k += 1) {
      const l = leaves[k];
      // Its light has come this far or not: before that it is only dust in the red of the old sun.
      const on = ring ? smooth(l.at - 0.14, l.at + 0.1, p.lit) : 1 - hot;
      const by = l.much * (ring ? 0.3 + 0.7 * on : blast ? (k < 2 ? 1 - 0.86 * hot : 1 + 0.9 * hot) : 1 + 0.7 * hot); // (A blast's clean front is only there once it has swept something up: at first there is only what was thrown.)
      for (let c = 0; c < 3; c += 1) inks[k * 3 + c] = (l.cold[c] + (l.hot[c] - l.cold[c]) * on) * by;
    }
    // (The hot thin gas inside: it is lit first, from the middle out.)
    const come = fill === null ? 0 : ring ? smooth(0, 0.42, p.lit) : 1;
    const full = fill === null ? 0 : fill.much * come;
    const reach = fill === null ? 0 : fill.out * (0.3 + 0.7 * come);
    const { uneven, wide: us } = view.skins;
    const uj = Math.max(0, Math.min(us - 1.001, ((pv + wide) * us) / (2 * wide) - 0.5));
    const from = (j * vs) * n;
    for (let i = 0; i < side; i += 1) {
      const pu = (((i + 0.5) / side) * 2 * wide - wide) * more;
      const fx = ((pu + wide) * vs) / (2 * wide) - 0.5;
      if (fx < 0 || fx >= vs - 1) continue;
      const i1 = fx | 0;
      const x1 = fx - i1;
      const a = from + i1 * n;
      const c = a + vs * n;
      const wa = (1 - x1) * (1 - q);
      const wb = x1 * (1 - q);
      const wc = (1 - x1) * q;
      const wd = x1 * q;
      let red = 0;
      let green = 0;
      let blue = 0;
      for (let k = 0; k < n; k += 1) {
        const light = data[a + k] * wa + data[a + n + k] * wb + data[c + k] * wc + data[c + n + k] * wd;
        if (light === 0) continue;
        red += inks[k * 3] * light;
        green += inks[k * 3 + 1] * light;
        blue += inks[k * 3 + 2] * light;
      }
      if (full > 0 && fill !== null && uneven !== null) {
        const d = (pu * pu + pv * pv) / (reach * reach);
        if (d < 1) {
          const ui = Math.max(0, Math.min(us - 1.001, ((pu + wide) * us) / (2 * wide) - 0.5));
          const [u0, v0] = [ui | 0, uj | 0];
          const [pu1, pv1] = [ui - u0, uj - v0];
          const lumpy = (uneven[v0 * us + u0] * (1 - pu1) + uneven[v0 * us + u0 + 1] * pu1) * (1 - pv1) + (uneven[(v0 + 1) * us + u0] * (1 - pu1) + uneven[(v0 + 1) * us + u0 + 1] * pu1) * pv1;
          const l = full * (1 - d) ** (1.4 - 0.9 * come) * lumpy;
          // (Deepest by the ember, where the light is hardest; paler outward, to meet the green.)
          const pale = smooth(0.12, 0.95, d);
          red += (fill.ink[0] + (fill.pale[0] - fill.ink[0]) * pale) * l;
          green += (fill.ink[1] + (fill.pale[1] - fill.ink[1]) * pale) * l;
          blue += (fill.ink[2] + (fill.pale[2] - fill.ink[2]) * pale) * l;
        }
      }
      const top = (gain * (red > green ? (red > blue ? red : blue) : green > blue ? green : blue)) / 255;
      if (top < 0.02) continue;
      const shown = 1 - Math.exp(-1.5 * top);
      const under = 1 - 0.75 * shown;
      const by = (gain * shown) / top;
      const o = i * 4;
      acc[o] = acc[o] * under + red * by;
      acc[o + 1] = acc[o + 1] * under + green * by;
      acc[o + 2] = acc[o + 2] * under + blue * by;
      acc[o + 3] *= under;
    }
  }
  for (let i = 0; i < side; i += 1) {
    into[at0 + i * 4] = acc[i * 4];
    into[at0 + i * 4 + 1] = acc[i * 4 + 1];
    into[at0 + i * 4 + 2] = acc[i * 4 + 2];
    into[at0 + i * 4 + 3] = (1 - acc[i * 4 + 3]) / 0.75;
  }
}
const COARSE_SUM = new Float32Array(4 * COARSE_PLATE * COARSE_PLATE * 4);
/** The whole sum at once, from every other place, or every fourth where what it is made from is no finer. */
function sumCoarse(kept: Kept, laid: Laid, into: Float32Array): void {
  const { side } = PLATE;
  const few = laid.view.side === side ? 2 * COARSE_PLATE : COARSE_PLATE;
  for (let row = 0; row < few; row += 1) sumRow(kept.body, kept.form, laid, few, row, COARSE_SUM, row * few * 4);
  for (let y = 0; y < side; y += 1) {
    const fy = Math.max(0, Math.min(few - 1.001, ((y + 0.5) * few) / side - 0.5));
    const j = fy | 0;
    const q = fy - j;
    for (let x = 0; x < side; x += 1) {
      const fx = Math.max(0, Math.min(few - 1.001, ((x + 0.5) * few) / side - 0.5));
      const i = fx | 0;
      const p = fx - i;
      const a = (j * few + i) * 4;
      const c = a + few * 4;
      for (let k = 0; k < 4; k += 1) into[(y * side + x) * 4 + k] = (COARSE_SUM[a + k] * (1 - p) + COARSE_SUM[a + 4 + k] * p) * (1 - q) + (COARSE_SUM[c + k] * (1 - p) + COARSE_SUM[c + 4 + k] * p) * q;
    }
  }
}
/** How far what is to be shown has gone from what a sum was made of: 0 the same, 1 enough to make it again, 2 another thing altogether (a jump in time, or another kind of gas). */
function changed(of: Laid, outs: readonly Out[], ref: number, hot: number, kept: Kept, view: View): 0 | 1 | 2 {
  if (of.kept !== kept || Math.abs(of.hot - hot) > 0.4) return 2;
  let is: 0 | 1 = of.view !== view || of.made !== view.made || of.outs.length !== outs.length || Math.abs(of.hot - hot) > 0.006 ? 1 : 0;
  const bright = (o: Out): number => o.much * (1 - 0.65 * o.age);
  // (Each against the one most like it in width: one may have gone and another come since.)
  const against = (one: Out, by: number, list: readonly Out[], other: number): 0 | 1 | 2 => {
    let best: Out | null = null;
    let near = 9;
    for (const o of list) {
      const d = Math.abs(o.wide / other - one.wide / by);
      if (d < near) {
        best = o;
        near = d;
      }
    }
    const lit = best === null ? 0 : Math.abs(best.lit - one.lit);
    const much = best === null || near > 0.12 ? bright(one) : Math.abs(bright(best) - bright(one));
    if (much > 0.6 || (lit > 0.35 && bright(one) > 0.1)) return 2;
    return lit > 0.004 || much > 0.008 || near > 0.002 ? 1 : 0;
  };
  for (const o of outs) { const far = against(o, ref, of.outs, of.ref); if (far === 2) return 2; if (far === 1) is = 1; }
  for (const o of of.outs) if (against(o, of.ref, outs, ref) === 2) return 2;
  return is;
}
/** How bright all of them are together, as it is seen. */
const glowOf = (outs: readonly Out[]): number => {
  let sum = 0;
  for (const o of outs) sum += o.much * (1 - 0.65 * o.age);
  return 1 - Math.exp(-1.5 * sum);
};
/** Where each cell of a row of the picture falls on the plate (worked out once a picture). */
let across = { i: new Int16Array(0), p: new Float32Array(0) };
const line4 = new Float32Array(PLATE.side * 4);
const newest: Out[] = [];

/**
 * Lays all the shells of one sun round (cx, cy) over what is drawn there already, the widest first. `cells`: how many cells one unit of their `wide` is. `id`: this sun's, `which`: its
 * gas's (one sun can throw off two kinds, one after the other). `hot`: how fresh a blast's gas still is (1: as it burst, gold all through; 0: cooled to blue and red).
 * `still`: nothing moves, and this picture is the only one there will be: everything is made whole for it.
 */
export function drawShells(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, cells: number, id: number, which: number, form: ShellForm, outs: readonly Out[], ways: Ways, ground: number, hot: number, still: boolean, from?: From): void {
  newest.length = 0;
  let ref = 0;
  for (const o of outs) if (o.much > 0 && o.wide * cells >= 1.4) {
    newest.push(o);
    ref = Math.max(ref, o.wide);
  }
  const r = ref * cells;
  const inks = from === undefined ? null : from.inks;
  const { side, out: wide } = PLATE;
  if (newest.length === 0) return;
  if (cx + wide * r < 0 || cx - wide * r > w || cy + wide * r < 0 || cy - wide * r > h) return;
  const small = (): void => { for (const o of newest) drawSmall(pixels, w, h, cx, cy, o.wide * cells, form, o, o.much, ground, hot, from); };
  const begun = KEPT.get(which);
  // (Small, or one more than can be begun in this picture: its colours round its middle, and no more.)
  if (r < TINY || (!still && (begun === undefined || begun.name !== nameOf(form) || begun.view === null) && made.left <= 0)) {
    // (Made ahead, once: it is not kept to the way you look while none of it is seen.)
    if (r > 0.6 * TINY) shellSoon(which, form, ways);
    small();
    return;
  }
  const kept = keptOf(which, form);
  if (still) {
    while (!kept.skins.ready) skinRow(kept.body, kept.skins);
    if (kept.view === null || kept.view.skins !== kept.skins || kept.view.side !== side || apart(kept.view.of, ways) > 0) kept.view = viewAtOnce(kept, side, kept.skins, ways);
  } else {
    if (kept.view === null) {
      made.left -= 1;
      if (!kept.skins.ready && kept.coarse === null) {
        kept.coarse = newSkins(kept.body, COARSE_SIDE);
        while (!kept.coarse.ready) skinRow(kept.body, kept.coarse);
      }
      kept.view = viewAtOnce(kept, COARSE_PLATE, kept.coarse ?? kept.skins, ways);
    } else if (made.share > 0) goOn(kept, ways);
  }
  const view = kept.view as View;
  const sum = sumOf(id);
  const laidNow = (): Laid => ({ outs: newest.map((o) => ({ wide: o.wide, lit: o.lit, age: o.age, much: o.much })), hot, kept, view, made: view.made, ref });
  const jumped = sum.seen !== null && changed(sum.seen, newest, ref, hot, kept, view) === 2;
  sum.seen = laidNow();
  // (How bright they are is followed at once: what is kept is lit up or down to it. Too far from it, a new one is made at once, and no eye sees the change.)
  const glow = glowOf(newest);
  const kept0 = sum.glow0 + (sum.glow1 - sum.glow0) * sum.base;
  const far0 = sum.live && (glow > 1.7 * kept0 + 0.004 || glow < 0.5 * kept0);
  // The widest one has gone: what is kept was measured by it, so it stays as wide as that was till the next is whole, which then takes its place at once.
  if (sum.of !== null && !jumped && sum.live && ref < sum.last * 0.97) {
    sum.live = false;
    sum.row = -1;
    sum.to = null;
  }
  const how = sum.of === null || jumped ? 2 : sum.live ? Math.min(1, changed(sum.of, newest, ref, hot, kept, view)) : 1;
  if (still) {
    sum.of = laidNow();
    sum.glow0 = sum.glow1 = glow;
    for (let row = 0; row < side; row += 1) {
      sumRow(kept.body, form, sum.of, side, row, sum.is, row * side * 4);
      endsIn(sum.is, sum.ends.is, row);
    }
    Object.assign(sum, { row: -1, to: null, base: 1, shown: -1, live: true, coarse: false });
  } else if (how === 2 || far0) {
    // (Nothing kept is like it: a coarse one now, and the full one dissolves in.)
    sum.of = laidNow();
    sum.glow0 = sum.glow1 = glow;
    sumCoarse(kept, sum.of, sum.is);
    for (let row = 0; row < side; row += 1) endsIn(sum.is, sum.ends.is, row);
    Object.assign(sum, { row: -1, to: null, base: 1, shown: -1, live: true, coarse: true });
  } else if (made.share > 0) {
    if (sum.row < 0 && (how === 1 || sum.coarse)) {
      sum.row = 0;
      sum.to = laidNow();
    }
    const rows = Math.max(4, Math.round(A_PICTURE.sum * made.share));
    if (sum.row >= 0 && sum.to !== null) {
      for (let k = 0; k < rows && sum.row < side; k += 1, sum.row += 1) {
        sumRow(kept.body, form, sum.to, side, sum.row, sum.next, sum.row * side * 4);
        endsIn(sum.next, sum.ends.next, sum.row);
      }
      if (sum.row >= side) {
        [sum.was, sum.is, sum.next] = [sum.is, sum.next, sum.was];
        [sum.ends.was, sum.ends.is, sum.ends.next] = [sum.ends.is, sum.ends.next, sum.ends.was];
        sum.glow0 = sum.glow1;
        sum.glow1 = glowOf(sum.to.outs);
        Object.assign(sum, { of: sum.to, to: null, row: -1, base: sum.live ? 0 : 1, live: true, coarse: false, shown: -1, last: ref });
      }
    } else sum.base = Math.min(1, sum.base + rows / side);
  }
  const unit = sum.live ? ref : sum.last;
  sum.last = unit;
  // What is shown: the last whole one dissolving into the newest as the one after it is made.
  const part = sum.live && sum.row > 0 ? sum.base + (1 - sum.base) * (sum.row / side) : sum.base;
  const { was, is, now, lo, hi } = sum;
  const known = sum.glow0 + (sum.glow1 - sum.glow0) * part;
  const lift = known > 0.001 ? Math.min(1.9, glow / known) : 1;
  if (part !== sum.shown) {
    sum.shown = part;
    sum.ready = 0;
    for (let j = 0; j < side; j += 1) {
      let first: number = side;
      let last = -1;
      // (Only where either of the two has anything; and what the last picture had beyond that is wiped.)
      const { ends } = sum;
      const from = Math.min(ends.was[j * 2], ends.is[j * 2]);
      const to = Math.max(ends.was[j * 2 + 1], ends.is[j * 2 + 1]);
      const [had, hadTo] = [ends.now[j * 2], ends.now[j * 2 + 1]];
      if (hadTo >= had && (had < from || hadTo > to)) now.fill(0, (j * side + had) * 4, (j * side + hadTo + 1) * 4);
      ends.now[j * 2] = from;
      ends.now[j * 2 + 1] = to;
      for (let i = from, at = (j * side + from) * 4; i <= to; i += 1, at += 4) {
        const cover = was[at + 3] + (is[at + 3] - was[at + 3]) * part;
        now[at + 3] = cover;
        if (cover <= 0.004) {
          now[at] = now[at + 1] = now[at + 2] = 0;
          continue;
        }
        now[at] = was[at] + (is[at] - was[at]) * part;
        now[at + 1] = was[at + 1] + (is[at + 1] - was[at + 1]) * part;
        now[at + 2] = was[at + 2] + (is[at + 2] - was[at + 2]) * part;
        if (i < first) first = i;
        last = i;
      }
      lo[j] = first;
      hi[j] = last;
    }
  }
  const far = unit * cells * wide;
  const x0 = Math.max(0, Math.floor(cx - far));
  const x1 = Math.min(w - 1, Math.ceil(cx + far));
  const y0 = Math.max(0, Math.floor(cy - far));
  const y1 = Math.min(h - 1, Math.ceil(cy + far));
  // (So many places of the plate to a cell of the picture: past one and a quarter, the plate made smaller.)
  const { side: s1, data: plate, lo: from1, hi: to1 } = smaller(sum, Math.max(0, Math.min(4, Math.ceil(Math.log2(side / (2 * far) / 1.25)))));
  const scale = s1 / (2 * far);
  if (across.i.length < w) across = { i: new Int16Array(w), p: new Float32Array(w) };
  const { i: atX, p: partX } = across;
  for (let x = x0; x <= x1; x += 1) {
    const fx = (x + 0.5 - cx + far) * scale - 0.5;
    const i = fx < 0 || fx >= s1 - 1 ? -1 : fx | 0;
    atX[x] = i;
    partX[x] = fx - i;
  }
  for (let y = y0; y <= y1; y += 1) {
    const fy = (y + 0.5 - cy + far) * scale - 0.5;
    if (fy < 0 || fy >= s1 - 1) continue;
    const j = fy | 0;
    const q = fy - j;
    const first = Math.max(0, Math.min(from1[j], from1[j + 1]) - 1);
    const last = Math.min(s1 - 1, Math.max(to1[j], to1[j + 1]) + 1);
    if (last <= first) continue;
    // The plate's own row there, then along it. (Two short steps for each cell, not four.)
    for (let at = first * 4, a = (j * s1 + first) * 4, c = a + s1 * 4, end = last * 4 + 3; at <= end; at += 1, a += 1, c += 1) line4[at] = plate[a] + (plate[c] - plate[a]) * q;
    const line = (y & 3) << 2;
    const from = Math.max(x0, Math.floor((first + 0.5) / scale + cx - far - 0.5));
    const to = Math.min(x1, Math.ceil((last + 0.5) / scale + cx - far - 0.5));
    for (let x = from; x <= to; x += 1) {
      const i = atX[x];
      if (i < first || i >= last) continue;
      const p = partX[x];
      const a = i * 4;
      const cover = line4[a + 3] + (line4[a + 7] - line4[a + 3]) * p;
      if (cover <= 0.003) continue;
      const shown = cover * STEPS * lift;
      const low = shown | 0;
      const lit = (low + (shown - low > BAYER[line + (x & 3)] ? 1 : 0)) / STEPS;
      if (lit <= 0) continue;
      const at = y * w + x;
      const under1 = pixels[at];
      const below = under1 === 0 ? ground : under1;
      // (Bright gas goes toward white, as light does.)
      const by = lit / cover;
      let own0 = line4[a] + (line4[a + 4] - line4[a]) * p;
      let own1 = line4[a + 1] + (line4[a + 5] - line4[a + 1]) * p;
      let own2 = line4[a + 2] + (line4[a + 6] - line4[a + 2]) * p;
      if (inks !== null) {
        // (In another way of seeing: as bright, in that way's inks, its heart's where it is blue and its rim's where it is warm.)
        const top = Math.max(own0, own1, own2) / 255;
        const cool = own2 / (own0 + own2 + 1e-6);
        own0 = (inks[1][0] + (inks[0][0] - inks[1][0]) * cool) * top;
        own1 = (inks[1][1] + (inks[0][1] - inks[1][1]) * cool) * top;
        own2 = (inks[1][2] + (inks[0][2] - inks[1][2]) * cool) * top;
      }
      const pale = inks === null && lit > 0.72 ? ((lit > 1 ? 1 : lit) - 0.72) * 110 : 0;
      const under = 1 - 0.75 * lit;
      const r1 = (below & 255) * under + own0 * by + pale;
      const g1 = ((below >>> 8) & 255) * under + own1 * by + pale;
      const b1 = ((below >>> 16) & 255) * under + own2 * by + pale;
      pixels[at] = (0xff000000 | ((b1 > 255 ? 255 : b1) << 16) | ((g1 > 255 ? 255 : g1) << 8) | (r1 > 255 ? 255 : r1)) >>> 0;
    }
  }
  if (form.kind === 'torn' || form.kind === 'late') for (const o of newest) drawClumps(pixels, w, h, cx, cy, o.wide * cells, form, o, o.much, ways, ground, hot, inks);
}
/** One shell by itself, `r` cells to its rim (the checks and the clocks measure it so). `one`: which of its sun's. */
export function drawShell(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, which: number, one: number, form: ShellForm, moment: ShellMoment, much: number, ways: Ways, ground: number, hot = 0, still = false): void {
  drawShells(pixels, w, h, cx, cy, r, which * 8 + one, which, form, [{ wide: 1, lit: moment.lit, age: moment.age, much }], ways, ground, hot, still);
}
