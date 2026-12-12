import type { BodyInit } from '../nbody';
import type { Shed } from '../debris';

/**
 * PORTABLE: CROWD's WRECKAGE (OMEGA-STRUCTURE CROWD.md, C5; "Smash two planets: today it is sparks that fade. With CROWD the
 * wreckage stays: twelve lumps and about 120 grains that keep going round"). Pure and exact: no clock, no random number; the
 * same crash gives the same grains to the bit.
 *
 * It takes what `debris.ts`'s `shed` made of a fast crash (a remnant and `DEBRIS_COUNT` equal fragments on a ring round it)
 * and splits each fragment's mass in two: half stays a HEAVY lump (the same place and velocity, half the mass), and half is
 * spread over `perLump` LIGHT grains (120 for twelve lumps) laid along the same ring, each moving by the same rule as the
 * fragments: prograde at the circular speed there plus an outward part that grows along the ring from 0 to `DEBRIS_OUT`
 * circular speeds, so the first are bound and the last fly away. A slow crash (no fragments) gives back its merged remnant and
 * nothing else.
 *
 * Exact: remnant + lumps + grains have the crash's total mass, centre of mass and momentum to rounding. A fragment's grains
 * are laid mean-free about the fragment (equal masses, positions and velocities averaging back to the fragment's own), so
 * halving its mass loses nothing. Grains are LIGHT: they carry mass, but they pull nothing (CROWD.md's ranks).
 */

/** The share of each fragment's mass that becomes grains (the rest stays a lump). */
export const GRAIN_SHARE = 0.5;
/** Grains a lump's other half is spread over: twelve lumps make 120. */
export const GRAINS_PER_LUMP = 10;
/** A body lighter than this leaves no wreckage (a lump struck again only sparks, or one crash would go on for ever). */
export const WRECK_FROM = 0.02;
/** The outward speed of the last fragment, in circular speeds (`debris.ts`'s DEBRIS_OUT). */
export const RING_OUT = 1.3;

/** LIGHT grains made in the world's frame: rows in typed arrays, as a `LIGHT` store takes them. */
export type WreckGrains = {
  count: number;
  x: Float64Array;
  y: Float64Array;
  z: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  vz: Float64Array;
  mass: Float64Array;
  /** 0..1 along the ring: where on it the grain was thrown (the same every time). */
  tone: Float32Array;
};

export type Wreck = {
  fast: boolean;
  remnant: BodyInit;
  /** HEAVY lumps: the fragments with their mass cut by the grains' share. */
  lumps: BodyInit[];
  grains: WreckGrains;
  /** The mass of the crash that went into grains. */
  grainMass: number;
};

type V = [number, number, number];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function emptyGrains(): WreckGrains {
  return { count: 0, x: new Float64Array(0), y: new Float64Array(0), z: new Float64Array(0), vx: new Float64Array(0), vy: new Float64Array(0), vz: new Float64Array(0), mass: new Float64Array(0), tone: new Float32Array(0) };
}

export function wreckage(s: Shed, options: { perLump?: number; share?: number; out?: number } = {}): Wreck {
  const frags = s.fragments;
  if (!s.fast || frags.length === 0) return { fast: false, remnant: s.remnant, lumps: [], grains: emptyGrains(), grainMass: 0 };
  const per = Math.max(1, Math.floor(options.perLump ?? GRAINS_PER_LUMP));
  const share = Math.min(1, Math.max(0, options.share ?? GRAIN_SHARE));
  const outMost = options.out ?? RING_OUT;
  const rem = s.remnant;
  const nf = frags.length;
  const total = nf * per;
  const g: WreckGrains = { count: total, x: new Float64Array(total), y: new Float64Array(total), z: new Float64Array(total), vx: new Float64Array(total), vy: new Float64Array(total), vz: new Float64Array(total), mass: new Float64Array(total), tone: new Float32Array(total) };
  const lumps: BodyInit[] = [];
  let grainMass = 0;
  for (let k = 0; k < nf; k += 1) {
    const f = frags[k];
    const keep = f.m * (1 - share);
    const gm = (f.m * share) / per;
    grainMass += gm * per;
    lumps.push({ ...f, m: keep, r: f.r === undefined ? undefined : f.r * Math.cbrt(Math.max(1e-12, 1 - share)) });
    // The fragment's own frame on the ring: where it is from the remnant, how it moves from the remnant.
    const off: V = [f.x - rem.x, f.y - rem.y, f.z - rem.z];
    const w: V = [(f.vx ?? 0) - (rem.vx ?? 0), (f.vy ?? 0) - (rem.vy ?? 0), (f.vz ?? 0) - (rem.vz ?? 0)];
    const rho = Math.hypot(off[0], off[1], off[2]) || 1e-12;
    const d: V = [off[0] / rho, off[1] / rho, off[2] / rho];
    // Split the velocity into the outward part and the along-the-ring part (the speed there, the circular speed).
    const wr = dot(w, d);
    const tv: V = [w[0] - wr * d[0], w[1] - wr * d[1], w[2] - wr * d[2]];
    const vc = Math.hypot(tv[0], tv[1], tv[2]) || 1e-12;
    const t: V = [tv[0] / vc, tv[1] / vc, tv[2] / vc];
    // The grains: along the ring across this fragment's slot (a twelfth of a turn), the outward part following along the ring.
    const slot = (2 * Math.PI) / nf;
    const pos: V[] = [];
    const vel: V[] = [];
    let mp: V = [0, 0, 0];
    let mv: V = [0, 0, 0];
    for (let j = 0; j < per; j += 1) {
      const frac = per > 1 ? (j + 0.5) / per - 0.5 : 0;
      const delta = frac * slot;
      const [c, sn] = [Math.cos(delta), Math.sin(delta)];
      const dd: V = [d[0] * c + t[0] * sn, d[1] * c + t[1] * sn, d[2] * c + t[2] * sn];
      const tt: V = [t[0] * c - d[0] * sn, t[1] * c - d[1] * sn, t[2] * c - d[2] * sn];
      // The outward part by the fragment's place on the ring, as `shed` gives it: 0 at the first, `outMost` at the last.
      const beta = nf > 1 ? Math.min(outMost, Math.max(0, (outMost * (k + frac)) / (nf - 1))) : 0;
      pos.push([dd[0] * rho, dd[1] * rho, dd[2] * rho]);
      vel.push([vc * (tt[0] + beta * dd[0]), vc * (tt[1] + beta * dd[1]), vc * (tt[2] + beta * dd[2])]);
      mp = [mp[0] + pos[j][0], mp[1] + pos[j][1], mp[2] + pos[j][2]];
      mv = [mv[0] + vel[j][0], mv[1] + vel[j][1], mv[2] + vel[j][2]];
    }
    // Mean-free: the grains' mean place and velocity are the fragment's own, whatever the curve of the ring did to them.
    const cp: V = [off[0] - mp[0] / per, off[1] - mp[1] / per, off[2] - mp[2] / per];
    const cv: V = [w[0] - mv[0] / per, w[1] - mv[1] / per, w[2] - mv[2] / per];
    for (let j = 0; j < per; j += 1) {
      const i = k * per + j;
      g.x[i] = rem.x + pos[j][0] + cp[0];
      g.y[i] = rem.y + pos[j][1] + cp[1];
      g.z[i] = rem.z + pos[j][2] + cp[2];
      g.vx[i] = (rem.vx ?? 0) + vel[j][0] + cv[0];
      g.vy[i] = (rem.vy ?? 0) + vel[j][1] + cv[1];
      g.vz[i] = (rem.vz ?? 0) + vel[j][2] + cv[2];
      g.mass[i] = gm;
      g.tone[i] = (i + 0.5) / total;
    }
  }
  return { fast: true, remnant: rem, lumps, grains: g, grainMass };
}
