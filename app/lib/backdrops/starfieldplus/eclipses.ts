/**
 * A TRUE ECLIPSE, WHO STANDS BEFORE WHOM: a world's suns as they stand in its sky in this picture, and before each of them its moons, the other worlds and the other suns, all where the drawing has them (`stretched`), so that
 * what hides a sun on the screen is what darkens the land. Always at their true distances (`atFull`): a system seen from far is drawn fifty times too narrow and opens as one comes in, and in that crowd everything stood before everything. What an eclipse then looks like: `terrain/eclipse.ts`. Nothing is foretold here and nothing is kept.
 */
import { litShare } from './closeup';
import { lightOfSun } from './beacons';
import { kelvinOf } from '../cyclical/variety';
import { companionsOf } from './draw-lists';
import { type Ball, type Eclipse, type Faced, falls, followed } from './terrain/eclipse';
import { sunRadiusOf } from './powers';
import { sunHere } from './sun-now';
import { type StarState, orbitTime } from './state';
import { type Camera, type Vec, placeOnOrbit } from './universe';
import { IN_FRAME, NO_MOON, moonsOut, slowed, stretched } from './whereabouts';

type Facing = Pick<Camera, 'rx' | 'ry' | 'rz' | 'ux' | 'uy' | 'uz' | 'fx' | 'fy' | 'fz'>;
const AT: Vec = { x: 0, y: 0, z: 0 }, NOWHERE: Vec = { x: 0, y: 0, z: 0 };

/** The suns of world `p` of system `k` and what stands before them, in `face` and the world's own radii; undefined where no shadow falls on it. `pace`: how many seconds of the sky's time go by in a real one; `ahead`: so many of them on. */
export function eclipseOf(state: StarState, k: number, p: number, size: number, face: Facing, pace: number, ahead = 0): Eclipse | undefined {
  // (Asked in the system's own ruler, whichever the camera is in: in the galaxy's its places are ten thousand times smaller and its bodies as large.)
  const was = IN_FRAME.on;
  IN_FRAME.on = true;
  try {
    return standing(state, k, p, size, face, pace, ahead);
  } finally {
    IN_FRAME.on = was;
  }
}
function standing(state: StarState, k: number, p: number, size: number, face: Facing, pace: number, ahead: number): Eclipse | undefined {
  const system = state.systems[k], planet = system?.planets[p];
  if (planet === undefined) return undefined;
  const time = orbitTime(state, k, ahead), own = { ...placeOnOrbit(planet, time, AT) }, home = { ...stretched(state, system, planet, 0, 0, 0, own, NO_MOON, AT, true) }, unit = 1 / (planet.radius * size);
  // (How fast a rail goes round, in real seconds: by that, how long its shadow takes to go over the world.)
  const real = Math.abs(pace * (orbitTime(state, k, ahead + 1) - time));
  const passes = (ball: Ball, n: number): Ball => ({ ...ball, seen: followed((2 + 2 * ball.r) / Math.max(1e-9, Math.abs(n) * real * Math.hypot(ball.x, ball.y, ball.z))) });
  const seen = (at: Vec, r: number): Ball => {
    const [x, y, z] = [(at.x - home.x) * unit, (at.y - home.y) * unit, (at.z - home.z) * unit];
    return { x: x * face.rx + y * face.ry + z * face.rz, y: -(x * face.ux + y * face.uy + z * face.uz), z: x * face.fx + y * face.fy + z * face.fz, r: r * unit };
  };
  const out = state.features.omega ? moonsOut(planet, size) : 0, before: Ball[] = [];
  for (const moon of planet.moons) {
    if (moon.lost === true) continue;
    const hung = { ...placeOnOrbit(moon, out > 0 ? time * slowed(moon, out) : time, AT) };
    if (out > 0) for (const way of ['x', 'y', 'z'] as const) hung[way] *= 1 + out / moon.a;
    before.push(passes(seen(stretched(state, system, planet, 0, 0, 0, own, hung, AT, true), moon.radius * size), moon.n * (out > 0 ? slowed(moon, out) : 1)));
  }
  system.planets.forEach((other, n) => {
    if (n === p || other.lost === true || other.gone === true) return;
    const at = { ...placeOnOrbit(other, time, AT) };
    before.push(passes(seen(stretched(state, system, other, 0, 0, 0, at, NO_MOON, AT, true), other.radius * size), Math.abs(other.n - planet.n)));
  });
  // (Each sun as wide as it is drawn: swollen in its age, a dwarf small.)
  const lived = sunHere(state, k), first = seen(NOWHERE, (lived?.state === 'ember' ? system.radius : sunRadiusOf(state.sb, system, k)) * (lived?.size ?? 1) * size);
  const pair = companionsOf(system) ?? [], from = (at: Vec): number => Math.max(1e-9, (at.x - own.x) ** 2 + (at.y - own.y) ** 2 + (at.z - own.z) ** 2);
  const suns = [{ n: planet.n, ball: first, light: lightOfSun(system.radius, kelvinOf(system.heat)) / from(NOWHERE) }, ...pair.map((comp) => {
    const at = { ...placeOnOrbit(comp.orbit, time, AT) };
    return { n: comp.orbit.n, ball: seen(stretched(state, system, null, 0, 0, 0, at, NO_MOON, AT, true), comp.radius * (comp.shows ?? 1) * size), light: (lightOfSun(comp.radius, kelvinOf(comp.heat)) / from(at)) * (comp.shows ?? 1) ** 4 };
  })];
  const most = Math.max(...suns.map((s) => s.light));
  return falls(suns.map((s, n): Faced => ({ ...s.ball, share: litShare(s.light / most), before: [...before, ...suns.filter((_, m) => m !== n).map((o) => ({ ...passes(o.ball, o.n), glows: true }))] })));
}
