import { CODE_WHOLE, lumpsOf, stepOf } from './form-look';
import { thickAt, thickOf } from './one-light';
import { armAngle, armsOf, BAR, RADIUS, type Kind } from './layout';

/**
 * UV1a GALAXIES IN THEIR OWN GRAINS (GALAXY-LIFE 15.2, 16.5): a galaxy's shape at one size worked out once into a small tone map, the
 * STAMP, and put down each frame through the live ink, so colour and brightness still change every frame and the stamp holds none.
 * Pure: nothing here reads the screen, the palette or the clock. `sim.ts` puts it down for
 * every galaxy `stampable` says yes to: all but the edge-on and the too small to read.
 *
 * The one rule: the picture on the web is the galaxy you would enter. A spiral's stamp is read from the same dealt arms the inside is
 * made from (`armsOf`, `armAngle`), so the count, the turn, the bar and the line of each arm are the dealt ones. The oval's own size,
 * flatness and tilt are the caller's (`shapeAt`'s): the stamp is made in that oval and lies inside it.
 */
export const STAMPS = {
  on: true,
  /** The least long half (cells) a galaxy is stamped at: smaller, arms cannot be told apart and the plain oval stays. */
  least: 4,
  /** The most a stamp is made at (a 41 by 41 map); a larger galaxy is stamped scaled up from it. */
  half: 20,
  /** A disc flatter than this (short over long) is seen nearly edge-on: it stays a plain oval. */
  edgeOn: 0.3,
  /** How many stamps the cache keeps: more than ever stand in one view, at two sizes each. */
  cache: 1500,
  /** Cells of stamps made in one picture (a galaxy of 10 cells has about 140), and how many more for those far from their size. */
  made: 2500,
  more: 4000,
};

export type Look = 'spiral' | 'elliptical' | 'dwarf';
const LOOKS: readonly Look[] = ['spiral', 'elliptical', 'dwarf'];
const KINDS: readonly Kind[] = ['spiral', 'giant', 'dwarf'];

/** What a galaxy of this kind looks like from middle distance. (A galaxy in a collision, a ragged dwarf: UV1d.) */
export const lookOf = (kind: Kind): Look => (kind === 'spiral' ? 'spiral' : kind === 'giant' ? 'elliptical' : 'dwarf');

/**
 * A stamp: `n` by `n` cells (`n` = 2 `half` + 1) in the oval's own frame, already tilted (`tilt`, as `shapeAt` turns it) and flat
 * (`flat`: short over long). `dens` is how thick the grains lie (0 none, 255 solid); `shift` how many steps older (+) or younger (-)
 * than the galaxy's own ink the cell is read: a spiral's core +2, its rim 0, young arm grains -1; an elliptical +1 all through. No colour.
 */
export type Stamp = { look: Look; seed: number; n: number; half: number; flat: number; tilt: number; arms: number; bar: boolean; sense: number; dens: Uint8Array; shift: Int8Array; /** How many of its cells lie how thick, by their age (`one-light.ts`). */ thick?: Uint16Array; /** its cells are lit by a luck of their own, not the even dither: its edge thins out as grains do, not as a lattice (what a meeting leaves, `pair-make.ts`) */ loose?: boolean };

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const smoothstep = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const ANGLE_SIGMA = 0.28;

/**
 * Galaxy `seed`'s stamp of look `look` (kind `kind` deals its arms) for an oval of long half `cells` cells (made at that, at most
 * `STAMPS.half`), short over long `flat`, turned `tilt` radians. `code` (GALAXIES THAT LIVE, `form.ts`): the step of its life it is made at; its whole self when none is said.
 */
export function makeStamp(look: Look, kind: Kind, seed: number, cells: number, flat: number, tilt: number, code = CODE_WHOLE): Stamp {
  const half = Math.max(STAMPS.least, Math.min(STAMPS.half, Math.round(cells)));
  const n = half * 2 + 1;
  const dens = new Uint8Array(n * n);
  const shift = new Int8Array(n * n);
  const arms = armsOf(kind, seed);
  const a = half;
  const b = half * flat;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const spiral = look === 'spiral';
  const from = (arms.bar > 0 ? arms.bar * RADIUS.spiral : 400) / RADIUS.spiral;
  const turnCos = Math.cos(arms.turn);
  const turnSin = Math.sin(arms.turn);
  const barLong = BAR.length;
  const barShort = BAR.length / BAR.stretch;
  const form = spiral && code !== CODE_WHOLE ? stepOf(code) : null;
  const lumps = form !== null && form.rag > 0 ? lumpsOf(seed, form.rag) : [];
  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      const dx = i - half;
      const dy = j - half;
      const u = (dx * cos + dy * sin) / a;
      const v = (dy * cos - dx * sin) / b;
      const rho = Math.sqrt(u * u + v * v);
      if (rho >= 1) continue;
      let d = 0;
      let s = 0;
      if (spiral) {
        const rr = rho * RADIUS.spiral;
        const into = smoothstep(from * 0.9, from, rho);
        let arm = 0;
        if (into > 0) {
          const phi = Math.atan2(v, u);
          for (let k = 0; k < arms.arms; k += 1) {
            const look = arms.each[k];
            let off = phi - armAngle(arms, k, rr, 1);
            off -= Math.PI * 2 * Math.round(off / (Math.PI * 2));
            arm += look.bright * Math.exp(-(off * off) / (2 * ANGLE_SIGMA * ANGLE_SIGMA)) * (1 - smoothstep(look.reach * 0.85, look.reach, rho));
          }
          arm *= into;
        }
        const bulge = rho < 0.5 ? Math.exp(-rho / 0.07) : 0;
        let bar = 0;
        if (arms.bar > 0) {
          const along = u * turnCos + v * turnSin;
          const across = -u * turnSin + v * turnCos;
          bar = Math.exp(-((along * along) / (barLong * barLong) + (across * across) / (barShort * barShort)));
        }
        const disc = Math.pow(1 - rho, 0.8);
        d = clamp01(1.5 * (disc * (0.28 + 0.9 * arm) + 0.75 * bulge + 1.2 * bar) * Math.sqrt(1 - rho));
        // Older toward the middle: the core two steps, the swell and the bar's middle one; young grains on the arms out in the disc.
        s = rho < 0.14 ? 2 : rho < 0.28 || bar > 0.5 ? 1 : arm > 0.5 ? -1 : 0;
        if (form !== null) {
          // (As its arms go their light lies evenly over the disc: a plain oval with a heart.)
          const even = disc * (0.28 + 0.9 * arm * form.arms + 0.34 * (1 - form.arms));
          d = clamp01(1.5 * (even + 0.75 * bulge + 1.2 * bar) * Math.sqrt(1 - rho));
          if (form.arms < 0.5 && s < 0) s = 0;
          // What its meetings took of the disc goes round as a swarm, thick in the middle and old.
          if (form.round > 0) {
            d += (Math.pow(1 - rho, 2.2) * (0.15 + 0.85 * Math.exp(-rho / 0.14)) * 1.6 - d) * form.round;
            if (form.round > 0.5) s = Math.max(s, 1);
          }
          if (form.rag > 0) {
            let thick = 0;
            for (const lump of lumps) thick += lump.much * Math.exp(-((u - lump.x) ** 2 + (v - lump.y) ** 2) / (lump.wide * lump.wide));
            d += (clamp01(0.1 * disc + 0.95 * thick) * Math.min(1, 3 * (1 - rho)) - d) * form.rag;
            if (form.rag > 0.5) s = thick > 0.3 ? -1 : 0;
          }
          d = clamp01(d);
        }
      } else if (look === 'elliptical') {
        d = Math.pow(1 - rho, 2.2) * (0.15 + 0.85 * Math.exp(-rho / 0.14));
        s = 1;
      } else {
        d = 0.45 * (1 - rho) * (1 - rho);
        s = 0;
      }
      const at = j * n + i;
      dens[at] = Math.round(d * 255);
      shift[at] = dens[at] === 0 ? 0 : s;
    }
  }
  const sense = armAngle(arms, 0, 0.8 * RADIUS.spiral, 1) - armAngle(arms, 0, 0.4 * RADIUS.spiral, 1) >= 0 ? 1 : -1;
  return { look, seed, n, half, flat, tilt, arms: spiral ? arms.arms : 0, bar: spiral && arms.bar > 0, sense: spiral ? sense : 0, dens, shift, thick: thickOf(dens, shift) };
}

/** The cells of an oval, `cells` long in its long half: what a stamp of it takes to make. */
const costOf = (cells: number, flat: number): number => Math.PI * cells * cells * flat;
/**
 * Whether a galaxy of look `look`, `cells` long in its long half and `flat` short over long, is stamped or stays a plain oval: not
 * when stamps are off, not edge-on, not too small to read. (By the galaxy alone: not by how many others there are, nor how fast the view goes.)
 */
export function stampable(look: Look, cells: number, flat: number): boolean {
  return STAMPS.on && cells >= STAMPS.least && !(look === 'spiral' && flat < STAMPS.edgeOn);
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((q) => (q + 0.5) / 16);
function grainOf(i: number, j: number, seed: number): number {
  let n = Math.imul(i + 91, 374761393) + Math.imul(j + 91, 668265263) + Math.imul(seed + 1, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/**
 * Put `stamp` down on `pixels` (`w` by `h`) round (`cx`, `cy`), the oval `cells` long in its long half (the stamp is read scaled to that),
 * each lit cell coloured by `ink(tone, shift)` (tone 1 an edge, 2 a middle, 3 a bright cell; shift as the stamp holds it). Dithered
 * as the oval is: a cell is lit where its thickness beats the Bayer tone of its place. Young arm grains (shift -1) show only where the
 * galaxy's own chance of one is under `young` (0 to 1), else the cell is read at shift 0. `part` (0 to 1, CYCLICAL's hook): only that
 * share of its cells, by a grain's luck that stays put, so a galaxy coming near turns into its stamp grain by grain. `gain`: so much thicker than it was made. Returns the cells it lit.
 */
export function stampAt(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, stamp: Stamp, cells: number, ink: (tone: number, shift: number) => number, young: number, part = 1, gain = 1): number {
  const scale = stamp.half / cells;
  const cos = Math.cos(stamp.tilt);
  const sin = Math.sin(stamp.tilt);
  const a = cells;
  const b = cells * stamp.flat;
  const ex = Math.sqrt(a * a * cos * cos + b * b * sin * sin) + 1;
  const ey = Math.sqrt(a * a * sin * sin + b * b * cos * cos) + 1;
  const x0 = Math.max(0, Math.floor(cx - ex));
  const x1 = Math.min(w - 1, Math.ceil(cx + ex));
  const y0 = Math.max(0, Math.floor(cy - ey));
  const y1 = Math.min(h - 1, Math.ceil(cy + ey));
  const { n, half, dens, shift, seed } = stamp;
  const loose = stamp.loose === true;
  const [gx, gy] = [Math.floor(cx), Math.floor(cy)];
  let lit = 0;
  for (let y = y0; y <= y1; y += 1) {
    const dy = (y + 0.5 - cy) * scale;
    const row = (y & 3) << 2;
    const j = Math.round(half + dy);
    if (j < 0 || j >= n) continue;
    for (let x = x0; x <= x1; x += 1) {
      // (`loose`, drawn larger than its map: each cell reads the map up to half a step aside, so that no step of it shows as a square.)
      const i = Math.round(half + (x + 0.5 - cx) * scale + (loose ? grainOf(x - gx, y - gy, seed + 21) - 0.5 : 0));
      const row2 = loose ? Math.round(half + dy + grainOf(x - gx, y - gy, seed + 22) - 0.5) : j;
      if (i < 0 || i >= n || row2 < 0 || row2 >= n) continue;
      const at = row2 * n + i;
      const d = dens[at];
      if (d === 0 || (gain === 1 ? d / 255 : thickAt(d, gain)) <= (loose ? grainOf(x - gx, y - gy, seed + 11) : BAYER[row + (x & 3)])) continue;
      if (part < 1 && (loose ? grainOf(x - gx, y - gy, seed + 3) : grainOf(i, j, seed + 3)) >= part) continue;
      let s = shift[at];
      if (s < 0 && grainOf(i, j, seed) >= young) s = 0;
      pixels[y * w + x] = ink(d >= 180 ? 3 : d >= 90 ? 2 : 1, s);
      lit += 1;
    }
  }
  return lit;
}

/**
 * A cache of stamps by what makes one (look, seed, size, tilt step, flatness step): at most `STAMPS.cache`, the oldest used let go first.
 * SPREAD OVER THE PICTURES (2026-12-25): a galaxy rolled in on wants its stamp anew at every cell it grows, and in a thick knot hundreds do at once
 * (41 ms in one picture). After `begin` so many cells are made and no more: whoever is left keeps the stamp it has, read to its size by `stampAt`,
 * and has its own a picture or two later; one that has none yet gets its smallest. A size far off goes before. `whole`: made now, whatever it takes.
 */
export function makeCache(): { begin(cells: number): void; get(look: Look, kind: Kind, seed: number, cells: number, flat: number, tilt: number, whole?: boolean, code?: number): Stamp; size(): number } {
  // (By number, and a galaxy that wants what it had last is answered at once: hundreds ask in every picture, and nothing is to be left over for the computer to clear away.)
  const kept = new Map<number, Stamp>();
  /** (GALAXIES THAT LIVE: those made at another step of their life than their whole self, by that step.) */
  const lived = new Map<number, Map<number, Stamp>>();
  const keptAt = (code: number): Map<number, Stamp> => {
    if (code === CODE_WHOLE) return kept;
    let own = lived.get(code);
    if (own === undefined) lived.set(code, (own = new Map()));
    return own;
  };
  /** Each galaxy's last one, of whatever size, and what it is kept by. */
  const last = new Map<number, { key: number; code: number; stamp: Stamp }>();
  let spare = Infinity;
  const letGo = (map: Map<number, unknown>): void => {
    if (map.size > STAMPS.cache) map.delete(map.keys().next().value as number);
  };
  /** Size, tilt, flatness, look and kind in nineteen bits, under the galaxy's thirty-two. */
  const keyOf = (look: Look, kind: Kind, seed: number, half: number, tiltStep: number, flatStep: number): number => (seed >>> 0) * 524288 + ((((half << 5) | tiltStep) << 5) | flatStep) * 16 + LOOKS.indexOf(look) * 4 + KINDS.indexOf(kind);
  const find = (look: Look, kind: Kind, seed: number, half: number, tiltStep: number, flatStep: number, code: number): Stamp => {
    const key = keyOf(look, kind, seed, half, tiltStep, flatStep);
    const kept = keptAt(code);
    const had = kept.get(key);
    if (had !== undefined) kept.delete(key);
    else spare -= costOf(half, flatStep / 20);
    const stamp = had ?? makeStamp(look, kind, seed, half, flatStep / 20, (tiltStep * Math.PI) / 32, code);
    kept.set(key, stamp);
    letGo(kept);
    last.delete(seed);
    last.set(seed, { key, code, stamp });
    letGo(last);
    return stamp;
  };
  return {
    begin(cells) {
      spare = cells;
    },
    get(look, kind, seed, cells, flat, tilt, whole = false, code = CODE_WHOLE) {
      const tiltStep = ((Math.round((tilt * 32) / Math.PI) % 32) + 32) % 32;
      const flatStep = Math.round(flat * 20);
      const half = Math.max(STAMPS.least, Math.min(STAMPS.half, Math.round(cells)));
      const key = keyOf(look, kind, seed, half, tiltStep, flatStep);
      const now = last.get(seed);
      if (now?.key === key && now.code === code) return now.stamp;
      if (whole || spare >= costOf(half, flat) || keptAt(code).has(key)) return find(look, kind, seed, half, tiltStep, flatStep, code);
      const near = now?.stamp ?? find(look, kind, seed, STAMPS.least, tiltStep, flatStep, code);
      const far = Math.max(half / near.half, near.half / half) > 1.25;
      return far && spare + STAMPS.more >= costOf(half, flat) ? find(look, kind, seed, half, tiltStep, flatStep, code) : near;
    },
    size: () => kept.size,
  };
}
