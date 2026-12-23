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
  /** `ring`: puffs lit by an ember; `lobes`: a great sun's outburst; `torn`: a blast's. */
  readonly kind: 'ring' | 'lobes' | 'torn';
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
type Shell = { readonly name: string; readonly leaves: readonly Leaf[]; readonly fill: { readonly out: number; readonly ink: readonly [number, number, number]; readonly much: number; readonly at: number } | null };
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
    const shape = form.kind === 'lobes' ? 0.1 + 0.9 * smooth(0.02, 0.8, c) ** 0.8 : 1 + w * (0.42 * c * c - 0.34 * (1 - c) ** 2);
    const big = noise(x * 1.7 + o, y * 1.7 + 3, z * 1.7 + 8) - 0.5;
    const rough = many(x * 4 + o, y * 4 + 11, z * 4, 3) - 0.5;
    far[j * SIDE + i] = shape * (1 + ragged * (0.5 * big + 0.55 * rough) + form.uneven * 0.16 * lop);
    const [bx, by, bz] = [x + 0.24 * big, y + 0.24 * rough, z - 0.24 * big];
    const lumps = many(bx * fine + o, by * fine, bz * fine + 5, 4);
    const r1 = 1 - Math.abs(2 * many(bx * fine * 0.8 + 17 + o, by * fine * 0.8, bz * fine * 0.8, 3) - 1);
    const thread = r1 ** 6;
    const body = ridges * thread * 1.5 + (1 - ridges) * smooth(0.3, 0.75, lumps) * 1.15;
    const holes = gaps <= 0 ? 1 : smooth(gaps - 0.17, gaps + 0.1, many(x * 1.25 + 31 + o, y * 1.25 + o, z * 1.25, 3) + form.uneven * 0.2 * lop);
    // (A ring's gas is thickest round its waist.)
    const belt = form.kind === 'ring' ? 0.55 + 0.75 * (1 - c * c) * (0.4 + w) : 1;
    gas[j * SIDE + i] = (0.12 * (1 - ridges) + body) * holes * belt;
  }
  return { far, gas, out, thick, hot, cold, at, much };
}

function shellOf(which: number, form: ShellForm): Shell {
  const name = `${form.seed}/${form.kind}/${form.waist}/${form.uneven}/${form.axis}`;
  let shell = KEPT.get(which);
  if (shell !== undefined && shell.name === name) return shell;
  if (KEPT.size > 5) KEPT.clear();
  const ember = [150, 62, 34] as const;
  const u = form.uneven;
  if (form.kind === 'ring') {
    // Hottest and bluest nearest the ember, then green, gold and orange, and dull red where its light runs out. (`at`: how far its light has to have come.)
    shell = {
      name,
      fill: { out: 0.66, ink: [22, 74, 190], much: 0.62, at: 0.1 },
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
        leaf(form, 1, 0.92, 0.12, 0.95, 0, [226, 206, 226], ember, 0.2, 0.1, 6.5, 0),
        leaf(form, 2, 0.98, 0.05, 0.6, 0, [198, 96, 84], ember, 0.2, 0.8, 7, 0),
        leaf({ ...form, kind: 'torn', waist: 0 }, 3, 1.35, 0.16, 0.42, 0, [196, 54, 48], ember, 0.45, 0.6, 5, 0.52),
      ],
    };
  } else {
    // The gas it ran into: glowing blue-white where the front has just gone through, red where it cools behind that.
    shell = {
      name,
      fill: null,
      leaves: [
        leaf(form, 1, 1, 0.035, 1.25, 0, [150, 226, 255], [255, 214, 160], 0.2, 1, 3.6, 0.46 + 0.08 * u),
        leaf(form, 2, 0.94, 0.05, 1, 0, [84, 150, 235], [255, 190, 120], 0.26, 1, 5.5, 0.44 + 0.08 * u),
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

/**
 * Lays a shell round (cx, cy), `r` cells to its rim, over what is drawn there already. `much`: how bright all of it is (0 to 1). `hot`: how fresh a blast's gas still
 * is (1: as it burst, gold all through; 0: cooled to blue and red).
 */
export function drawShell(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, which: number, form: ShellForm, moment: ShellMoment, much: number, ways: Ways, ground: number, hot = 0): void {
  if (much <= 0 || r < 1.5) return;
  const shell = shellOf(which, form);
  const far = r * 1.75;
  const x0 = Math.max(0, Math.floor(cx - far));
  const x1 = Math.min(w - 1, Math.ceil(cx + far));
  const y0 = Math.max(0, Math.floor(cy - far));
  const y1 = Math.min(h - 1, Math.ceil(cy + far));
  const thin = 1 - 0.65 * moment.age;
  const { leaves, fill } = shell;
  const n = leaves.length;
  const reds = new Float32Array(n);
  const greens = new Float32Array(n);
  const blues = new Float32Array(n);
  for (let k = 0; k < n; k += 1) {
    const l = leaves[k];
    // Its light has come this far or not: before that it is only dust in the red of the old sun.
    const on = form.kind === 'ring' ? smooth(l.at - 0.14, l.at + 0.1, moment.lit) : 1 - hot;
    const by = l.much * (form.kind === 'ring' ? 0.3 + 0.7 * on : 1 + 0.7 * hot) * thin * much;
    reds[k] = (l.cold[0] + (l.hot[0] - l.cold[0]) * on) * by;
    greens[k] = (l.cold[1] + (l.hot[1] - l.cold[1]) * on) * by;
    blues[k] = (l.cold[2] + (l.hot[2] - l.cold[2]) * on) * by;
  }
  const full = fill === null ? 0 : fill.much * much * thin * (form.kind === 'ring' ? smooth(0, fill.at + 0.12, moment.lit) : 1);
  for (let y = y0; y <= y1; y += 1) {
    const v = (y + 0.5 - cy) / r;
    const line = (y & 3) << 2;
    for (let x = x0; x <= x1; x += 1) {
      const u = (x + 0.5 - cx) / r;
      const b2 = u * u + v * v;
      if (b2 > 3.06) continue;
      let red = 0;
      let green = 0;
      let blue = 0;
      for (let k = 0; k < n; k += 1) {
        const l = leaves[k];
        for (let side = -1; side <= 1; side += 2) {
          // Where the line meets the skin: guessed as a ball, then mended twice by how far out it is there.
          let out = l.out;
          let gas = 0;
          let deep = 0;
          for (let turn = 0; turn < 3; turn += 1) {
            deep = Math.sqrt(Math.max(0, out * out - b2)) * side;
            const s = 1 / Math.sqrt(b2 + deep * deep || 1e-6);
            const [px, py, pz] = [(u * ways.rx - v * ways.ux + deep * ways.fx) * s, (u * ways.ry - v * ways.uy + deep * ways.fy) * s, (u * ways.rz - v * ways.uz + deep * ways.fz) * s];
            out = l.out * atWay(l.far, SIDE, px, py, pz);
            if (turn === 2) gas = atWay(l.gas, SIDE, px, py, pz);
          }
          const b = Math.sqrt(b2);
          if (b > out + l.thick) continue;
          // How much of the skin the line goes through: most where it runs along it.
          const along = b < out ? l.thick / Math.sqrt(1 - (b / out) ** 2 + l.thick * 0.9) : l.thick * 1.05 * (1 - (b - out) / l.thick) / Math.sqrt(l.thick * 0.9);
          const light = gas * along * (form.kind === 'ring' ? Math.min(4.6, 1.2 + 4.2 * along) : 3.1);
          red += reds[k] * light;
          green += greens[k] * light;
          blue += blues[k] * light;
        }
      }
      if (fill !== null && full > 0 && b2 < fill.out * fill.out) {
        const l = full * Math.sqrt(1 - b2 / (fill.out * fill.out)) * (0.75 + 0.5 * noise(u * 3 + 5, v * 3 + 9, form.seed % 17));
        red += fill.ink[0] * l;
        green += fill.ink[1] * l;
        blue += fill.ink[2] * l;
      }
      const top = Math.max(red, green, blue) / 255;
      if (top < 0.02) continue;
      const shown = (1 - Math.exp(-1.5 * top)) * STEPS;
      const low = shown | 0;
      const lit = (low + (shown - low > BAYER[line + (x & 3)] ? 1 : 0)) / STEPS;
      if (lit <= 0) continue;
      const at = y * w + x;
      const was = pixels[at] === 0 ? ground : pixels[at];
      // (Bright gas goes toward white, as light does.)
      const by = (lit * 255) / (top * 255);
      const pale = Math.max(0, lit - 0.72) * 110;
      const put = (add: number, under: number): number => Math.min(255, Math.round(under * (1 - 0.75 * lit) + add * by + pale));
      pixels[at] = (0xff000000 | (put(blue, (was >>> 16) & 255) << 16) | (put(green, (was >>> 8) & 255) << 8) | put(red, was & 255)) >>> 0;
    }
  }
}
