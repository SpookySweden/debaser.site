/**
 * NEBULAE, LOOKED AT (`./volume.ts` made them): what one line of sight sees of one nebula, from anywhere, outside it or in it: the
 * light its gas gives on the way to the eye, and how much of what is behind it comes through.
 *
 * WHERE EACH COLOUR COMES FROM, and there is no other:
 * - gas the front has torn apart glows as it comes together again: hydrogen, rose; nearest a very hot sun, oxygen, sea-green;
 * - the skin the front is eating now is the brightest (the gas is thickest there), pale gold, only where a sun shines straight on it;
 * - dust throws back the sun's own light that reaches it, blue most;
 * - dust in front of any of it dims it, blue most: what comes through is ember;
 * - a blast's sheet glows of its own heat: oxygen at the front of it, hydrogen behind, brightest where it is seen edge on.
 * Dust with no light on it gives none: it is dark, and hides what is behind it.
 */
import { coldOf, crags, many, noise, REDDEN, sample, type Volume } from './volume';

/** The inks, 0 to 1 by colour, made from the site's dyes by the caller. */
export type Inks = { hydrogen: Ink; oxygen: Ink; skin: Ink; dust: Ink };
export type Ink = readonly [number, number, number];

/** What a line of sight got: its light by colour, and how much of what is behind it is left. */
export type Seen = { red: number; green: number; blue: number; pass: number };
export const newSeen = (): Seen => ({ red: 0, green: 0, blue: 0, pass: 1 });

export const LOOK = {
  /** Steps through a whole block. */
  steps: 88,
  /** How bright each thing is. */
  glow: 9,
  skin: 0.85,
  dust: 3.6,
  sheet: 0.013,
  shell: 3.4,
};
/** How far its fine grain (finer than the block is kept) moves the front. */
const GRAIN = 0.16;
/** Dust throws back blue more than red. */
const BACK = [0.4, 0.75, 1.4] as const;
/** Where it lies thick the light goes from grain to grain, and at each the blue is lost first: a wall of it is rust. */
const WALL = [1.15, 0.52, 0.3] as const;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Looks from (ox, oy, oz) along the unit way (dx, dy, dz), all in the block's own places; `aside`: 0 to 1, how far into its first
 * step this line begins (each cell its own, so no steps show).
 */
export function look(v: Volume, inks: Inks, on: readonly boolean[], ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, aside: number, out: Seen): Seen {
  out.red = out.green = out.blue = 0;
  out.pass = 1;
  // Where the line goes in and out of the ball the gas is in.
  const b = ox * dx + oy * dy + oz * dz;
  const c = ox * ox + oy * oy + oz * oz - 0.96;
  const root = b * b - c;
  if (root <= 0) return out;
  const half = Math.sqrt(root);
  const from = Math.max(0, -b - half);
  const to = -b + half;
  if (to <= from) return out;
  const { n, gas, front, straight, lit, age, dust, kind } = v;
  const ds = 2 / LOOK.steps;
  let [passR, passG, passB] = [1, 1, 1];
  let before = -1;
  // (The air right round you is clear: what you see is what stands off.)
  const inside = ox * ox + oy * oy + oz * oz < 0.96;
  const blast = kind === 'remnant';
  const ember = kind === 'planetary';
  for (let s = from + aside * ds; s < to; s += ds) {
    const x = ox + dx * s;
    const y = oy + dy * s;
    const z = oz + dz * s;
    const g = sample(gas, n, x, y, z);
    if (g < 0.004) {
      before = -1;
      continue;
    }
    let f = sample(front, n, x, y, z);
    // The front's own fine grain: finer than the block is kept.
    const fine = blast || ember ? many(x * 8 + 3, y * 8 + 7, z * 8 + 1, 3) - 0.5 : crags(x * 6 + 3, y * 6 + 7, z * 6 + 1, 4) - 0.55;
    if (blast) {
      f += 0.16 * (many(x * 5 + 31, y * 5 + 2, z * 5 + 13, 3) - 0.5) + 0.03 * fine;
      if (before >= 0) {
        // The sheet is thin: what it adds goes by how slowly the line crosses it.
        const cross = Math.abs(f - before);
        const at = (f + before) / 2 - age;
        const wide = 0.02;
        const thin = Math.min(3.2, wide / (cross + 0.004)) ** 2.3 * LOOK.sheet * smooth(0.05, 0.8, g);
        const oxygen = Math.exp(-((at / wide) ** 2));
        const hydrogen = Math.exp(-(((at + 0.045) / (wide * 1.3)) ** 2));
        const faint = at < -0.04 ? 0.05 * Math.exp(at * 7) : 0;
        out.red += thin * (oxygen * inks.oxygen[0] + hydrogen * inks.hydrogen[0] * 1.3 + faint * inks.dust[0]);
        out.green += thin * (oxygen * inks.oxygen[1] + hydrogen * inks.hydrogen[1] * 1.3 + faint * inks.dust[1]);
        out.blue += thin * (oxygen * inks.oxygen[2] + hydrogen * inks.hydrogen[2] * 1.3 + faint * inks.dust[2]);
      }
      before = f;
      continue;
    }
    f += GRAIN * fine;
    const cold = coldOf(f, age);
    const thick = g * (1 + 1.3 * fine) * (inside ? smooth(0.03, 0.16, s) : 1);
    // The suns' light that gets here.
    const at = v.lit;
    const li = lightAt3(at, n, x, y, z);
    let red = 0;
    let green = 0;
    let blue = 0;
    if (cold < 1) {
      // Torn apart: it glows, thickest by the skin it is streaming off, thinning toward the sun.
      let [near, hard] = [0, 0];
      for (let k = 0; k < v.lamps.length; k += 1) {
        if (!on[k]) continue;
        const m = v.lamps[k];
        const r2 = (x - m.x) ** 2 + (y - m.y) ** 2 + (z - m.z) ** 2;
        near += (m.power * smooth(0.6, 0.78, m.heat)) / (r2 + 0.05);
        hard += m.power * smooth(0.72, 1, m.heat) * Math.exp(-r2 / 0.22);
      }
      const since = age - f;
      const stream = Math.exp(-since / 0.065);
      const torn = (1 - cold) * Math.min(1.6, near * 0.35) * (0.022 + 0.978 * stream) * smooth(0, 0.5, g) * (0.55 + 0.9 * (fine + 0.5));
      if (ember) {
        // (Its fast thin wind has swept the middle clear: what glows is the shell between, oxygen inside, hydrogen out by the edge.)
        const deep = f / age;
        const shell = smooth(0.3, 0.62, deep) * (1 - cold) * Math.min(1, near * 4) * Math.min(2.2, 0.25 + near * 0.16) * Math.sqrt(g) * (0.35 + 1.3 * (fine + 0.5));
        const out_ = smooth(0.62, 0.98, deep);
        const e = LOOK.shell * shell;
        red += e * (inks.oxygen[0] + (inks.hydrogen[0] - inks.oxygen[0]) * out_);
        green += e * (inks.oxygen[1] + (inks.hydrogen[1] - inks.oxygen[1]) * out_);
        blue += e * (inks.oxygen[2] + (inks.hydrogen[2] - inks.oxygen[2]) * out_);
      } else {
      const o = Math.min(1, hard * 1.3 * (1 - 0.6 * stream));
      const e = LOOK.glow * torn;
      red += e * (inks.hydrogen[0] * (1 - o) + inks.oxygen[0] * o);
      green += e * (inks.hydrogen[1] * (1 - o) + inks.oxygen[1] * o);
      blue += e * (inks.hydrogen[2] * (1 - o) + inks.oxygen[2] * o);
      }
    }
    // The skin being eaten: the line goes through it at one place between two steps, worked out.
    if (before >= 0 && before > age !== f > age) {
      const back = ds * (1 - (age - before) / (f - before));
      const skin = LOOK.skin * (ember ? 0.16 : 1) * skinAt(v, on, x - dx * back, y - dy * back, z - dz * back, g, dx, dy, dz);
      out.red += passR * skin * inks.skin[0];
      out.green += passG * skin * inks.skin[1];
      out.blue += passB * skin * inks.skin[2];
    }
    before = f;
    // Dust throws back what reaches it, blue most.
    const back = (ember ? 0.02 : LOOK.dust) * Math.min(1.6, thick) * cold;
    const wall = smooth(0.1, 0.9, (g * dust) / 11);
    red += back * li[0] * inks.dust[0] * (BACK[0] + (WALL[0] - BACK[0]) * wall);
    green += back * li[1] * inks.dust[1] * (BACK[1] + (WALL[1] - BACK[1]) * wall);
    blue += back * li[2] * inks.dust[2] * (BACK[2] + (WALL[2] - BACK[2]) * wall);
    out.red += passR * red * ds;
    out.green += passG * green * ds;
    out.blue += passB * blue * ds;
    const stops = thick * cold * dust * ds;
    if (stops > 0) {
      passR *= Math.exp(-stops * REDDEN[0]);
      passG *= Math.exp(-stops * REDDEN[1]);
      passB *= Math.exp(-stops * REDDEN[2]);
      if (passR < 0.01) break;
    }
  }
  out.pass = passG;
  return out;
}

/** How bright the skin is at a place on it: by the light that gets there straight, and how its bumps face the sun it comes from. */
function skinAt(v: Volume, on: readonly boolean[], x: number, y: number, z: number, g: number, dx: number, dy: number, dz: number): number {
  const { n, front, straight } = v;
  const grain = (px: number, py: number, pz: number): number => sample(front, n, px, py, pz) + GRAIN * (v.kind === 'planetary' ? many(px * 8 + 3, py * 8 + 7, pz * 8 + 1, 5) - 0.5 : crags(px * 6 + 3, py * 6 + 7, pz * 6 + 1, 6) - 0.55);
  // Which way it faces, by its own bumps: toward where the front came from.
  const by = 0.007;
  const here = grain(x, y, z);
  let [ax, ay, az] = [here - grain(x + by, y, z), here - grain(x, y + by, z), here - grain(x, y, z + by)];
  const long = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
  [ax, ay, az] = [ax / long, ay / long, az / long];
  let sum = 0;
  for (let k = 0; k < v.lamps.length; k += 1) {
    const m = v.lamps[k];
    if (!on[k] || m.heat < 0.6) continue;
    const [tx, ty, tz] = [m.x - x, m.y - y, m.z - z];
    const r2 = tx * tx + ty * ty + tz * tz;
    const faces = Math.max(0, (ax * tx + ay * ty + az * tz) / Math.sqrt(r2 + 1e-9));
    sum += (0.03 + 1.2 * faces * faces) * Math.min(1.7, (0.3 * m.power * smooth(0.6, 0.78, m.heat)) / (r2 + 0.05));
  }
  // (It is thin and clear: seen edge on there is more of it on the line, so ridges burn and broad faces are dim.)
  const edge = Math.min(4.5, 0.42 / (Math.abs(ax * dx + ay * dy + az * dz) + 0.05));
  return sum * edge * smooth(0.45, 0.95, sample(straight, n, x, y, z)) * smooth(0, 0.35, g);
}

const three = new Float32Array(3);
/** The three colours of light between the samples round a place. */
function lightAt3(field: Float32Array, n: number, x: number, y: number, z: number): Float32Array {
  const gx = Math.max(0, Math.min(n - 1.001, (x + 1) * 0.5 * n - 0.5));
  const gy = Math.max(0, Math.min(n - 1.001, (y + 1) * 0.5 * n - 0.5));
  const gz = Math.max(0, Math.min(n - 1.001, (z + 1) * 0.5 * n - 0.5));
  const [ix, iy, iz] = [gx | 0, gy | 0, gz | 0];
  const [fx, fy, fz] = [gx - ix, gy - iy, gz - iz];
  const o = ((iz * n + iy) * n + ix) * 3;
  const [dy, dz] = [n * 3, n * n * 3];
  for (let q = 0; q < 3; q += 1) {
    const p = o + q;
    const a = field[p] + (field[p + 3] - field[p]) * fx;
    const b = field[p + dy] + (field[p + dy + 3] - field[p + dy]) * fx;
    const c = field[p + dz] + (field[p + dz + 3] - field[p + dz]) * fx;
    const d = field[p + dy + dz] + (field[p + dy + dz + 3] - field[p + dy + dz]) * fx;
    const e = a + (b - a) * fy;
    three[q] = e + (c + (d - c) * fy - e) * fz;
  }
  return three;
}
export { noise };
