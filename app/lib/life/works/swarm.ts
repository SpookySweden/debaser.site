/**
 * A SWARM OF MIRRORS round a sun: single dots on bands of orbits, by light and nothing else. Each mirror's bright face is to its sun, so the far half of the swarm
 * shows its lit faces and the near half its dark backs, across the disc too. Tended, its orbits are held in streams; left, they drift apart into one haze and
 * the mirrors tumble, so that only now and then one flashes. The same for everybody: where a mirror is goes by its number and the clock.
 */

/** Chosen, for the eye. `wide`: the swarm's radius in the sun's drawn radii. `bands`: how many rings of orbits. */
export const SWARM = { wide: 2.6, bands: 11, turns: 90, flashes: 0.012, /** How loosely a held mirror keeps to its band (radians), and to its height (shares of the radius). */ loose: 0.075, deep: 0.07 } as const;

const chance = (a: number, b: number): number => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const mix = (from: number, to: number, t: number): number => {
  const part = (shift: number): number => {
    const a = (from >>> shift) & 255;
    return Math.round(a + (((to >>> shift) & 255) - a) * t);
  };
  return ((255 << 24) | (part(16) << 16) | (part(8) << 8) | part(0)) >>> 0;
};

export type SwarmLook = {
  /** The sun's middle and radius on the picture, in cells. */
  x: number;
  y: number;
  r: number;
  /** The share of the sun's light the swarm takes: its mirrors together cover that share of the sphere round it. */
  dims: number;
  /** Held by its makers; and once left, how far its orbits have drifted apart (0 to 1). */
  tended: boolean;
  drift: number;
  /** Seconds, and whose swarm (its sun). */
  clock: number;
  seed: number;
  /** The sun's own colour, and the black of the sky, as the picture holds them. */
  light: number;
  black: number;
};

export function drawSwarm(pixels: Uint32Array, w: number, h: number, look: SwarmLook): void {
  const { x, y, r, dims, tended, drift, clock, seed, light, black } = look;
  const far = r * SWARM.wide;
  if (!(far > 2) || !(dims > 0)) return;
  // Dots of one cell strewn over a sphere of A cells cover 1 - e^(-n/A) of it: so many of them take `dims` of the light.
  const each = Math.min(40_000, Math.round((-Math.log(1 - Math.min(0.95, dims)) * 4 * Math.PI * far * far) / SWARM.bands));
  for (let band = 0; band < SWARM.bands; band += 1) {
    // The band's own plane: its axis, and two ways square to it.
    const tip = Math.acos(1 - 2 * ((band + 0.5) / SWARM.bands));
    const round = band * 2.39996 + chance(seed, band) * 0.6;
    const axis = [Math.sin(tip) * Math.cos(round), Math.cos(tip), Math.sin(tip) * Math.sin(round)];
    const flat = Math.hypot(axis[2], axis[0]) || 1;
    const u = [axis[2] / flat, 0, -axis[0] / flat];
    const v = [axis[1] * u[2] - axis[2] * u[1], axis[2] * u[0] - axis[0] * u[2], axis[0] * u[1] - axis[1] * u[0]];
    for (let n = 0; n < each; n += 1) {
      const id = seed * 7919 + band * 100_003 + n;
      const at = chance(id, 1) * 2 * Math.PI + (clock * 2 * Math.PI) / (SWARM.turns * (1 + band * 0.13));
      // Held: close to its band's ring. Left: off it, as far as the drift has carried it, up to anywhere on the sphere.
      // (The difference of two chances: most keep near the middle of their stream, a few stray.)
      const lean = (chance(id, 2) - chance(id, 7)) * 2 * SWARM.loose + drift * Math.asin(2 * chance(id, 3) - 1);
      const high = far * (1 + (chance(id, 8) - chance(id, 9)) * SWARM.deep * (1 + 3 * drift));
      const [c, s, cl, sl] = [Math.cos(at), Math.sin(at), Math.cos(lean), Math.sin(lean)];
      const px = (u[0] * c + v[0] * s) * cl + axis[0] * sl;
      const py = (u[1] * c + v[1] * s) * cl + axis[1] * sl;
      const pz = (u[2] * c + v[2] * s) * cl + axis[2] * sl;
      const [cx, cy] = [Math.round(x + px * high - 0.5), Math.round(y + py * high - 0.5)];
      if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
      // Behind the sun (pz under 0 is away from the eye) and inside its rim: hidden.
      if (pz < 0 && Math.hypot(cx + 0.5 - x, cy + 0.5 - y) < r) continue;
      // How much of its lit face is to the eye: all of it from beyond the sun, none from this side. Left, it tumbles.
      let face = tended ? 0.5 - 0.5 * pz : (0.5 - 0.5 * pz) * 0.35 * chance(id, 4);
      if (chance(id, 5 + Math.floor(clock * 2 + chance(id, 6) * 7)) < SWARM.flashes * (tended ? 2 : 0.5)) face = 1;
      const i = cy * w + cx;
      // Its back is black, but for a trace of the light that gets round it.
      pixels[i] = mix(black, light, Math.min(1, 0.07 + face * 0.9));
    }
  }
}
