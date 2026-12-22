import type { Moon, Planet } from '../starfieldplus/universe';
import { DEBRIS_COUNT, shed, type Shed } from './debris';
import { spikeLumps, type FatedEvent, type Lump } from './fated';
import { PLANET } from './nbody';

/**
 * V4c THE SPIKE, played (OMEGA-STRUCTURE SCALE-STRETCH.md section 22.4; CROWD ONE's card). Luke, 2026-12-12: "these things may
 * also happen only briefly in the simulation as things continue to occur, but i want these things to happen". A SPIKE that
 * V4a dealt (`fated.ts`: its moment, its struck moon, its lumps, how many last, whether a ring is left) is played here:
 *
 * - The struck moon breaks as `debris.ts`'s `shed` breaks a body in a fast crash, to the bit: the moon (lighter than the
 *   comet, so it is the one that shatters) into DEBRIS_COUNT equal lumps, the first ones bound. The spike's first `lumps` of
 *   them are put each on its own small rail round the world (the faster thrown, the wider), in the old moon's plane, from
 *   where it was struck, spreading along its rail as the spike goes on.
 * - Each lump ends at its own seeded moment (`spikeLumps`), shown over SPIKE_END_U of the span: it FALLS onto the world (its
 *   rail closing to the surface; the live play gives it a spark), is THROWN clear (its rail opening out), SINKS inside 1.6
 *   radii and joins a ring (the spike's ring, 1 in 4), or MERGES (closing on the rail of a lump that outlasts it). The ones
 *   that STAY are moons for the rest of the cycle.
 * - The world's moons at any moment are the moons as made, less the struck one, plus the live lumps: exactly `spikeMoons`
 *   from the list, so the words and the moon count read off the world agree with it.
 *
 * PURE: no clock (the caller gives the share and the galaxy's time), no random number. What is per reader is only where on
 * their rails the lumps are (a galaxy's own TIME turns every moon), from the moment this reader first saw the strike.
 */

/** The share of a spike's span over which a lump's end is shown (its rail closing, opening or meeting another). */
export const SPIKE_END_U = 0.06;
/** The swarm's spread along the old moon's rail at the strike (radians either side), and how many times wider by its end. */
export const SPIKE_SPREAD = 0.45;
export const SPIKE_SPREAD_U = 5;
/** The lumps' rails, from to, in the old moon's; never inside SPIKE_CLEAR radii of the world (the ring one sinks to 1.6). */
export const SPIKE_WIDE: readonly [number, number] = [0.8, 1.3];
export const SPIKE_CLEAR = 1.9;
export const SPIKE_RING_AT = 1.6;
/** A thrown lump's rail opens to this many times its own before it is gone. */
export const SPIKE_THROWN = 3;
/** The struck moon as a body: lighter than the comet that strikes it (so the moon is the one `shed` breaks), heavier than CROWD's WRECK_FROM. */
export const SPIKE_MOON_M = 0.025;
/** A lump is drawn at most this share of the struck moon's radius (coordinator-1211, 2026-12-13: wreckage reads as pieces of one moon, not whole moons). */
export const SPIKE_PIECE = 0.5;

/** How far through its span share `s` is (0 at the strike, 1 at the end; negative before), in a cycle of `minutes`. */
export const spikeU = (e: FatedEvent, s: number, minutes: number): number => (s - e.at) / Math.max(1e-12, (e.minutes ?? 0) / Math.max(1, minutes));

/** The comet as the strike meets it: its mass, size and speed. */
export type SpikeComet = { m: number; r: number; speed: number };

/**
 * The crash that breaks the moon: the moon at rest at `at`, the comet meeting it from the event's side at `speed` (moving
 * with `v`). The same moon and comet give the same lumps, wherever and whenever (their masses and sizes do not depend on the
 * place).
 */
export function spikeShed(e: FatedEvent, moon: Pick<Moon, 'radius'>, comet: SpikeComet, at = { x: 0, y: 0, z: 0 }): Shed {
  const [fx, fy, fz] = e.from;
  const gap = moon.radius + comet.r;
  return shed(
    {
      a: { kind: PLANET, m: SPIKE_MOON_M, r: moon.radius, x: at.x, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0 },
      b: { kind: PLANET, m: comet.m, r: comet.r, x: at.x + fx * gap, y: at.y + fy * gap, z: at.z + fz * gap, vx: -fx * comet.speed, vy: -fy * comet.speed, vz: -fz * comet.speed },
    },
    { count: DEBRIS_COUNT },
  );
}

/**
 * One lump on its rail: how wide (`a`), how fast round (`n`: the old moon's, so the swarm goes round together and spreads by
 * the spike's own clock, the same for every reader, never by a galaxy's TIME), where in the swarm (`theta`), its size, colour and end.
 */
export type SpikeRail = { a: number; n: number; theta: number; radius: number; m: number; tone: number; lump: Lump };

/**
 * How wide lump `i` of `most + 1` goes round: today's spacing, 0.8 to 1.3 of the old moon's rail and never inside 1.9 of the
 * world's radii (drawn pushed out as every moon is, by sim.ts's `moonsOut`). The one place the rails' widths come from: G3's
 * moons' places (SCALE-STRETCH card 9) replace this when they land (coordinator-1211, 2026-12-13: "build on today's moonsOut
 * spacing behind one function").
 */
/** Lump `i`'s size: shed's fragment, never more than SPIKE_PIECE of the struck moon's, each piece a little smaller or larger (0.7 to 1 of that). */
export function spikePieceR(moon: Pick<Moon, 'radius'>, fragment: number | undefined, i: number): number {
  const most = moon.radius * SPIKE_PIECE * (0.85 + 0.15 * Math.sin(3.7 * i + 1.1));
  return Math.min(fragment ?? most, most);
}

export function spikeRailA(planet: Pick<Planet, 'radius'>, moon: Pick<Moon, 'a'>, i: number, most: number): number {
  return Math.max(planet.radius * SPIKE_CLEAR, moon.a * (SPIKE_WIDE[0] + ((SPIKE_WIDE[1] - SPIKE_WIDE[0]) * i) / Math.max(1, most)));
}

/** A spike's lumps on their rails, round `planet`, from its struck `moon`. */
export function spikeRails(e: FatedEvent, planet: Pick<Planet, 'radius'>, moon: Moon, comet: SpikeComet): SpikeRail[] {
  const lumps = spikeLumps(e);
  const frags = spikeShed(e, moon, comet).fragments;
  const most = Math.max(1, lumps.length - 1);
  return lumps.map((lump, i) => {
    const f = frags[Math.min(i, frags.length - 1)];
    return { a: spikeRailA(planet, moon, i, most), n: moon.n, theta: SPIKE_SPREAD * Math.sin(2.4 * i + 0.7), radius: spikePieceR(moon, f?.r, i), m: f?.m ?? 0, tone: moon.tone, lump };
  });
}

/** Whether lump `i` is still there `u` of the way through (as `spikeMoons` counts it: gone from its end on, unless it stays). */
export const lumpAlive = (rail: SpikeRail, u: number): boolean => u >= 0 && (rail.lump.how === 'stays' || rail.lump.end > u);

/** The lump a merging one closes on: the nearest rail of one that outlasts it (none: it falls in). */
export function partnerOf(rails: readonly SpikeRail[], i: number): number {
  const me = rails[i];
  let best = -1;
  rails.forEach((r, j) => {
    if (j === i || (r.lump.how !== 'stays' && r.lump.end <= me.lump.end)) return;
    if (best < 0 || Math.abs(r.a - me.a) < Math.abs(rails[best].a - me.a)) best = j;
  });
  return best;
}

const ease = (x: number): number => x * x;
const mix = (a: number, b: number, w: number): number => a + (b - a) * w;

/** Lump `i`'s rail width and phase now: `u` through the span, `since` the galaxy's seconds since this reader's strike, `base` the old moon's phase then. Null: gone. */
export function lumpNow(rails: readonly SpikeRail[], i: number, u: number, since: number, base: number, worldRadius: number): { a: number; phase: number } | null {
  const rail = rails[i];
  if (!lumpAlive(rail, u)) return null;
  const spread = 1 + SPIKE_SPREAD_U * Math.min(1, u);
  const phaseOf = (r: SpikeRail): number => base + r.theta * spread + r.n * since;
  let a = rail.a;
  let phase = phaseOf(rail);
  const from = rail.lump.end - SPIKE_END_U;
  if (rail.lump.how !== 'stays' && u > from) {
    const w = ease(Math.min(1, (u - from) / SPIKE_END_U));
    const how = rail.lump.how === 'merges' && partnerOf(rails, i) < 0 ? 'falls' : rail.lump.how;
    if (how === 'falls') a = mix(rail.a, worldRadius, w);
    else if (how === 'thrown') a = rail.a * mix(1, SPIKE_THROWN, w);
    else if (how === 'ring') a = mix(rail.a, worldRadius * SPIKE_RING_AT, w);
    else {
      // (Where its partner is now, in its own end too if it is ending: it outlasts this one, so this always comes to an end.)
      const p = lumpNow(rails, partnerOf(rails, i), u, since, base, worldRadius) ?? { a: rail.a, phase };
      a = mix(rail.a, p.a, w);
      phase = mix(phase, p.phase, w);
    }
  }
  return { a, phase };
}

/** What this reader keeps of a spike being played: its rails, the moment (galaxy time) and old moon's phase it was struck at, and its lumps as moons. */
export type SpikeLive = { rails: SpikeRail[]; t0: number; base: number; moons: Moon[]; u: number };

/** A spike's play as this reader first meets it (at galaxy time `t`). */
export function newSpikeLive(e: FatedEvent, planet: Planet, moon: Moon, comet: SpikeComet, t: number): SpikeLive {
  const rails = spikeRails(e, planet, moon, comet);
  const { px, py, pz, qx, qy, qz } = moon;
  return { rails, t0: t, base: moon.m0 + moon.n * t, moons: rails.map((r) => ({ a: r.a, e: 0, px, py, pz, qx, qy, qz, m0: 0, n: r.n, radius: r.radius, tone: r.tone })), u: Number.NaN };
}

/**
 * The world as the spike has it `u` of the way through, at galaxy time `t`: its moons (as made, less `struck`, plus the live
 * lumps on their rails) and its ring (from the ring lump's end, where one is left). Call after the rails as made are put back.
 */
export function spikeWrite(planet: Planet, struck: Moon, e: FatedEvent, sp: SpikeLive, u: number, t: number): void {
  if (u < 0) return;
  const moons = planet.moons.filter((m) => m !== struck);
  sp.rails.forEach((rail, i) => {
    const now = lumpNow(sp.rails, i, u, t - sp.t0, sp.base, planet.radius);
    if (now === null) return;
    const moon = sp.moons[i];
    moon.a = now.a;
    moon.railMade = rail.a;
    moon.m0 = now.phase - rail.n * t;
    moons.push(moon);
  });
  planet.moons = moons;
  if (e.ringLeft === true && sp.rails.some((r) => r.lump.how === 'ring' && u >= r.lump.end)) planet.ring = true;
}

/** The lumps that fell onto the world between `from` and `u` (each gives a spark where it met the ground). */
export const fellBetween = (sp: SpikeLive, from: number, u: number): number[] =>
  sp.rails.flatMap((r, i) => (r.lump.how === 'falls' || (r.lump.how === 'merges' && partnerOf(sp.rails, i) < 0) ? (r.lump.end > from && r.lump.end <= u ? [i] : []) : []));

/** The words for a world mid-spike (`10 MOONS · 7 OF THEM WRECKAGE · 4 MIN LEFT`): how many of its moons are lumps, and the real minutes left. */
export function spikeWords(sp: SpikeLive, e: FatedEvent, u: number): string {
  if (u < 0 || u >= 1) return '';
  const lumps = sp.rails.filter((r) => lumpAlive(r, u)).length;
  const left = Math.max(1, Math.ceil((1 - u) * (e.minutes ?? 0)));
  return `${lumps} OF THEM WRECKAGE · ${left} MIN LEFT`;
}
