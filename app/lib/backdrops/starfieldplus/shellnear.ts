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

const SIDE = 88;
type Leaf = { readonly far: Float32Array; readonly gas: Float32Array; readonly out: number; readonly thick: number; readonly hot: readonly [number, number, number]; readonly cold: readonly [number, number, number]; readonly at: number; readonly much: number };
type Shell = { readonly name: string; readonly leaves: readonly Leaf[]; readonly fill: { readonly out: number; readonly ink: readonly [number, number, number]; readonly pale: readonly [number, number, number]; readonly much: number; readonly at: number } | null };
/** So many shells are kept made, the oldest let go of first. */
const KEEP = 10;
const KEPT = new Map<number, Shell>();
const clamp = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const way = new Float32Array(3);

/** A skin: how far out it is and how much gas it has each way. `ridges`: gas in threads (1) or in soft lumps (0). */
function leaf(form: ShellForm, salt: number, out: number, thick: number, much: number, at: number, hot: readonly [number, number, number], cold: readonly [number, number, number], ragged: number, ridges: number, fine: number, gaps: number): Leaf {
  const far = new Float32Array(SIDE * SIDE);
  const gas = new Float32Array(SIDE * SIDE);
  const o = lot(form.seed, salt, 1) * 40;
  const [ax, ay, az] = form.axis;
  const [lx, ly, lz] = [lot(form.seed, 9, 2) - 0.5, lot(form.seed, 9, 3) - 0.5, lot(form.seed, 9, 4) - 0.5];
  const ll = 1 / Math.hypot(lx, ly, lz);
  for (let j = 0; j < SIDE; j += 1) for (let i = 0; i < SIDE; i += 1) {
    wayOf(i, j, SIDE, way);
    const [x, y, z] = way;
    const c = Math.abs(x * ax + y * ay + z * az);
    const lop = (x * lx + y * ly + z * lz) * ll;
    // Pressed in at the waist it runs out along the way it turned.
    const w = form.waist;
    const shape = form.kind === 'lobes' ? 0.1 + 0.9 * smooth(0.03, 0.78, c) ** 0.75 : 1 + w * (0.42 * c * c - 0.34 * (1 - c) ** 2);
    const big = noise(x * 1.7 + o, y * 1.7 + 3, z * 1.7 + 8) - 0.5;
    const rough = many(x * 4 + o, y * 4 + 11, z * 4, 3) - 0.5;
    far[j * SIDE + i] = shape * (1 + ragged * (0.5 * big + 0.55 * rough) + form.uneven * (form.kind === 'torn' ? 0.34 : 0.16) * lop);
    const [bx, by, bz] = [x + 0.24 * big, y + 0.24 * rough, z - 0.24 * big];
    const lumps = many(bx * fine + o, by * fine, bz * fine + 5, 4);
    const r1 = 1 - Math.abs(2 * many(bx * fine * 0.8 + 17 + o, by * fine * 0.8, bz * fine * 0.8, 3) - 1);
    const thread = r1 ** 6;
    const body = ridges * thread * 1.5 + (1 - ridges) * smooth(0.3, 0.75, lumps) * 1.15;
    const holes = gaps <= 0 ? 1 : smooth(gaps - 0.17, gaps + 0.1, many(x * 1.25 + 31 + o, y * 1.25 + o, z * 1.25, 3) + form.uneven * 0.2 * lop);
    // (A ring's gas is thickest round its waist.)
    const belt = form.kind === 'ring' ? 0.55 + 0.75 * (1 - c * c) * (0.4 + w) : 1;
    gas[j * SIDE + i] = (0.12 * (1 - ridges) + body) * holes * belt * (form.kind === 'torn' ? Math.max(0.2, 1 + 1.1 * form.uneven * lop) : 1); // (Thrown harder one way, a blast is brighter that way.)
  }
  return { far, gas, out, thick, hot, cold, at, much };
}

const nameOf = (form: ShellForm): string => `${form.seed}/${form.kind}/${form.waist}/${form.uneven}/${form.axis}`;
function shellOf(which: number, form: ShellForm): Shell {
  const name = nameOf(form);
  let shell = KEPT.get(which);
  if (shell !== undefined && shell.name === name) return shell;
  if (KEPT.size >= KEEP) KEPT.delete(KEPT.keys().next().value as number);
  const ember = [150, 62, 34] as const;
  const u = form.uneven;
  if (form.kind === 'ring') {
    // Hottest and bluest nearest the ember, then green, gold and orange, and dull red where its light runs out. (`at`: how far its light has to have come.)
    shell = {
      name,
      fill: { out: 0.7, ink: [12, 50, 196], pale: [104, 178, 226], much: 0.66, at: 0.1 },
      leaves: [
        leaf(form, 1, 0.66, 0.1, 0.55, 0.25, [96, 214, 216], ember, 0.1, 0.25, 5, 0),
        leaf(form, 2, 0.8, 0.09, 0.62, 0.45, [236, 222, 176], ember, 0.09, 0.35, 7, 0),
        leaf(form, 3, 0.93, 0.06, 0.8, 0.62, [255, 158, 58], ember, 0.09, 0.3, 6, 0),
        leaf(form, 4, 1.02, 0.1, 0.5, 0.8, [214, 70, 30], ember, 0.24, 0.45, 5, 0.42),
        leaf(form, 5, 1.3, 0.2, 0.26, 0.9, [150, 34, 30], [90, 34, 26], 0.4, 0.7, 4, 0.5),
      ],
    };
  } else if (form.kind === 'lobes') {
    shell = {
      name,
      fill: null,
      leaves: [
        leaf(form, 1, 0.92, 0.12, 0.8, 0, [232, 212, 226], ember, 0.24, 0.2, 9, 0),
        leaf(form, 2, 0.98, 0.05, 0.85, 0, [206, 92, 78], ember, 0.26, 0.85, 8, 0),
        leaf({ ...form, kind: 'torn', waist: 0 }, 3, 1.35, 0.16, 0.42, 0, [196, 54, 48], ember, 0.45, 0.6, 5, 0.52),
      ],
    };
  } else if (form.kind === 'late') {
    shell = {
      name,
      fill: { out: 0.5, ink: [120, 200, 170], pale: [170, 214, 190], much: 0.35, at: 0 },
      leaves: [
        leaf(form, 1, 1, 0.04, 1.1, 0, [120, 150, 255], [255, 236, 200], 0.1, 0.9, 5, 0.36),
        leaf(form, 2, 0.9, 0.09, 0.95, 0, [110, 226, 190], [255, 226, 170], 0.16, 0.25, 7, 0.3),
        leaf(form, 3, 0.74, 0.14, 0.7, 0, [250, 206, 116], [255, 206, 130], 0.22, 0.3, 6, 0.4),
      ],
    };
  } else {
    // The gas it ran into: glowing blue-white where the front has just gone through, red where it cools behind that.
    shell = {
      name,
      fill: null,
      leaves: [
        leaf(form, 1, 1, 0.035, 1.25, 0, [150, 226, 255], [255, 214, 160], 0.2 + 0.16 * u, 1, 3.6, 0.46 + 0.08 * u),
        leaf(form, 2, 0.94, 0.05, 1, 0, [84, 150, 235], [255, 190, 120], 0.26 + 0.14 * u, 1, 5.5, 0.44 + 0.08 * u),
        leaf(form, 3, 0.84, 0.12, 0.85, 0, [236, 52, 66], [255, 140, 70], 0.34, 0.8, 4.6, 0.42 + 0.08 * u),
        leaf(form, 4, 0.62, 0.2, 0.42, 0, [150, 26, 58], [255, 110, 60], 0.5, 0.85, 5.5, 0.48),
      ],
    };
  }
  KEPT.set(which, shell);
  return shell;
}

const BAYER = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (n) => (n + 0.5) / 16);
const STEPS = 11;
/** The camera's own ways, as `universe.ts` Camera has them. */
export type Ways = { readonly rx: number; readonly ry: number; readonly rz: number; readonly ux: number; readonly uy: number; readonly uz: number; readonly fx: number; readonly fy: number; readonly fz: number };

/* ------------------------------------------------------------------ its plate */
/**
 * A shell keeps its form as it widens, so what a line of sight goes through is worked out once for the way it is looked at from, on a square plate as wide as the shell
 * (`PLATE.side` places), and only stretched and coloured for each picture. When the camera has gone round it a little the plate is made again, some rows a picture.
 */
export const PLATE = { side: 208, out: 1.75, rows: 9, turned: 0.004 } as const;
type Plate = { is: Float32Array; next: Float32Array; of: Ways; to: Ways; row: number };
const PLATES = new Map<number, { shell: Shell; plate: Plate }>();
const held = (w: Ways): Ways => ({ rx: w.rx, ry: w.ry, rz: w.rz, ux: w.ux, uy: w.uy, uz: w.uz, fx: w.fx, fy: w.fy, fz: w.fz });
const apart = (a: Ways, b: Ways): number => Math.abs(a.fx - b.fx) + Math.abs(a.fy - b.fy) + Math.abs(a.fz - b.fz) + Math.abs(a.rx - b.rx) + Math.abs(a.ry - b.ry) + Math.abs(a.rz - b.rz);
function rowOf(shell: Shell, ring: boolean, lobes: boolean, ways: Ways, row: number, into: Float32Array): void {
  const { side, out: wide } = PLATE;
  const n = shell.leaves.length;
  const v = ((row + 0.5) / side) * 2 * wide - wide;
  for (let i = 0; i < side; i += 1) {
    const u = ((i + 0.5) / side) * 2 * wide - wide;
    const b2 = u * u + v * v;
    const b = Math.sqrt(b2);
    for (let k = 0; k < n; k += 1) {
      const l = shell.leaves[k];
      let sum = 0;
      if (b2 < wide * wide) for (let way1 = -1; way1 <= 1; way1 += 2) {
        // Where the line meets the skin: guessed as a ball, then mended by how far out it is there.
        let deep = Math.sqrt(Math.max(0, l.out * l.out - b2)) * way1;
        let s = 1 / Math.sqrt(b2 + deep * deep + 1e-9);
        const out = l.out * atWay(l.far, SIDE, (u * ways.rx - v * ways.ux + deep * ways.fx) * s, (u * ways.ry - v * ways.uy + deep * ways.fy) * s, (u * ways.rz - v * ways.uz + deep * ways.fz) * s);
        if (b > out + l.thick) continue;
        deep = Math.sqrt(Math.max(0, out * out - b2)) * way1;
        s = 1 / Math.sqrt(b2 + deep * deep + 1e-9);
        const gas = atWay(l.gas, SIDE, (u * ways.rx - v * ways.ux + deep * ways.fx) * s, (u * ways.ry - v * ways.uy + deep * ways.fy) * s, (u * ways.rz - v * ways.uz + deep * ways.fz) * s);
        // How much of the skin the line goes through: most where it runs along it.
        const along = b < out ? l.thick / Math.sqrt(1 - (b / out) ** 2 + l.thick * 0.9) : (l.thick * 1.05 * (1 - (b - out) / l.thick)) / Math.sqrt(l.thick * 0.9);
        // (An outburst's lobes are thick with dust: lit all over, not only along their rims.)
        // (And the nearer lobe hides the farther one behind it.)
        const behind = lobes && k < 2 && way1 > 0 && sum > 0.02 ? 0.12 : 1;
        sum += lobes && k < 2 ? behind * gas * (0.5 + 1.5 * along) : gas * along * (ring ? Math.min(4.6, 1.2 + 4.2 * along) : 3.1);
      }
      into[(row * side + i) * n + k] = sum;
    }
  }
}
function plateOf(which: number, form: ShellForm, ways: Ways): { shell: Shell; plate: Plate } {
  const shell = shellOf(which, form);
  const { side } = PLATE;
  let kept = PLATES.get(which);
  const ring = form.kind === 'ring';
  if (kept === undefined || kept.shell !== shell) {
    made.left -= 1;
    const size = side * side * shell.leaves.length;
    const plate: Plate = { is: new Float32Array(size), next: new Float32Array(size), of: held(ways), to: held(ways), row: -1 };
    for (let row = 0; row < side; row += 1) rowOf(shell, ring, form.kind === 'lobes', plate.of, row, plate.is);
    if (PLATES.size >= KEEP) PLATES.delete(PLATES.keys().next().value as number);
    PLATES.set(which, (kept = { shell, plate }));
    return kept;
  }
  const { plate } = kept;
  if (plate.row < 0 && apart(plate.of, ways) > PLATE.turned) [plate.row, plate.to] = [0, held(ways)];
  if (plate.row >= 0) {
    // (The faster you go round it, the more of it a picture.)
    const most = Math.min(side, Math.round(PLATE.rows * (1 + 40 * apart(plate.of, ways))));
    for (let k = 0; k < most && plate.row < side; k += 1, plate.row += 1) rowOf(shell, ring, form.kind === 'lobes', plate.to, plate.row, plate.next);
    if (plate.row >= side) Object.assign(plate, { is: plate.next, next: plate.is, of: plate.to, row: -1 });
  }
  return kept;
}

/**
 * What a blast throws ahead of itself: clumps of the sun's own metal, the most of them to the side it is lopsided to, faster than the shell, each with the streak it leaves. They fade as they thin.
 * (Real ones: Cassiopeia A's knots and its jet.)
 */
function drawClumps(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, form: ShellForm, moment: ShellMoment, much: number, ways: Ways, ground: number, hot: number): void {
  const fades = much * (1 - smooth(0.25, 0.75, moment.age));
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
    const out = 1.08 + 0.42 * lot(form.seed, 40 + n, 4) ** 2 + (lean > 0 ? 0.1 : 0);
    const from = 0.74 * out;
    const thick = Math.max(0.8, r * (0.012 + 0.026 * lot(form.seed, 40 + n, 5)));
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
        const cold = [226 - 90 * t, 70 + 150 * t, 86 + 168 * t];
        const part = (c: number): number => { const own = cold[c] + ([255, 226, 172][c] - cold[c]) * hot; const b = Math.min(1, by * 1.25); return Math.min(255, ((was >>> (8 * c)) & 255) * (1 - b) + own * b); };
        pixels[y * w + x] = (0xff000000 | (part(2) << 16) | (part(1) << 8) | part(0)) >>> 0;
      }
    }
  }
}
/** How many shells may be made in one picture (each a few thousandths of a second's work, a tenth on a slow machine), and how wide (cells) one must be to be. */
const made = { left: 1 };
export const shellsMayBeMade = (): void => void (made.left = 1);
const SMALL = 9;
/** A small one: what is hot in its middle, what is cooler round that, by the same colours. */
function drawSmall(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, form: ShellForm, moment: ShellMoment, much: number, ground: number, hot: number): void {
  const [core, rim] = form.kind === 'ring' ? [[70, 130, 214], [246, 160, 74]] : form.kind === 'lobes' ? [[226, 200, 220], [190, 80, 70]] : form.kind === 'late' ? [[236, 214, 150], [120, 180, 240]] : [[226, 60, 80], [120, 190, 250]];
  const lit = form.kind === 'ring' ? 0.25 + 0.75 * moment.lit : 1;
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y += 1) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, Math.ceil(cx + r)); x += 1) {
    const q = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
    if (q >= 1) continue;
    const out = smooth(0.45, 0.8, q);
    const light = much * lit * (1 - 0.6 * moment.age) * (0.35 + 0.65 * out) * (1 - smooth(0.82, 1, q));
    const steps = light * 6;
    const by = (Math.floor(steps) + (steps % 1 > BAYER[((y & 3) << 2) + (x & 3)] ? 1 : 0)) / 6;
    if (by <= 0) continue;
    const was = pixels[y * w + x] === 0 ? ground : pixels[y * w + x];
    const part = (n: number): number => { const own = core[n] + (rim[n] - core[n]) * out; const as = own + ([255, 200, 130][n] - own) * hot; return Math.min(255, ((was >>> (8 * n)) & 255) * (1 - 0.6 * by) + as * by); };
    pixels[y * w + x] = (0xff000000 | (part(2) << 16) | (part(1) << 8) | part(0)) >>> 0;
  }
}
/** A shell's colours over its plate, kept till it has changed by enough to see (for each shell drawn: a sun can have several on their way out). */
type Lit = { lights: Float32Array; is: Float32Array | null; name: string };
const LIT = new Map<number, Lit>();
const FILLS = new Map<number, Float32Array>();
/** How uneven the hot thin gas inside is, over the plate. */
function fillOf(seed: number): Float32Array {
  let made = FILLS.get(seed % 17);
  if (made === undefined) {
    const { side, out } = PLATE;
    made = Float32Array.from({ length: side * side }, (_, at) => 0.75 + 0.5 * noise((((at % side) + 0.5) / side) * 6 * out - 3 * out + 5, ((Math.floor(at / side) + 0.5) / side) * 6 * out - 3 * out + 9, seed % 17));
    FILLS.set(seed % 17, made);
  }
  return made;
}
/**
 * Lays a shell round (cx, cy), `r` cells to its rim, over what is drawn there already. `much`: how bright all of it is (0 to 1). `hot`: how fresh a blast's gas still
 * is (1: as it burst, gold all through; 0: cooled to blue and red).
 */
export function drawShell(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, which: number, one: number, form: ShellForm, moment: ShellMoment, much: number, ways: Ways, ground: number, hot = 0): void {
  if (much <= 0 || r < 1.5) return;
  if (cx + 1.75 * r < 0 || cx - 1.75 * r > w || cy + 1.75 * r < 0 || cy - 1.75 * r > h) return;
  // (Small, or one more than can be made for this picture: its colours round its middle, and no more.)
  if (r < SMALL || (PLATES.get(which)?.shell.name !== nameOf(form) && made.left <= 0)) {
    drawSmall(pixels, w, h, cx, cy, r, form, moment, much, ground, hot);
    return;
  }
  const { side, out: wide } = PLATE;
  const { shell, plate } = plateOf(which, form, ways);
  const { leaves, fill } = shell;
  const n = leaves.length;
  const thin = 1 - 0.65 * moment.age;
  const ring = form.kind === 'ring';
  const blast = form.kind === 'torn' || form.kind === 'late';
  // Its colours for this moment, over the whole plate.
  let mine = LIT.get(which * 8 + one);
  if (mine === undefined) {
    if (LIT.size >= 2 * KEEP) LIT.delete(LIT.keys().next().value as number);
    LIT.set(which * 8 + one, (mine = { lights: new Float32Array(side * side * 3), is: null, name: '' }));
  }
  const { lights } = mine;
  // (How bright all of it is, `gain`, is laid on as it is drawn, so it never goes by steps.)
  const name = `${Math.round(moment.lit * 240)}/${Math.round(hot * 160)}`;
  const gain = thin * much;
  const same = mine.is === plate.is && mine.name === name;
  if (!same) [mine.is, mine.name] = [plate.is, name];
  if (!same) lights.fill(0);
  if (!same) for (let k = 0; k < n; k += 1) {
    const l = leaves[k];
    // Its light has come this far or not: before that it is only dust in the red of the old sun.
    const on = ring ? smooth(l.at - 0.14, l.at + 0.1, moment.lit) : 1 - hot;
    const by = l.much * (ring ? 0.3 + 0.7 * on : blast ? (k < 2 ? 1 - 0.86 * hot : 1 + 0.9 * hot) : 1 + 0.7 * hot); // (A blast's clean front is only there once it has swept something up: at first there is only what was thrown.)
    const red = (l.cold[0] + (l.hot[0] - l.cold[0]) * on) * by;
    const green = (l.cold[1] + (l.hot[1] - l.cold[1]) * on) * by;
    const blue = (l.cold[2] + (l.hot[2] - l.cold[2]) * on) * by;
    for (let at = 0, from = k; at < lights.length; at += 3, from += n) {
      const light = plate.is[from];
      if (light === 0) continue;
      lights[at] += red * light;
      lights[at + 1] += green * light;
      lights[at + 2] += blue * light;
    }
  }
  if (fill !== null && !same) {
    // (The hot thin gas inside: it is lit first, from the middle out.)
    const come = ring ? smooth(0, 0.42, moment.lit) : 1;
    const full = fill.much * come;
    const reach = fill.out * (0.3 + 0.7 * come);
    const uneven = fillOf(form.seed);
    if (full > 0) for (let j = 0; j < side; j += 1) for (let i = 0; i < side; i += 1) {
      const u = ((i + 0.5) / side) * 2 * wide - wide;
      const v = ((j + 0.5) / side) * 2 * wide - wide;
      const q = (u * u + v * v) / (reach * reach);
      if (q >= 1) continue;
      const l = full * (1 - q) ** (1.4 - 0.9 * come) * uneven[j * side + i];
      const at = (j * side + i) * 3;
      // (Deepest by the ember, where the light is hardest; paler outward, to meet the green.)
      const p = smooth(0.12, 0.95, q);
      for (let c = 0; c < 3; c += 1) lights[at + c] += (fill.ink[c] + (fill.pale[c] - fill.ink[c]) * p) * l;
    }
  }
  const far = r * wide;
  const x0 = Math.max(0, Math.floor(cx - far));
  const x1 = Math.min(w - 1, Math.ceil(cx + far));
  const y0 = Math.max(0, Math.floor(cy - far));
  const y1 = Math.min(h - 1, Math.ceil(cy + far));
  const scale = side / (2 * far);
  for (let y = y0; y <= y1; y += 1) {
    const fy = (y + 0.5 - cy + far) * scale - 0.5;
    if (fy < 0 || fy >= side - 1) continue;
    const j = fy | 0;
    const q = fy - j;
    const line = (y & 3) << 2;
    for (let x = x0; x <= x1; x += 1) {
      const fx = (x + 0.5 - cx + far) * scale - 0.5;
      if (fx < 0 || fx >= side - 1) continue;
      const i = fx | 0;
      const p1 = fx - i;
      const a = (j * side + i) * 3;
      const c = a + side * 3;
      const [wa, wb, wc, wd] = [(1 - p1) * (1 - q), p1 * (1 - q), (1 - p1) * q, p1 * q];
      const red = gain * (lights[a] * wa + lights[a + 3] * wb + lights[c] * wc + lights[c + 3] * wd);
      const green = gain * (lights[a + 1] * wa + lights[a + 4] * wb + lights[c + 1] * wc + lights[c + 4] * wd);
      const blue = gain * (lights[a + 2] * wa + lights[a + 5] * wb + lights[c + 2] * wc + lights[c + 5] * wd);
      const top = (red > green ? (red > blue ? red : blue) : green > blue ? green : blue) / 255;
      if (top < 0.02) continue;
      const shown = (1 - Math.exp(-1.5 * top)) * STEPS;
      const low = shown | 0;
      const lit = (low + (shown - low > BAYER[line + (x & 3)] ? 1 : 0)) / STEPS;
      if (lit <= 0) continue;
      const at = y * w + x;
      const was = pixels[at] === 0 ? ground : pixels[at];
      // (Bright gas goes toward white, as light does.)
      const by = lit / top;
      const pale = lit > 0.72 ? (lit - 0.72) * 110 : 0;
      const under = 1 - 0.75 * lit;
      const r1 = (was & 255) * under + red * by + pale;
      const g1 = ((was >>> 8) & 255) * under + green * by + pale;
      const b1 = ((was >>> 16) & 255) * under + blue * by + pale;
      pixels[at] = (0xff000000 | ((b1 > 255 ? 255 : b1) << 16) | ((g1 > 255 ? 255 : g1) << 8) | (r1 > 255 ? 255 : r1)) >>> 0;
    }
  }
  if (blast) drawClumps(pixels, w, h, cx, cy, r, form, moment, much, ways, ground, hot);
}
