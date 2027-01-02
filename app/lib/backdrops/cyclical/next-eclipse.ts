/**
 * THE NEXT ECLIPSE of a galaxy, foretold by where its moons will stand and by nothing else: the rails are asked ahead, a little each picture, earliest first, and the first moon that comes before its world's sun by day is named. It hangs on
 * the map as a fated event does (`fated-hookup.ts`), and the corner says it (`addresses/eclipse.page.ts`).
 *
 * Time here is the galaxy's own; how long that is in real seconds goes by the pace there is now, so at another pace it is another number, and it is said "at this pace". While a shadow is over in less than an eye can follow none is looked for.
 */
import { isBanded } from '../starfieldplus/edits';
import { eclipseOf } from '../starfieldplus/eclipses';
import { orbitTime, simTime, type StarState } from '../starfieldplus/state';
import { sunHere } from '../starfieldplus/sun-now';
import { darkestOf, followed } from '../starfieldplus/terrain/eclipse';
import { ECLIPSE, type NextSaid } from '../starfieldplus/terrain/eclipse-switch';
import { moonScaleOf, moonsOut, slowed } from '../starfieldplus/whereabouts';
import { WHOLE } from '../starfieldplus/powers';
import { type Moon, placeOnOrbit, type Vec } from '../starfieldplus/universe';
import { systemKey, type Candidate } from './crash-log';
import { targetWords, type FatedEvent } from './fated';

/** One moon of a world with ground. `far`: how far off it is drawn, in its world's radii; `turn`: how fast it goes round by the rails' time. */
type Seat = { k: number; p: number; moon: Moon; far: number; out: number; turn: number };
/** One that will be: when its middle is (the galaxy's time), how long it lies on the world, how much of the sun is left at the darkest place. */
export type Foreseen = { k: number; p: number; at: number; lasts: number; left: number };
type Search = { systems: unknown; seats: Seat[]; /** Looked at as far as this moment. */ to: number; /** By what rate of the rails. */ rails: number; steady: number; found: Foreseen | null };
const SEARCHES = new WeakMap<StarState, Search>();

/** How far ahead it looks (real seconds), how many moments a picture, and what counts: a place by day with less of its sun than this. */
const AHEAD = 45 * 60, A_PICTURE = 8, COUNTS = 0.3;
/** A mark hangs there from so long before (real seconds). */
const MARKED = 30 * 60;
const FACE = { rx: 1, ry: 0, rz: 0, ux: 0, uy: -1, uz: 0, fx: 0, fy: 0, fz: 1 };
const ROUND: Vec = { x: 0, y: 0, z: 0 }, OFF: Vec = { x: 0, y: 0, z: 0 };

function seatsOf(galaxy: StarState): Seat[] {
  const size = galaxy.drawnSize;
  return galaxy.systems.flatMap((system, k) => {
    const sun = sunHere(galaxy, k);
    if (galaxy.sb.how[k] !== WHOLE || (sun !== null && sun.state !== 'shining')) return [];
    return system.planets.flatMap((planet, p) => (planet.gone === true || planet.lost === true || isBanded(planet) ? [] : planet.moons.filter((moon) => moon.lost !== true).map((moon) => {
      const out = moonsOut(planet, size);
      return { k, p, moon, out, far: ((moon.a + out) * moonScaleOf(galaxy, planet)) / (planet.radius * size), turn: Math.abs(moon.n) * (out > 0 ? slowed(moon, out) : 1) };
    })));
  });
}

/** How far a moon's shadow goes past its world's middle, in the world's radii, `time` by the rails (Infinity: it stands on the far side). */
function aside(galaxy: StarState, seat: Seat, time: number): number {
  const s = placeOnOrbit(galaxy.systems[seat.k].planets[seat.p], time, ROUND), m = placeOnOrbit(seat.moon, seat.out > 0 ? time * slowed(seat.moon, seat.out) : time, OFF);
  const [a, b] = [Math.sqrt(s.x * s.x + s.y * s.y + s.z * s.z) || 1, Math.sqrt(m.x * m.x + m.y * m.y + m.z * m.z) || 1];
  // (The sun lies from the world the other way round than the world from the sun.)
  if (s.x * m.x + s.y * m.y + s.z * m.z >= 0) return Infinity;
  const [x, y, z] = [s.y * m.z - s.z * m.y, s.z * m.x - s.x * m.z, s.x * m.y - s.y * m.x];
  return (seat.far * Math.sqrt(x * x + y * y + z * z)) / (a * b);
}

/** Looks a little farther ahead; the next one, if it has come to one. `pace`: how many seconds of the galaxy's go by in a real one. */
export function nextEclipse(galaxy: StarState, pace: number): Foreseen | NextSaid {
  const now = simTime(galaxy), rails = orbitTime(galaxy, 0, 1) - orbitTime(galaxy, 0, 0);
  let it = SEARCHES.get(galaxy);
  // (Anew for other suns, and once a changed pace has settled: by another rate of the rails every moment is another.)
  if (it === undefined || it.systems !== galaxy.systems || Math.abs(rails / it.rails - 1) > 0.02) {
    SEARCHES.set(galaxy, (it = { systems: galaxy.systems, seats: seatsOf(galaxy), to: now, rails, steady: 0, found: null }));
    return 'looking';
  }
  if ((it.steady += 1) < 30) return 'looking';
  if (it.seats.length === 0) return 'none';
  const real = Math.max(1e-9, Math.abs(pace));
  const over = (s: Seat): number => 2.5 / (s.turn * s.far * rails);
  const quickest = Math.min(...it.seats.map(over));
  if (followed(Math.max(...it.seats.map(over)) / real) <= 0) return 'quick';
  if (it.found !== null && now > it.found.at + it.found.lasts / 2) it.found = null;
  if (it.found !== null) return it.found;
  it.to = Math.max(it.to, now);
  const step = quickest / 5;
  for (let n = 0; n < A_PICTURE && it.found === null; n += 1) {
    if (it.to - now > AHEAD * real) return 'none';
    const time = orbitTime(galaxy, 0, it.to - now);
    for (const seat of it.seats) {
      if (aside(galaxy, seat, time) > 1.1) continue;
      // (Its middle: by small steps while it lies on the world, the place with the least of its sun.)
      const lasts = over(seat);
      let best: Foreseen | null = null;
      for (let i = -2; i <= 12; i += 1) {
        const at = it.to + (i / 12) * lasts, e = eclipseOf(galaxy, seat.k, seat.p, galaxy.drawnSize, FACE, real, at - now);
        if (e === undefined) continue;
        const d = darkestOf(e);
        if (d.day > 0.5 && d.left < (best?.left ?? COUNTS)) best = { k: seat.k, p: seat.p, at, lasts, left: d.left };
      }
      if (best !== null && (it.found === null || best.at < it.found.at)) it.found = best;
    }
    it.to += step;
  }
  return it.found ?? 'looking';
}

const KEY = 'fated:eclipse:';
/** What its mark says (`FatedWords`). */
export type EclipseMark = { candidate: Candidate; what: string; left: number };
let saidAt = 0;
/** The next one as a mark on the map, and handed on to the corner; null: there is none to hang. `real`: the page's clock (ms). */
export function eclipseMark(galaxy: StarState, now: number, pace: number, real: number): EclipseMark | null {
  const next = nextEclipse(galaxy, pace), one = typeof next === 'string' || 'name' in next ? null : next;
  const left = one === null ? 0 : (one.at - now) / Math.max(1e-9, Math.abs(pace)), name = one === null ? '' : targetWords({ system: one.k, planet: one.p } as FatedEvent, galaxy.systems);
  if (real - saidAt > 1000 || real < saidAt) [saidAt, ECLIPSE.next] = [real, one === null ? (next as NextSaid) : { name, left, whole: one.left < 0.001 }];
  if (one === null || left > MARKED) return null;
  const system = galaxy.systems[one.k], at = placeOnOrbit(system.planets[one.p], orbitTime(galaxy, one.k), ROUND), off = galaxy.sb.off, key = `${KEY}${one.k}:${one.p}:${Math.round(one.at)}`, whole = one.left < 0.001;
  return {
    what: `${left > 0 ? '' : 'NOW: '}A MOON ${whole ? 'HIDES' : 'COVERS PART OF'} THE SUN OF ${name}`,
    left: Math.max(0, left),
    candidate: { key, soon: true, weight: 0.95, x: system.x + off[one.k * 3] + at.x, y: system.y + off[one.k * 3 + 1] + at.y, z: system.z + off[one.k * 3 + 2] + at.z, system: one.k, who: [key, systemKey(one.k)], made: [], t: now + Math.max(0, left), words: ['FATED', name], fast: false, outcome: 'merged', n: 0 },
  };
}
/** The world a pressed mark of one is on (null: it is no eclipse's). */
export function eclipseWorld(key: string): { k: number; p: number } | null {
  if (!key.startsWith(KEY)) return null;
  const [k, p] = key.slice(KEY.length).split(':').map(Number);
  return { k, p };
}
