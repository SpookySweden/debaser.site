/**
 * THE POSTS (docs/lanes/the-posts/BRIEF.md): where there is something to choose, a POST: come to rest there and its map comes by itself; between posts a WAY, where things pass on every side and there is nothing to read.
 * Here: the one switch, where the post outside a galaxy is, how one goes down from it through the galaxy's disc (WAY A), and how much of that is drawn by which hand. All of it by how far off one is and by nothing else,
 * so the same rolls out show the same pictures as the same rolls in. What the way looks like: `posts-haze.ts`; the map: `../cyclical/post-map.ts`.
 */
import { ARMS } from './arms';
import { HEARTH } from './hearth';
import type { StarState, Visit } from './state';
import type { Vec } from './universe';

/** The one switch. Off: every picture is as it was, dot for dot. (Nor does it do anything without HEARTH, whose galaxy it is.) */
export const POSTS = { on: false as boolean };

/** THE GALAXY'S MAP's own one switch (docs/lanes/galaxy-map/BRIEF.md): that lane's, as is `POST`. `?galaxymap=1` turns it on for one tab (`PostNames.tsx`). */
export const GALAXY_MAP = { on: false as boolean };

/** How far off its middle one stands there, in the galaxy's radii: some 150,000 light-years of a galaxy 100,000 wide are in the picture, all of its disc; one that is round, or no shape at all, is seen whole from farther. And how far to either side of it is still the post's (two rolls and a half), but over a spiral never nearer than `least`: there one is on the way into its disc. */
export const POST = { at: 1.62, least: 1.5, round: 2.3, rolls: 2.5, step: 1.25 };

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t: number): number => t * t * (3 - 2 * t);
/** 0 at `a`, 1 at `b`, by how many times as far: each roll of the wheel is as great a step. */
const evenly = (a: number, b: number, v: number): number => ease(clamp01(Math.log(Math.max(1e-9, v) / a) / Math.log(b / a)));

/**
 * THE LOWER PATH. Between so far off what one goes to and so far (`in`, in radii; `out` at the near end) the view leaves the road's own slant and goes by `high`: how high over the middle of the disc it stands from
 * how far off. (`from`: and none of it while one still stands so far off the galaxy's middle, however near what one points at is: that is the post, and seen from its own slant.) Down through the gas between two arms, a hundredth of a radius over the middle at the lowest, the horizon level with the eye; then up again by a little, where one arrives.
 */
export const PATH = { from: [1.5, 1.08], in: [1.34, 0.52], out: [0.085, 0.19], high: [[1.3, 0.3], [0.8, 0.125], [0.5, 0.045], [0.38, 0.0165], [0.31, 0.01], [0.26, 0.0125], [0.2, 0.024], [0.13, 0.03], [0.08, 0.026]] } as const;
/** ...with GALAXY ARMS: down between the arms; up a little over the neighbourhood, where one chooses; level again on the way to the one sun. Held on to till one is some twenty light-years from it. */
const PATH_ARMS = { from: [1.5, 0.8], in: PATH.in, out: [0.0004, 0.0012], high: [...PATH.high.slice(0, 7), [0.13, 0.026], [0.07, 0.016], [0.035, 0.007], [0.016, 0.0026], [0.006, 0.0008], [0.002, 0.0002], [0.0004, 0.00003]] } as const;
const path = () => (ARMS.on ? PATH_ARMS : PATH);
/** How much of the way is the lower path's, from so far off: 0 at the post and beside a sun. */
export const lowShare = (away: number, far = 0): number => evenly(path().in[0], path().in[1], away) * evenly(path().out[0], path().out[1], away) * evenly(path().from[0], path().from[1], far);
/** How far off the galaxy's middle one would stand on the road's own slant: `to` what is followed, all in radii. */
const farOff = (to: Vec, r: number, yaw: number, own: number, away: number): number => Math.hypot(to.x / r - Math.sin(yaw) * Math.cos(own) * away, to.y / r - Math.sin(own) * away, to.z / r - Math.cos(yaw) * Math.cos(own) * away);
/** How high it stands then. */
export function highAt(away: number): number {
  const { high } = path();
  const v = Math.log(away);
  if (away >= high[0][0]) return high[0][1];
  for (let n = 1; n < high.length; n += 1) {
    const [a, b] = [high[n - 1], high[n]];
    if (away < b[0]) continue;
    const t = (Math.log(a[0]) - v) / Math.log(a[0] / b[0]);
    // (Through the places with an even slope on both sides of each: no corner in the way.)
    const slope = (k: number): number => {
      const [p, q] = [high[Math.max(0, k - 1)], high[Math.min(high.length - 1, k + 1)]];
      const own = high[k][1];
      return (p[1] - own) * (own - q[1]) <= 0 ? 0 : (q[1] - p[1]) / Math.log(p[0] / q[0]);
    };
    const long = Math.log(a[0] / b[0]);
    const [t2, t3] = [t * t, t * t * t];
    return a[1] * (2 * t3 - 3 * t2 + 1) + b[1] * (3 * t2 - 2 * t3) + long * (slope(n - 1) * (t3 - 2 * t2 + t) + slope(n) * (t3 - t2));
  }
  return high[high.length - 1][1];
}
/** The slant (radians, under nothing: looking down) that stands so high over the disc's middle from `away` off a thing `y` over it; `side`: -1 from above. All in radii. With GALAXY ARMS the thing's own height counts less the nearer it is, all of it from 45,000 light-years out, none from 5,000 in: or at a sun far under the disc one looks steeply down, and the whole galaxy is over the picture's upper edge. */
const slantTo = (away: number, y: number, side: number): number => Math.asin(Math.max(-0.95, Math.min(0.95, (y * (ARMS.on ? evenly(0.1, 0.9, away) : 1) + side * highAt(away)) / away)));

/**
 * What a visit remembers of its way down (`Visit.low`): the slant it had as it began (`own`; what a hand has turned since is added), and, when something else is followed from the same place, how far off the way that
 * place was (`slip`, at `at` and with so much of the way `share`), given back over the next three rolls: choosing never moves the camera.
 */
export type Low = { own: number; slip: number; at: number; share: number; /** Taken up from across the galaxy: its slip does not go by the share. */ across?: boolean; /** How much of the way is the lower path's now. */ now?: number; /** What was followed before, all it had, and from how near (radii) it was let go for this one: the way out takes it up again there. */ was?: { readonly visit: Partial<Visit>; readonly away: number; readonly yaw: number; readonly pitch: number } };
const GIVEN = Math.log(1.25 ** 3);
/** With less of the lower path than this where one takes a thing up, it was taken up from across the galaxy. */
const ACROSS = 0.2;
const slipLeft = (low: Low, away: number): boolean => low.across === true && low.slip !== 0 && Math.abs(Math.log(away / low.at)) < GIVEN;
const slipNow = (low: Low, away: number, share: number): number => (low.slip === 0 ? 0 : low.slip * (1 - ease(clamp01(Math.abs(Math.log(away / low.at)) / GIVEN))) * (low.across === true ? 1 : Math.min(1, share / Math.max(1e-6, low.share))));

/** Whether the view of a visit does not turn by itself: anywhere the galaxy is seen from outside its suns' own systems. */
export const standsStill = (state: StarState, visit: Visit): boolean => POSTS.on && HEARTH.on && state.features.omega && state.portrait !== null && visit.planet < 0 && (state.outer.p > 0 || visit.low !== undefined);
/** The memory of a way begun where so much of it (`share`) is the lower path's already. */
const begun = (own: number, away: number, y: number, share: number): Low => ({ own, slip: -share * (slantTo(away, y, own > 0 ? 1 : -1) - own), at: away, share });
/** Whether this galaxy has the way: a spiral, in OMEGA, seen from outside or among its arms. */
export const hasWay = (state: StarState): boolean => POSTS.on && HEARTH.on && state.features.omega && !state.rushing && state.portrait !== null && (state.portrait.field as { readonly kind?: string } | undefined)?.kind === 'spiral';
/** ...and whether the view goes the LOWER PATH: a spiral, and with GALAXY ARMS a small galaxy as well (its picture stays its own, `hasWay` is the drawing's). From the road's own slant one looked 76 degrees down on it to the last, a thin scatter with black under it. */
const isSmall = (state: StarState): boolean => ARMS.on && POSTS.on && HEARTH.on && state.features.omega && !state.rushing && (state.portrait?.field as { readonly kind?: string } | undefined)?.kind === 'dwarf';
const hasPath = (state: StarState): boolean => hasWay(state) || isSmall(state);
/** So near a sun of a small galaxy (its radii) the path is done, and the slant one has come down to is the view's own from there on: given back to the road's, one tipped over to 78 degrees before the sun. */
const SMALL_ENDS = 0.002;
/** ...and it begins from farther off than a spiral's, for it comes down from a steeper slant: 70 degrees over eight rolls, or each turned the view by 25. */
const SMALL_IN = [2.6, 0.4] as const;
/** How much of the way is the lower path's: in a small galaxy, which has no disc and no post before it, by how far off one is alone. */
const shareOf = (state: StarState, away: number, far: number): number => (!isSmall(state) ? lowShare(away, far) : away < SMALL_ENDS ? 0 : evenly(SMALL_IN[0], SMALL_IN[1], away));
/**
 * AT THE END OF IT THE NEAR WAYS BRING THE VIEW LEVEL, for their band to stand behind the sun. In a galaxy with this way that too goes by how far off one is and by nothing else, from a long roll (`long-roll.ts`) within where
 * the lower path ends over three more, or the way out through the disc would not be the way in: so much of it is done `away` (radii) off.
 */
export const levelledAt = (away: number): number => evenly(path().out[0] / 1.6, path().out[0] / 1.6 ** 4, away);
/** The slant at the start of that, for a view that stands `pitch` now and is to end at `level`; null: it is begun too far along it, and goes by its rolls as it did. */
export function steepOf(state: StarState, pitch: number, level: number, away: number): number | null {
  const done = levelledAt(away);
  return !hasWay(state) || done > 0.5 ? null : (pitch - level * done) / (1 - done);
}
/** The slant a visit is drawn at: `own`, the road's, brought down to the way. `away`, `to`: how far off what is followed is, and where, in the galaxy's own numbers. */
export function wayDown(state: StarState, visit: Visit, own: number, away: number, to: Vec): number {
  if (!hasPath(state) || visit.planet >= 0 || state.portrait === null) return own;
  const r = state.portrait.radius;
  const y = to.y;
  const share = shareOf(state, away / r, farOff(to, r, visit.yaw, own, away / r));
  if (share <= 0 && visit.low !== undefined && isSmall(state) && away / r < SMALL_ENDS) {
    // (What it is drawn at, a hair before the end of the path: that is its own now.)
    const at = SMALL_ENDS, was = visit.low;
    visit.steepWas = visit.pitch;
    visit.pitch += slantTo(at, y / r, was.own > 0 ? 1 : -1) - was.own + slipNow(was, at, 1);
    delete visit.low;
    return own + slantTo(at, y / r, was.own > 0 ? 1 : -1) - was.own + slipNow(was, at, 1);
  }
  if (share <= 0 && !(visit.low !== undefined && (slipLeft(visit.low, away / r) || visit.low.was !== undefined))) {
    delete visit.low;
    return own;
  }
  // (Begun in the middle of the way, beside a sun say: from the slant it has there, and over to the way's within three rolls.)
  if (visit.low === undefined && visit.steepWas !== undefined && isSmall(state)) {
    // (Out again: the slant it came in with is its own once more, and what it is drawn at now is given over to the path within three rolls.)
    const back = own + visit.steepWas - visit.pitch, side = back > 0 ? 1 : -1;
    visit.pitch = visit.steepWas;
    delete visit.steepWas;
    visit.low = { own: back, slip: own - (back + share * (slantTo(away / r, y / r, side) - back)), at: away / r, share, now: share };
    return own;
  }
  const low = (visit.low ??= begun(own, away / r, y / r, share));
  low.now = share;
  return own + share * (slantTo(away / r, y / r, low.own > 0 ? 1 : -1) - low.own) + slipNow(low, away / r, share);
}
/**
 * Something else is followed, from just where the camera is: `was` the slant and the memory before, `now` the slant the camera has to the new thing. Gives the visit's own slant from here on (as it was: the way out is
 * the way one came) and what is remembered.
 */
export function wayKept(state: StarState, visit: Visit, was: { readonly pitch: number; readonly low?: Low }, now: number, away: number, to: Vec): void {
  if (!hasPath(state) || state.portrait === null) return;
  const r = state.portrait.radius;
  const y = to.y;
  const share = shareOf(state, away / r, farOff(to, r, visit.yaw, was.pitch, away / r));
  if (was.low === undefined && share <= 0) {
    delete visit.low;
    return;
  }
  if (was.low === undefined) {
    visit.low = begun(now, away / r, y / r, share);
    return;
  }
  const drawn = was.pitch + share * (slantTo(away / r, y / r, was.low.own > 0 ? 1 : -1) - was.low.own);
  visit.pitch = was.pitch;
  // (Let go for one far across the galaxy, from low in the disc: that one's own way is not the lower path at all (`share` 0), but the road's slant is still what it was. Kept as it lay just then, one came out of the galaxy flat
  // in its plane, past its rim, and saw black. So it is given back like any other, over three rolls, whatever the share: `across`.)
  visit.low = { own: was.low.own, slip: now - drawn, at: away / r, share, ...(share < ACROSS ? { across: true } : {}) };
}
/** What a visit has of what it follows, to be taken up again (`wayBack`). */
const KEPT = ['system', 'spot', 'heart', 'yaw', 'pitch', 'twist', 'off', 'trail', 'turned', 'low', 'held'] as const;
export const followedNow = (visit: Visit): Partial<Visit> => Object.fromEntries(KEPT.map((k) => [k, visit[k]]));
/** Something else has just been followed on the way: what was before is kept with it, and how far off the new one is (the galaxy's own numbers). */
export function wayFrom(state: StarState, visit: Visit, before: Partial<Visit>, wasZoom: { shown: number; zoom: number }, away: number): void {
  if (visit.low === undefined || state.portrait === null) return;
  visit.low.was = { visit: { ...before, ...wasZoom }, away: away / state.portrait.radius, yaw: visit.yaw, pitch: visit.pitch };
}
/**
 * THE WAY OUT IS THE WAY IN: rolled out past where one thing was let go for another, the one before is taken up again, from the same place, so the galaxy is left as it was come into. (Not when a hand has turned the
 * view since: then it is left from there.) `away`: how far off what is followed is now. Gives how many times as far as then: the zoom is to be so much past what it had.
 */
export function wayBack(state: StarState, visit: Visit, away: number): number | null {
  const was = visit.low?.was;
  if (was === undefined || state.portrait === null || !(visit.zoom >= visit.shown) || visit.arrive < 1) return null;
  const by = away / state.portrait.radius / was.away;
  if (by < 1) return null;
  if (Math.abs(visit.yaw - was.yaw) > 1e-6 || Math.abs(visit.pitch - was.pitch) > 1e-6) {
    delete (visit.low as Low).was;
    return null;
  }
  const [zoom, shown] = [visit.zoom, visit.shown];
  for (const k of KEPT) if (was.visit[k] === undefined) delete visit[k];
  Object.assign(visit, was.visit);
  visit.shown = (was.visit.shown ?? shown) * by;
  visit.zoom = (visit.shown * zoom) / shown;
  // (The rolls out are the rolls in: a whole number of them from where the other was let go; what a sun nearer or farther than the place made of one is a hair.)
  const from = was.visit.zoom ?? visit.zoom;
  const rolls = Math.round(Math.log(visit.zoom / from) / Math.log(POST.step));
  if (Math.abs(Math.log(visit.zoom / from) / Math.log(POST.step) - rolls) < 0.3) visit.zoom = from * POST.step ** rolls;
  return by;
}

/**
 * WHOSE HAND DRAWS IT (NATURAL, a lit spiral): `whole`: how much of the galaxy is drawn as one, by the flat disc and the march together (the rest is today's body and clouds, near a sun); `deep`: how much of that is the
 * march's: by how near the gas is, or by how flat one looks along the disc, where a flat sheet is no galaxy any more.
 */
export const HAND = { near: [0.4, 0.24], flat: [12, 9], leaves: [0.075, 0.15], heart: [0.12, 0.2] } as const;
/** GALAXY ARMS: how much of its clouds are there, by how near the gas is: they come up over two or three rolls, over the flat disc already, or the light would fall by two fifths in the one roll in which the march comes. */
export function cloudsNow(camera: { readonly x: number; readonly y: number; readonly z: number }, r: number): number {
  // (And wherever the march is: seen flat from outside it was a violet blur without one.)
  return Math.max(deepNow(camera, r), evenly(CLOUDS_COME[0], CLOUDS_COME[1], Math.hypot(Math.max(0, Math.hypot(camera.x, camera.z) / r - 1), camera.y / r)));
}
const CLOUDS_COME = [1, 0.24] as const;
/** ...with GALAXY ARMS the galaxy is seen whole till 2,500 light-years from a sun and is gone by 60; the near ways' band comes by as much, half and half at some 700. (Never on without the near ways: there is nothing after it then.) */
/** (...and the march comes in the flat disc's place over three rolls and more, not in one: in that one a galaxy turned into another.) */
const HAND_ARMS = { near: [0.68, 0.2], flat: [9.5, 5] } as const;
const LEAVES_ARMS = [0.0012, 0.05] as const;
/** It goes by shares and not by steps (`goesArms`): so many times brighter than the band is it as it begins. Going evenly it lost as much light in the last rolls, where little was left, as in the first, and each of those brings one 1.6 times nearer: half the light went in one roll. */
const BRIGHTER = 3;
const goesArms = (part: number): number => (BRIGHTER ** part - 1) / (BRIGHTER - 1);
/** (...and past the heart: its glow is small from among the arms, so the march need not go for it but right beside it. Gone at 0.2, a ride that passed it lost four fifths of the light.) */
const HEART_ARMS = [0.025, 0.06] as const;
export function deepNow(camera: { readonly x: number; readonly y: number; readonly z: number }, r: number): number {
  const [rho, high] = [Math.hypot(camera.x, camera.z) / r, Math.abs(camera.y) / r];
  const near = Math.hypot(Math.max(0, rho - 1), high);
  const steep = (Math.asin(high / Math.max(1e-6, Math.hypot(rho, high))) * 180) / Math.PI;
  const { near: by, flat } = ARMS.on ? HAND_ARMS : HAND;
  return Math.max(evenly(by[0], by[1], near), ease(clamp01((steep - flat[0]) / (flat[1] - flat[0]))));
}
/** ...`away`: how far off what is followed is, in radii (none followed: undefined), `wave`: how far the view has risen out of the galaxy; `middle`: how far off the galaxy's middle one is: near it its crowd of suns is round one, and its light alone would be a glare. */
export const wholeNow = (away: number | undefined, wave: number, middle: number): number => (away === undefined ? ease(clamp01(wave / 0.3)) : ARMS.on ? goesArms(evenly(LEAVES_ARMS[0], LEAVES_ARMS[1], away)) : evenly(HAND.leaves[0], HAND.leaves[1], away)) * evenly((ARMS.on ? HEART_ARMS : HAND.heart)[0], (ARMS.on ? HEART_ARMS : HAND.heart)[1], middle);

