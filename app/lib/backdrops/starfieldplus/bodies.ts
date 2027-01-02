/**
 * STARFIELD DESCENT push 1, the groundwork (SPEC-starfield-descent.md, R1204-02; Luke, 2026-12-04: "Groundwork only", "Data +
 * odd systems and then a system editor.", "Five, more variety"). What every body of the universe is, beyond where it goes:
 * its kind, what it goes round, which orbit layer it belongs to, how thick its air is, its rings, how fast it turns and how its
 * axis leans, and how far it is from its sun. Five systems are set by hand to be odd.
 *
 * Nothing on screen reads this yet (push 1 shows nothing). The later pushes do: the orbit layers (push 3), the air and the
 * weather (4 and 5), the sky and the ground (6 and 7). Plain data (numbers, words and lists), so a system editor and Luke's
 * simulator can write it later, and from a seed stream of its own, so the systems, their places and the black holes are
 * exactly as they were. Where the sky already draws something (a planet's size, ring, air, axis), the data says the same.
 */
import { PASTS, moonTideOf, tideOf } from './terrain/past';
import { airOf } from './closeup';
import { AIR_HIGH, CLIMATE_FIRST, airByCause, givenOf, lightAt, ownAir } from './terrain/climate-first';
import { isKept } from './terrain/kept';
import { oddTurn, turnSeed } from './turns';
import { orbitOf, seeded, tipped, UNIVERSE_SEED, type Orbit, type StarSystem } from './universe';

/** What a body is. A gas world is a banded one (the sky bands every planet over 0.36); metal and anomalies are rare. */
export type BodyKind = 'rocky' | 'gas' | 'moon' | 'metal' | 'anomaly';
/** The orbit layers (push 3 draws each faintly, only on the system visited). Satellites and stations come with MAN-MADE. */
export type OrbitLayer = 'planets' | 'moons' | 'satellites' | 'stations';
/** The five odd systems' kinds. */
export type OddKind = 'ringed-giant' | 'metal-world' | 'anomaly' | 'twin-star' | 'double-planet';

export type Sun = {
  /** `s17` for system 17's sun, `s17b` for a twin's second. */
  id: string;
  mass: number;
  radius: number;
  /** As a temperature: 0 cool red, 1 hot blue (as the sky colours a sun). */
  heat: number;
};

export type Body = {
  /** `s17p2` for system 17's third planet, `s17p2m0` for that planet's first moon. */
  id: string;
  system: number;
  /** Which planet of its system it is or goes round, and which moon (-1: the planet itself). */
  planet: number;
  moon: number;
  kind: BodyKind;
  /** The id of what it goes round: its sun or its planet. */
  parent: string;
  layer: OrbitLayer;
  radius: number;
  /** How thick its air is, as a share of its radius (0: none). */
  air: number;
  rings: boolean;
  /** How fast it turns, radians a second at TIME 1 (its day), under 0 backwards (turns.ts); a moon keeps one face to its planet. */
  spin: number;
  /** How far its axis leans from its orbit's upright, radians, -90 to 90 degrees (past that: `spin` under 0; turns.ts). */
  axis: number;
  /** One face always to its sun (turns.ts): it turns with its year (`spin` is the year's rate). */
  locked?: boolean;
  /** How hard its moons, or its sun and a neighbour in step with it, knead it (terrain/past.ts `tideOf`; unset: not). */
  tide?: number;
  /** Its orbit's half long axis round its sun (a moon: its planet's). */
  starDistance: number;
  /** An anomaly's pattern: which dither it is drawn in, one day (a pattern, never a picture). -1 for every other body. */
  pattern: number;
  /** On screen today (false: data only for now, an odd system's extra moons). */
  drawn: boolean;
  /** Made by life (satellites, stations): none in the groundwork; MAN-MADE, off by default, shows them from push 3. */
  madeByLife: boolean;
  /** A data-only body's own rail round its parent (a drawn body's is the universe's). */
  orbit?: Orbit;
};

export type SystemBodies = {
  system: number;
  name: string;
  odd: OddKind | null;
  /** One sun, or two for the twin star (the first is the sun the sky draws). */
  suns: Sun[];
  /** How far apart a twin's suns are (0 with one sun). */
  separation: number;
  bodies: Body[];
};

/** The groundwork's own seed stream: the universe keeps UNIVERSE_SEED and the black holes UNIVERSE_SEED + 7. */
export const BODY_SEED = UNIVERSE_SEED + 11;

/**
 * The five odd systems, set by hand among the first 220 (the fewest a start shows), far apart in the cloud, each where the sky
 * already has what it needs: system 0's fourth planet is a ringed giant, system 3's third has a moon, system 29's first planet
 * is far enough out for a second sun inside it (Luke, 2026-12-04: "Five, more variety").
 */
export const ODD_SYSTEMS: readonly { system: number; kind: OddKind; planet: number }[] = [
  { system: 0, kind: 'ringed-giant', planet: 3 },
  { system: 7, kind: 'metal-world', planet: 1 },
  { system: 14, kind: 'anomaly', planet: 1 },
  { system: 29, kind: 'twin-star', planet: -1 },
  { system: 3, kind: 'double-planet', planet: 2 },
];

/** A ringed giant's moons, the sky's and the data's together. */
const GIANT_MOONS = 9;
/** A twin's second sun: this share of the first's mass. */
const TWIN_MASS = 0.55;
/** The double planet's partner: this share of its planet's size. */
const PARTNER = 0.6;
/** How many anomaly patterns there are to choose from. */
const PATTERNS = 8;
/** A rocky world now and then is metal. */
const METAL_CHANCE = 0.06;

/** A sun's size from its mass, as the universe makes it. */
const sunRadius = (mass: number) => 0.55 + mass * 0.42;
/** A planet's axis, as the sky tips its bands (sim.ts: `s.tilt`). */
const axisOf = (tone: number) => (((tone * 53.3) % 1) - 0.5) * 0.9;

/** Every system's bodies, in order, from the universe and the groundwork's seed. */
export function makeBodies(systems: readonly StarSystem[], seed = BODY_SEED): SystemBodies[] {
  const random = seeded(seed);
  // Three numbers for every planet the universe made, in the order it made the systems (GALAXY-MEANING M3): a system
  // re-dealt poorer, or swapped to another place, moves nobody's spin, metal or pattern. Unset, that is the list as it is.
  const madeOf = (sys: StarSystem): number => Math.max(sys.made ?? 0, ...sys.planets.map((planet, p) => (planet.made ?? p) + 1));
  const drawnFor: number[][] = [];
  for (const k of systems.map((_, k) => k).sort((a, b) => (systems[a].from ?? a) - (systems[b].from ?? b))) {
    drawnFor[k] = Array.from({ length: madeOf(systems[k]) * 3 }, () => random());
  }
  return systems.map((sys, k) => {
    const odd = ODD_SYSTEMS.find((one) => one.system === k) ?? null;
    const suns: Sun[] = [{ id: `s${k}`, mass: sys.mass, radius: sys.radius, heat: sys.heat }];
    let separation = 0;
    const bodies: Body[] = [];
    for (const [p, planet] of sys.planets.entries()) {
      // Drawn in the same order for every system, odd or not, so setting one by hand moves nobody else's numbers.
      const at = planet.made ?? p;
      const [turn, metal, pattern] = drawnFor[k].slice(at * 3, at * 3 + 3);
      const gas = planet.radius > 0.36;
      const body: Body = {
        id: `s${k}p${p}`,
        system: k,
        planet: p,
        moon: -1,
        kind: gas ? 'gas' : metal < METAL_CHANCE ? 'metal' : 'rocky',
        parent: `s${k}`,
        layer: 'planets',
        radius: planet.radius,
        air: airOf(planet.radius, planet.tone),
        rings: planet.ring,
        spin: gas ? 0.12 + turn * 0.25 : 0.03 + turn * 0.12, /* REAL D8 */
        axis: axisOf(planet.tone),
        starDistance: planet.a,
        pattern: -1,
        drawn: true,
        madeByLife: false,
      };
      // TURNS (T2): 3 worlds in 10 lean far, lie on their side, turn backwards, or keep one face to their sun; not the five set by hand.
      if (odd === null) {
        const from = sys.from ?? k;
        const turned = oddTurn(turnSeed(from, at), turnSeed(from, at, 1), body.spin, body.axis, !gas, at < madeOf(sys) / 3, planet.n);
        Object.assign(body, { spin: turned.spin, axis: turned.axis }, turned.kind === 'locked' ? { locked: true } : {});
      }
      // (WORLD PASTS: who kneads it. Read by nothing else; and not there while that is off, for the bodies' print is pinned: Temp/check-starfieldplus-descent.cjs.)
      const tide = gas || !PASTS.on ? 0 : tideOf(sys.planets, p, sys.mass);
      if (tide > 0.05) body.tide = tide;
      // (CLIMATE FIRST, its air by cause: written once, here, and read by all: the land, the weather, the sky round it, the card.)
      if (CLIMATE_FIRST.air && odd === null && !gas && !isKept(`${UNIVERSE_SEED}:${body.id}`)) {
        body.air = AIR_HIGH * airByCause({ radius: body.radius, light: lightAt(sys.heat, planet.a), sunHeat: sys.heat, given: givenOf(body.id, UNIVERSE_SEED) });
        ownAir.set(planet, body.air);
      }
      bodies.push(body);
      for (const [m, moon] of planet.moons.entries()) {
        const pull = PASTS.on ? moonTideOf(planet, m) : 0;
        bodies.push({
          ...(pull > 0.05 ? { tide: pull } : {}),
          id: `${body.id}m${m}`,
          system: k,
          planet: p,
          moon: m,
          kind: 'moon',
          parent: body.id,
          layer: 'moons',
          radius: moon.radius,
          air: 0,
          rings: false,
          spin: moon.n,
          axis: 0,
          starDistance: planet.a,
          pattern: -1,
          drawn: true,
          madeByLife: false,
        });
      }
      if (odd === null || odd.planet !== p) continue;
      if (odd.kind === 'metal-world') Object.assign(body, { kind: 'metal', air: 0 });
      if (odd.kind === 'anomaly') Object.assign(body, { kind: 'anomaly', pattern: Math.floor(pattern * PATTERNS) });
      if (odd.kind === 'double-planet') {
        const partner = bodies.find((one) => one.id === `${body.id}m0`);
        if (partner !== undefined) {
          const radius = planet.radius * PARTNER;
          Object.assign(partner, { kind: 'rocky', radius, air: Math.max(0.008, airOf(radius, planet.moons[0].tone)) });
        }
      }
      if (odd.kind === 'ringed-giant') {
        // More moons beyond the sky's own, on rails of their own (data only until the orbit layers draw them).
        const odds = seeded(seed + 1000 + k);
        const normal = { x: planet.py * planet.qz - planet.pz * planet.qy, y: planet.pz * planet.qx - planet.px * planet.qz, z: planet.px * planet.qy - planet.py * planet.qx };
        let a = planet.moons.reduce((far, moon) => Math.max(far, moon.a), planet.radius * 2.2) + 0.4;
        for (let m = planet.moons.length; m < GIANT_MOONS; m += 1) {
          const orbit = orbitOf(a, 0, tipped(normal, 0.25, odds), planet.radius * 4, odds);
          bodies.push({
            id: `${body.id}m${m}`,
            system: k,
            planet: p,
            moon: m,
            kind: 'moon',
            parent: body.id,
            layer: 'moons',
            radius: 0.04 + odds() * 0.06,
            air: 0,
            rings: false,
            spin: orbit.n,
            axis: 0,
            starDistance: planet.a,
            pattern: -1,
            drawn: false,
            madeByLife: false,
            orbit,
          });
          a += 0.3 + odds() * 0.25;
        }
      }
    }
    if (odd !== null && odd.kind === 'twin-star') {
      const mass = sys.mass * TWIN_MASS;
      const second: Sun = { id: `s${k}b`, mass, radius: sunRadius(mass), heat: sys.heat * 0.6 };
      suns.push(second);
      // Clear of each other, and well inside the first planet's nearest pass (a planet round a close pair keeps its orbit).
      separation = (sys.radius + second.radius) * 1.15;
    }
    return { system: k, name: sys.name, odd: odd === null ? null : odd.kind, suns, separation, bodies };
  });
}
