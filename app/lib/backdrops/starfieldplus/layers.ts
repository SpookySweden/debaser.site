/**
 * STARFIELD DESCENT push 3, the orbit layers (SPEC-starfield-descent.md, R1204-02; Luke, 2026-12-04: "Faint, visited only",
 * "One MAN-MADE switch (Recommended)", "Lights and trails only"). On the system being visited, each layer of what goes round
 * its planets has faint dotted rings of its own, fading in by their size on the screen as the planets' orbits do: the moons
 * (the sky's own, and the ringed giant's data-only ones from `./bodies.ts`), and, with MAN-MADE on, satellites and stations.
 * A satellite or a station is only a light moving along its ring: never a shape (art rule: "Lights and trails only").
 *
 * The made-by-life rails come from a seed stream of their own, so the universe, the groundwork's data and its pinned print
 * stay exactly as they were.
 */
import { makeBodies, type SystemBodies } from './bodies';
import { orbitOf, seeded, tipped, UNIVERSE_SEED, type Orbit, type StarSystem } from './universe';

/**
 * On for everyone; there is no setting for the moons' rings (MAN-MADE is the setting for the rest). Only the checks turn it
 * off, to hold the older steps' pinned pictures dot for dot, as `STAGES.on` does.
 */
export const LAYERS = { on: true };

/** How bright each layer's rings are, as a share of their planet's colour (Luke's "Faint": about 10 to 20%). */
export const RING_LIGHT = { moons: 0.16, satellites: 0.11, stations: 0.14 } as const;
/** How bright a satellite's and a station's light is, mixed toward white. */
export const GLINT_LIGHT = { satellites: 0.5, stations: 0.75 } as const;

/** The made-by-life rails' own seed stream (the universe keeps UNIVERSE_SEED, the holes + 7, the groundwork + 11). */
export const MADE_SEED = UNIVERSE_SEED + 13;

/** A satellite's or a station's rail round its planet: `a` in the planet's drawn radii, so it always clears the disc. */
export type Rail = Orbit & { layer: 'satellites' | 'stations' };

/** How far out satellites and stations go round, in drawn radii, and how many satellites a world has. */
const SATELLITE_FROM = 1.35;
const SATELLITE_TO = 2.1;
const STATION_FROM = 2.6;
const STATION_TO = 3.4;
const SATELLITES_LEAST = 2;
const SATELLITES_MOST = 5;
const STATION_CHANCE = 0.55;
/** How fast round (radians a second at TIME 1): a satellite laps in a few seconds, a station slower. */
const SATELLITE_SPEED = 0.9;
const STATION_SPEED = 0.35;

const bodiesKept = new WeakMap<readonly StarSystem[], SystemBodies[]>();
/** The groundwork's data for this universe, made once. */
export function bodiesOf(systems: readonly StarSystem[]): SystemBodies[] {
  let kept = bodiesKept.get(systems);
  if (kept === undefined) {
    kept = makeBodies(systems);
    bodiesKept.set(systems, kept);
  }
  return kept;
}

/** Whether a planet could hold life that builds: a rocky or metal world with air (a gas giant, an airless rock: no). */
export function canBuild(bodies: SystemBodies, planet: number): boolean {
  const body = bodies.bodies.find((one) => one.planet === planet && one.moon === -1);
  return body !== undefined && (body.kind === 'rocky' || body.kind === 'metal') && body.air > 0;
}

const railsKept = new Map<number, Rail[]>();
/** The satellites' and stations' rails round system k's planet p: none unless it `canBuild`. The same every time. */
export function railsOf(systems: readonly StarSystem[], k: number, p: number): Rail[] {
  const key = k * 64 + p;
  const kept = railsKept.get(key);
  if (kept !== undefined) return kept;
  const rails: Rail[] = [];
  const planet = systems[k]?.planets[p];
  if (planet !== undefined && canBuild(bodiesOf(systems)[k], p)) {
    const random = seeded(MADE_SEED + key);
    const normal = { x: planet.py * planet.qz - planet.pz * planet.qy, y: planet.pz * planet.qx - planet.px * planet.qz, z: planet.px * planet.qy - planet.py * planet.qx };
    const count = SATELLITES_LEAST + Math.floor(random() * (SATELLITES_MOST - SATELLITES_LEAST + 1));
    const rail = (layer: Rail['layer'], a: number, tilt: number, speed: number) => {
      const orbit = orbitOf(a, 0, tipped(normal, tilt, random), 1, random);
      // Some go round the other way: a satellite's way round is its own.
      rails.push({ ...orbit, n: speed * (0.75 + random() * 0.5) * (random() < 0.3 ? -1 : 1), layer });
    };
    for (let n = 0; n < count; n += 1) rail('satellites', SATELLITE_FROM + random() * (SATELLITE_TO - SATELLITE_FROM), 0.3 + random() * 1.1, SATELLITE_SPEED);
    if (random() < STATION_CHANCE) rail('stations', STATION_FROM + random() * (STATION_TO - STATION_FROM), 0.15, STATION_SPEED);
  }
  railsKept.set(key, rails);
  return rails;
}

/** The ringed giant's data-only moons round system k's planet p (`./bodies.ts`): their rails, in world units. */
export function dataMoonsOf(systems: readonly StarSystem[], k: number, p: number): Orbit[] {
  const out: Orbit[] = [];
  for (const body of bodiesOf(systems)[k]?.bodies ?? []) if (body.planet === p && !body.drawn && body.orbit !== undefined && body.orbit.lost !== true) out.push(body.orbit);
  return out;
}
