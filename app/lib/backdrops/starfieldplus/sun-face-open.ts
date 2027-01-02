import type { EngineEnv } from '../engine';
import type { Values } from '../knobs';
import { galaxySeed } from '../cyclical/galaxies';
import { dive, galaxyValues, type OmegaState } from '../cyclical/dive';
import { surveyEngine } from '../cyclical/survey';
import { goTo } from './sim';
import type { SunPlace } from './sun-face-switch';
import { sunHere } from './sun-now';
import { sunOver } from './step-ground';

/**
 * SUNS UP CLOSE, an address that opens at a sun (`?faces=young`, `SUN_PLACES`): the sky just made is gone into its galaxy and to that sun, or down to the ground of a world of it with the sun before one. All at once, in the
 * picture the page opens with; from there on it is the reader's own flight. A galaxy that this DETAIL does not have: the page opens as ever.
 */
export function openAtSun(state: OmegaState, place: SunPlace, values: Values, env: EngineEnv): boolean {
  const { cosmos } = state, { matter } = cosmos.cycle;
  let dot = -1;
  for (let i = 0; i < matter.n && dot < 0; i += 1) if (cosmos.rails.matterIn[i] !== 1 && galaxySeed(cosmos.u, cosmos.n, matter, i) === place.seed) dot = i;
  if (dot < 0) return false;
  const step = (): void => surveyEngine.step(state, values, { ...env, still: true });
  dive(state, dot, values, { ...env, still: true });
  for (let k = 0; k < 600 && (state.rung !== 'galaxy' || sunHere(state.galaxy!, place.sun) === null); k += 1) step();
  const { galaxy } = state;
  if (state.rung !== 'galaxy' || galaxy === null || galaxy.systems[place.sun] === undefined) return false;
  goTo(galaxy, place.sun, galaxyValues(state, values), place.world);
  const near = (): void => void (galaxy.visit !== null && Object.assign(galaxy.visit, { arrive: 1, zoom: place.zoom, shown: place.zoom, ...(place.world < 0 ? { pitch: -0.32 } : {}) }));
  for (let k = 0; k < 400 && (k < 40 || (place.world >= 0 && galaxy.visit?.terrain == null)); k += 1) {
    near();
    step();
  }
  const ground = galaxy.visit?.terrain;
  if (place.world < 0 || ground == null) return true;
  // Stood on it where the sun is coming up, `up` degrees over the horizon, looking its way: as the world turns it climbs through the view. (Which way it goes over this ground: seen over a little while. One that stands: any side will do.)
  const was = unit(sunOver(galaxy, ground));
  for (let k = 0; k < 20; k += 1) {
    near();
    step();
  }
  const sun = unit(sunOver(galaxy, ground)), goes = sun.map((v, c) => v - was[c]), moves = Math.hypot(...goes) > 1e-5;
  const side = unit(moves ? goes : cross(sun, Math.abs(sun[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), up = (place.up * Math.PI) / 180;
  const at = [0, 1, 2].map((c) => sun[c] * Math.sin(up) + side[c] * Math.cos(up)), facing = sun[0] * at[0] + sun[1] * at[1] + sun[2] * at[2], ahead = unit(at.map((v, c) => sun[c] - facing * v));
  const { c } = ground;
  for (const [pose, to] of [[c.g, at], [c.gAim, at], [c.t, ahead], [c.tAim, ahead]] as const) pose.set(to);
  c.gVel.fill(0);
  c.tVel.fill(0);
  c.lh = c.lhAim = Math.log(c.floor * 1.5);
  c.user = c.userAim = place.tilt;
  c.lhVel = c.userVel = 0;
  ground.sun = null;
  return true;
}
type Three = readonly [number, number, number];
const unit = (v: readonly number[]): Three => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: Three, b: Three): Three => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
