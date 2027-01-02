import { pixel, type Engine, type EngineEnv, type Palette, type Reading } from '../engine';
import { EVEN_WHEEL, glide, glideSeen, wheelHeard, wheelStep } from '../even-wheel';
import type { Values } from '../knobs';
import { makeCut, type CutMap } from './block-cut';
import { omegaDoor } from './block-door';
import { WIDTH, widthAt } from './cosmology';
import { mapSpread } from './drawing-out';
import { shownScale } from './darkmatter';
import { darkAt } from './drawing-in';
import { ONE_CENTRE } from './ending-switch';
import type { OmegaState } from './dive';
import { trueRails } from './drawing-out';
import { advance, constantsOf, H, movesAt, W } from './rails';
import { bandAt, CENTRES, lastOf, ONE, oneDarkOf } from './one-dark';
import { chartAgain, charted, fitBox, letGalaxyGo, SURVEY_ACTION, webInstead } from './survey';
import { askBody, endBody, newBodies, type Bodies } from './whole-body';
import { BODY, type Points } from './whole-points';
import { ballOf, type Ball } from './whole-dark';
import type { GrainAsk } from './whole-grains';
import { drawnByCard, endDrawer, newDrawer, type Drawer } from './whole-drawer';
import { fogAt, layFog } from './whole-fog';
import { HAND } from './whole-hand';
import { usedTo } from './whole-ink';
import { gainAt } from './whole-laws';
import { sliceRound } from './whole-near';
import { laidOn, newPicture, sheetOf, type Picture, type Sheet } from './whole-paint';
import { eyeOn, fullOf, outward, pickAt, placeAt, ROAD, toward, type Place, type Road } from './whole-road';
import { ease, farOf, VIEW, type Chart, type Eye, type Free } from './whole-view';
import { WHOLE, WHOLE_ACROSS, WHOLE_CARD, WHOLE_LATE, WHOLE_ON, WHOLE_OUT, WHOLE_TOLD, WHOLE_WAITS } from './whole-words';

/**
 * THE WHOLE ROAD (`whole-words.ts`): OMEGA with a way on past the whole map. The chart (`survey.ts`) stands beneath it all the while, untouched. One roll out more, and the slice the map is opens into the thickness it was cut from: the same places, seen by the
 * same eye. Out of that one comes to all of it, hanging in the dark, which the hand turns; and from there the wheel goes in to whatever the pointer is on (`whole-road.ts`), anywhere, and never back to the flat map. W or ESC take one to that.
 * At the map itself this is OMEGA as it was: its picture, its hand, its words.
 *
 * Who draws it: the graphics card, where there is one (`whole-drawer.ts`); else the processor (`whole-paint.ts`), which has points enough for the far half of the road alone.
 */
const PACE = {
  /** The chart is drawn anew for the way out at most once in so many pictures. */
  chart: 20,
  /** The most a step may go (without EVEN WHEEL: how soon, and how fast). */
  most: 0.05, soft: 0.09,
  /** Steps for the whole way home by W; how a turn let go of glides on, and how fast at most. */
  home: 66, glide: 0.94, spin: 0.05,
  /** The slice has opened to all of it by so many times the map's width. Till there one may roll back to the map; from there on one is on the road. */
  opens: Math.log(1.9),
  /** The processor's points are enough to go in so far (map widths across the window). */
  nearest: 1 / 2,
  /** At the road's near end a map of the place takes over, and gives back (`whole-near.ts`): so many galaxies at most, over so many steps; and back on the road once one is so much farther out again than where it began. */
  near: 17_500, over: 36, back: 0.85,
  /** What the pointer is on is looked for anew once it has moved so many cells, or one has come so much nearer. */
  aside: 3, nearer: 0.6,
  /** THE IRIS: as one comes nearer the eye gets used to the dark (`usedTo`), whatever it looks at; before something so bright that more than `glare` of the picture is burnt out it closes, and opens again under half of that: so many doublings a step, at most so many. */
  glare: 0.025, closes: 0.06, closed: 7,
  /** Steps the body takes to come up once it is here. */
  comes: 40,
  /** Steps at the map after which what was made is let go of. */
  rests: 7200,
};
/** The growth in a file against the map's own (as the true map's tables have it: `true-map.ts`). */
const GROWS = 2;
/**
 * ONE MAY STAND OUTSIDE THROUGH A WHOLE CYCLE. The body of matter is asked for from `web` on, as its fog begins to clear (`whole-fog.ts`), until nothing is left: by `gone`, over the last of it, where no one dark has taken it all in (`?ending=1`). After that it is
 * black, then the crunch and the next opening are the map's own picture again. (Minutes of the hour.)
 */
export const SEEN = { web: 4.6, fades: 49.5, gone: 51 };

/** INTO ONE GALAXY: the universe stepped aside for a map of its own about the place, in the plane the eye looked at it; the web runs on that, and goes into what is pointed at, as ever. `base`: the middle of that map, and how it was seen; `shown`: 0 the road, 1 the web. */
type Visit = { cut: CutMap; first: Pick<OmegaState['cosmos'], 'cycle' | 'rails'>; base: Road; zoom: number; chart: { x: number; y: number }; shown: number; to: 0 | 1; sheet: Sheet | null };
type Out = {
  bodies: Bodies;
  drawer: Drawer | null;
  /** How far the iris is closed: doublings less of light. */
  iris: number;
  /** Where one is on the road, in the map's own places (from its middle); null: at the map. */
  road: Road | null;
  /** The place one set out from. */
  from: Place;
  /** How far the map's slice has opened, 0 to 1; at 1 one is on the road, and the map's picture is gone. How much of its first slant it has by now. */
  open: number;
  lean: number;
  /** Where the rolls send it (the logarithm of the width across the window); how fast it goes. */
  to: number;
  goes: number;
  /** The place one goes in to; and the cell and the width it was looked for from. */
  goal: { place: Place; x: number; y: number; wide: number } | null;
  home: { from: Road; open: number; at: number; steps: number } | null;
  visit: Visit | null;
  spin: { turn: number; tip: number } | null;
  hand: { x: number; y: number } | null;
  come: number;
  rests: number;
  sheet: Sheet | null;
  sheetAge: number;
  /** The map's own picture, for the fog to wear. */
  skin: Uint32Array;
  picture: Picture;
  /** What the last picture showed. */
  of: string;
};
const OUTS = new WeakMap<OmegaState, Out>();
const newOut = (): Out => ({ bodies: newBodies(), drawer: null, iris: 0, road: null, from: [0, 0, 0], open: 0, lean: 0, to: 0, goes: 0, goal: null, home: null, visit: null, spin: null, hand: null, come: 0, rests: 0, sheet: null, sheetAge: 0, skin: new Uint32Array(0), picture: newPicture(), of: '' });
/** For the checks. */
export const outOf = (state: OmegaState): Out | undefined => OUTS.get(state);
const minuteOf = (state: OmegaState): number => state.cosmos.rails.f * 60;
const inHour = (minute: number): boolean => minute >= SEEN.web && minute < SEEN.gone;
/** The matter of this universe, in whichever form it is here. */
const matterNow = ({ bodies: { here, cloth } }: Out, n: number): { off: readonly [number, number] } | null => (cloth?.n === n ? cloth : here?.n === n ? here : null);
/** Whether there is something to stand outside of: the web's own hours need the body of this universe, the others the map's picture alone. */
const stands = (state: OmegaState, out: Out): boolean => !inHour(minuteOf(state)) || !(out.bodies.failed && out.bodies.asked === state.cosmos.n);
/** Whether all that is to be seen now is here, and somebody to draw it: the cloth wants the card. */
const readyNow = (state: OmegaState, out: Out): boolean => !inHour(minuteOf(state)) || out.bodies.here?.n === state.cosmos.n || (out.bodies.cloth?.n === state.cosmos.n && out.drawer?.state === 'card');

export function chartOf(state: OmegaState, env: EngineEnv): Chart {
  const { x0, y0, bw, bh } = fitBox(env.w, env.h, env.solids);
  const { cam } = state.cosmos.root;
  const per = Math.max(bw / W, bh / H);
  const near = (d: number, size: number): number => d - size * Math.round(d / size);
  return { x: near(cam.x - W / 2, W) + (env.w / 2 - x0 - bw / 2) / per, y: near(cam.y - H / 2, H) + (env.h / 2 - y0 - bh / 2) / per, per };
}

/** What the bars right across the window leave of its height (as `fitBox` has it). */
function freeOf({ w, h, solids }: EngineEnv): Free {
  let [top, foot] = [0, h];
  for (const each of solids) {
    if (each.x0 > 0 || each.x1 < w) continue;
    if (each.y0 <= 0 && each.y1 < h / 4) top = Math.max(top, each.y1);
    else if (each.y1 >= h && each.y0 > (h * 3) / 4) foot = Math.min(foot, each.y0);
  }
  return { mid: (top + foot) / 2, high: foot - top };
}

/** The map as a place on the road: what stands in the middle of what the bars leave, as wide as the chart has it. */
function mapOn(state: OmegaState, env: EngineEnv): Road {
  const { x, y, per } = chartOf(state, env);
  return { at: [x, y - (env.h / 2 - freeOf(env).mid) / per, 0], wide: env.w / per, turn: 0, tip: 0 };
}
/** How wide the window is where all of it stands in it. */
function allOf(state: OmegaState, env: EngineEnv): number {
  const { per } = chartOf(state, env);
  return Math.max(fullOf(env.w, freeOf(env)), (env.w / per) * Math.exp(farOf(per, freeOf(env).high)));
}
/** What is seen from the road counts from the body's own middle, where it lies on the map. */
const offOf = (state: OmegaState, out: Out): Place => [...(matterNow(out, state.cosmos.n)?.off ?? ([0, 0] as const)), 0];
/** The place everything falls to, in the map's own places: what stands in the middle where all of it is in the window (the processor's points are a ball about a place of their own). */
const heartOf = (state: OmegaState, out: Out): Place => (out.drawer?.state === 'card' ? (CENTRES[state.cosmos.n] ?? [0, 0, 0]) : offOf(state, out));
const moved = (road: Road, by: Place, way: 1 | -1): Road => ({ ...road, at: [0, 1, 2].map((c) => road.at[c] + by[c] * way) as unknown as Place });

/** TAMED: how much of the universe's growing one sees (1: all of it). By its true width the young one was a third of its widest: too small a thing to be read. And from outside alone: from within nothing near is ever narrower. */
const SEEN_GROW = 0.5;
function eyeNow(state: OmegaState, env: EngineEnv, road: Road): Eye {
  const all = Math.log(allOf(state, env));
  const from = Math.log(mapOn(state, env).wide) + PACE.opens;
  const outside = ease((Math.log(road.wide) - from) / Math.max(0.1, all - from));
  return eyeOn({ ...road, wide: road.wide / (1 + (wideAt(state) ** SEEN_GROW - 1) * outside) }, env.w, env.h, freeOf(env));
}

function atHome(out: Out): void {
  Object.assign(out, { road: null, open: 0, lean: 0, to: 0, goes: 0, goal: null, home: null, spin: null, hand: null, rests: 0, sheet: null, of: '' });
}
function goHome(out: Out, still: boolean): void {
  if (still || out.road === null) return atHome(out);
  if (out.home !== null) return;
  // (Several times round is the same as none.)
  const from = { ...out.road, turn: out.road.turn - 2 * Math.PI * Math.round(out.road.turn / (2 * Math.PI)) };
  Object.assign(out, { home: { from, open: out.open, at: 0, steps: Math.max(14, Math.round(PACE.home * Math.sqrt(out.open))) }, goes: 0, goal: null, spin: null, hand: null });
}
/** One step of the way home: in or out to the map's own width, the road's depth drawn together into the slice again over the last of it. */
function homeward(state: OmegaState, env: EngineEnv, out: Out): void {
  const { home } = out;
  if (home === null) return;
  home.at += 1;
  if (home.at >= home.steps) return atHome(out);
  const map = mapOn(state, env);
  const t = ease(home.at / home.steps);
  const on = (a: number, b: number): number => a + (b - a) * t;
  out.road = { at: [0, 1, 2].map((c) => on(home.from.at[c], map.at[c])) as unknown as Place, wide: Math.exp(on(Math.log(home.from.wide), Math.log(map.wide))), turn: on(home.from.turn, 0), tip: on(home.from.tip, 0) };
  out.open = home.open * (1 - ease((t - 0.35) / 0.65));
}

/** The hand on the sky turns it all as if it held it: pulled across the whole window, half a round, about what stands in the middle. (Not while the slice is opening: the map has one side.) */
function turnByHand(out: Out, road: Road, env: EngineEnv): Road {
  const turned = (turn: number, tip: number): Road => ({ ...road, turn: road.turn + turn, tip: Math.max(-ROAD.tip, Math.min(ROAD.tip, road.tip + tip)) });
  const at = env.pointer;
  if (at === null || !at.down || out.open < 1) {
    out.hand = null;
    if (out.spin === null || out.open < 1) return road;
    const { turn, tip } = out.spin;
    out.spin = env.still === true || Math.hypot(turn, tip) < 2e-4 ? null : { turn: turn * PACE.glide, tip: tip * PACE.glide };
    return turned(turn, tip);
  }
  const was = out.hand;
  out.hand = { x: at.x, y: at.y };
  if (was === null) {
    out.spin = null;
    return road;
  }
  const turn = (-(at.x - was.x) / env.w) * Math.PI;
  const tip = (-(at.y - was.y) / env.w) * Math.PI;
  if (turn === 0 && tip === 0) {
    out.spin = out.spin === null ? null : { turn: out.spin.turn * 0.7, tip: out.spin.tip * 0.7 };
    return road;
  }
  const fast = Math.max(1, Math.hypot(turn, tip) / PACE.spin);
  out.spin = { turn: turn / fast, tip: tip / fast };
  // (Turned, something else is under the pointer.)
  out.goal = null;
  return turned(turn, tip);
}

/** How many cells a map width has in the web's picture. */
const perOf = (state: OmegaState, env: EngineEnv, z: number): number => Math.max(env.w / W, env.h / H) * z * mapSpread(state.cosmos.n, state.cosmos.rails.f);
/** What the web's camera shows, as a place on the road: the map of the place lies square to how the eye stood. */
function roadOf(state: OmegaState, env: EngineEnv, { base }: Visit): Road {
  const { cam } = state.cosmos.root;
  const [x, v] = [cam.x - W / 2, cam.y - H / 2].map((d, c) => d - [W, H][c] * Math.round(d / [W, H][c]));
  const [ct, st, cp, sp] = [Math.cos(base.turn), Math.sin(base.turn), Math.cos(base.tip), Math.sin(base.tip)];
  return { ...base, wide: env.w / perOf(state, env, cam.z), at: [base.at[0] + x * ct + v * sp * st, base.at[1] + v * cp, base.at[2] + x * st - v * sp * ct] };
}
/** From the road's near end: the map of the place is made and put in the universe's place, and the web stands over it as the eye stood. */
function visitFrom(state: OmegaState, values: Values, env: EngineEnv, out: Out, road: Road): void {
  const { cosmos } = state;
  const { cloth } = out.bodies;
  if (cloth?.n !== cosmos.n) return;
  const eye = eyeNow(state, env, moved(road, offOf(state, out), -1));
  const slice = sliceRound(cloth, eye, cosmos.rails.f, PACE.near, constantsOf(cosmos.u, cosmos.n).burn);
  const first = { cycle: cosmos.cycle, rails: cosmos.rails };
  const cut = makeCut({ ...first, rails: trueRails(cosmos.rails) }, slice);
  const zoom = eye.per / perOf(state, env, 1);
  const { x, y } = cosmos.root.cam;
  Object.assign(cosmos, { cycle: cut.cycle, rails: cut.rails, gooCell: new Int32Array(cut.cycle.goo.n) });
  webInstead(state, values, env, { x: W / 2, y: H / 2, z: zoom });
  // (Its middle is the window's own, whatever the bars leave.)
  out.visit = { cut, first, base: { ...road, at: eye.at, wide: env.w / eye.per }, zoom, chart: { x, y }, shown: env.still === true ? 1 : 0, to: 1, sheet: null };
  Object.assign(out, { spin: null, hand: null, goal: null });
}
/** The universe's own put back, moved on to now, and the chart beneath the road again; one stands on the road where the web stood, or, sent home, at the map. */
function visitEnds(state: OmegaState, values: Values, env: EngineEnv, out: Out, home: boolean): void {
  const { visit } = out;
  if (visit === null) return;
  const { cosmos } = state;
  const road = roadOf(state, env, visit);
  if (state.rung !== 'cosmos') letGalaxyGo(state, values, env);
  out.visit = null;
  // (The cycle turned meanwhile: the universe there is now is its own.)
  if (cosmos.cycle === visit.cut.cycle) {
    advance(visit.first.cycle, visit.first.rails, cosmos.rails.f);
    Object.assign(cosmos, { cycle: visit.first.cycle, rails: visit.first.rails, gooCell: new Int32Array(visit.first.cycle.goo.n) });
  } else home = true;
  chartAgain(state, values, env, visit.chart);
  if (home) return atHome(out);
  // (Its place was the window's middle: the road counts from the middle of what the bars leave.)
  const down = (env.h / 2 - freeOf(env).mid) / (env.w / road.wide);
  const at: Place = [road.at[0] - down * Math.sin(road.tip) * Math.sin(road.turn), road.at[1] - down * Math.cos(road.tip), road.at[2] + down * Math.sin(road.tip) * Math.cos(road.turn)];
  Object.assign(out, { road: { ...road, at }, to: Math.log(road.wide) + VIEW.notch, goes: 0, open: 1, of: '' });
}
/** One step while the map of a place is there. */
function visiting(state: OmegaState, values: Values, env: EngineEnv, out: Out, visit: Visit): void {
  const whole = visit.shown >= 1;
  omegaDoor.step(state, values, whole ? env : { ...env, pointer: null, trail: undefined });
  const { cosmos } = state;
  if (cosmos.cycle !== visit.cut.cycle && state.rung === 'cosmos') return visitEnds(state, values, env, out, true);
  if (visit.to === 1 && state.rung === 'cosmos' && cosmos.root.camTo.z < visit.zoom * PACE.back) visit.to = 0;
  if (visit.to === 0 && cosmos.root.camTo.z >= visit.zoom) visit.to = 1;
  const by = env.still === true ? 1 : 1 / PACE.over;
  visit.shown = Math.max(0, Math.min(1, visit.shown + (visit.to === 1 ? by : -by)));
  out.road = roadOf(state, env, visit);
  if (visit.to === 0 && visit.shown <= 0) visitEnds(state, values, env, out, false);
}
/** Whether one stands where all of it is in the window and no roll is still on its way: from there another goes on past the whole (`through-door.ts`). */
export function standsWhole(state: OmegaState, env: EngineEnv): boolean {
  const out = OUTS.get(state);
  if (out === undefined || out.road === null || out.open < 1 || out.home !== null || out.visit !== null) return false;
  const all = Math.log(allOf(state, env));
  return out.to >= all - 1e-6 && Math.abs(Math.log(out.road.wide) - all) < 1e-3;
}

/** The nearest one may come: as near as whoever draws has matter for; and in the hours without a web, when the fog lets nobody look in, no nearer than from outside. */
function leastOf(state: OmegaState, env: EngineEnv, out: Out): number {
  if (!inHour(minuteOf(state))) return allOf(state, env);
  return out.drawer?.state === 'card' ? ROAD.least : PACE.nearest;
}
/** One step of the iris (`PACE.glare`), by the picture that came last. */
function look(out: Out): void {
  if (out.drawer?.state !== 'card' || out.road === null) out.iris = 0;
  else if (HAND.glare > PACE.glare) out.iris = Math.min(PACE.closed, out.iris + PACE.closes * Math.min(1, HAND.glare / PACE.glare - 1));
  else if (HAND.glare < PACE.glare / 2) out.iris = Math.max(0, out.iris - PACE.closes / 2);
}
function step(state: OmegaState, values: Values, env: EngineEnv): void {
  let out = OUTS.get(state);
  if (out === undefined) OUTS.set(state, (out = newOut()));
  look(out);
  if (out.visit !== null) return visiting(state, values, env, out, out.visit);
  const still = env.still === true;
  const past = out.road !== null;
  // (While the whole map stands OMEGA's own step isn't taken, and with it the wheel's clock would stand: `survey.ts`.)
  if (EVEN_WHEEL.on && past && charted(state)) wheelStep();
  omegaDoor.step(state, values, past ? { ...env, pointer: null, trail: undefined } : env);
  // (The card takes the cloth itself, the processor points. Most have a card, and it takes seconds to make ready: so the cloth is fetched meanwhile, and points only where it turns out that there is none.)
  out.drawer ??= newDrawer();
  const ask = (): void => {
    askBody(out.bodies, state.cosmos.n, out.drawer?.state === 'none' ? 'points' : 'cloth');
  };
  if (out.bodies.asked < 0 && out.rests <= PACE.rests) ask();
  if (!charted(state) || !stands(state, out)) {
    if (past && !charted(state)) atHome(out);
    else if (past) goHome(out, still);
    else out.rests += 1;
    if (out.rests > PACE.rests) endBody(out.bodies);
    if (!past || !charted(state)) return;
  } else {
    out.rests = past ? 0 : out.rests;
    ask();
    if (!past) return;
  }
  const ready = readyNow(state, out);
  out.come = !ready ? 0 : still ? 1 : Math.min(1, out.come + 1 / PACE.comes);
  if (out.road === null) return;
  if (out.home !== null) return homeward(state, env, out);
  const [map, all] = [Math.log(mapOn(state, env).wide), Math.log(allOf(state, env))];
  const onRoad = out.open >= 1;
  const least = onRoad ? Math.min(all, Math.log(leastOf(state, env, out))) : map;
  const was = Math.log(out.road.wide);
  const to = Math.max(least, Math.min(all, out.to));
  // (Still on its way: the map stands as it is, whole, and once all is here one goes on by oneself.)
  const goal = ready || onRoad ? to : was;
  let now: number;
  // (It counts how NEAR one is, so the way out has the sign turned. Null: no roll sent it there.)
  const by = EVEN_WHEEL.on && !still ? glide(out, 'near', -was, -goal, PACE.most * 60) : null;
  if (by !== null) {
    out.goes = -by - was;
    now = -by;
  } else {
    const left = goal - was;
    const goes = Math.max(-PACE.most, Math.min(PACE.most, out.goes + PACE.soft * PACE.soft * left - 2 * PACE.soft * out.goes));
    const there = still || (Math.abs(left) < 2e-4 && Math.abs(goes) < 2e-4);
    out.goes = there ? 0 : goes;
    now = there ? goal : was + goes;
    if (EVEN_WHEEL.on) glideSeen(out, 'near', -was, -now, -goal);
  }
  now = Math.min(all, now);
  if (!onRoad && now <= map + 2e-4 && out.to <= map) return atHome(out);
  const wide = Math.exp(now);
  const off = heartOf(state, out);
  let road = moved(out.road, off, -1);
  if (!onRoad) {
    // (Out of the map and back to it by one line: it is the way one would have come in to where the map stands.)
    const begun = { ...mapOn(state, env), at: out.from };
    road = outward(moved(begun, off, -1), Math.max(begun.wide, wide), Math.exp(all));
    const opened = (now - map) / PACE.opens;
    out.open = opened > 0.9999 ? 1 : Math.max(0, opened);
  } else if (now < was) road = toward(road, out.goal === null ? road.at : (out.goal.place.map((v, c) => v - off[c]) as unknown as Place), wide);
  else if (now > was) road = outward(road, wide, Math.exp(all));
  // (Seen from outside for the first time it leans a little, so that one sees it has depth.)
  const lean = Math.max(out.lean, ease((now - map - PACE.opens) / Math.max(0.1, all - map - PACE.opens)));
  road = { ...road, turn: road.turn + VIEW.turn * (lean - out.lean), tip: Math.max(-ROAD.tip, Math.min(ROAD.tip, road.tip + VIEW.tip * (lean - out.lean))) };
  out.lean = lean;
  out.road = turnByHand(out, moved(road, off, 1), env);
}

/** Where the last light is, once none of it comes out any more: the one dark then fills what is drawn of the whole, and stands on every side of what still shines. Null: one still sees it from outside, or it is over. */
function lastLight(state: OmegaState): Place | null {
  const one = ONE_CENTRE.on ? oneDarkOf(state.cosmos.n, minuteOf(state)) : null;
  return one === null || one.reach < BODY.none - 0.06 || one.inside >= 1 ? null : lastOf(one.centre);
}
/** What the wheel goes in to: the matter the pointer is on, at its own depth; where there is none, or nobody has looked, the place there as far off as what stands in the middle. */
function goalNow(state: OmegaState, env: EngineEnv, out: Out, road: Road): void {
  const { w, h } = env;
  const { x, y } = env.pointer ?? { x: w / 2, y: freeOf(env).mid };
  const { goal } = out;
  if (goal !== null && Math.hypot(goal.x - x, goal.y - y) < PACE.aside && road.wide > goal.wide * PACE.nearer) return;
  const { cloth } = out.bodies;
  const off = offOf(state, out);
  const eye = eyeNow(state, env, moved(road, off, -1));
  const inside = road.wide > 1.2 ? lastLight(state) : null;
  const found = inside ?? (cloth?.n === state.cosmos.n ? pickAt(cloth, grownOf(state), x, y, eye, w, h) : null);
  const place = found ?? placeAt(x, y, eye.far, eye, w, h);
  out.goal = { place: place.map((v, c) => v + off[c]) as unknown as Place, x, y, wide: road.wide };
}
const grownOf = (state: OmegaState): number => GROWS * movesAt(state.cosmos.n, state.cosmos.rails.f);

/** How strongly the universe burns at this moment (FRICTION, as the corner says it), against its best. */
const BEST = 0.8;
const litAt = (state: OmegaState): number => Math.min(1, Math.sqrt(Math.max(0, state.cosmos.rails.frictionNow) / BEST));

/** How wide the universe is now, against its widest. In steps, so that where one stands the picture can come to rest. */
const wideAt = (state: OmegaState): number => Math.round((widthAt(state.cosmos.rails.f) / WIDTH.widest) * 400) / 400;

/** The one dark inside it, where the page has asked for it: at the map's own centre, holding the same share of everything as it does there (`darkAt`). */
function darkNow(state: OmegaState, body: Points, grown: number): Ball | null {
  const { cycle, rails } = state.cosmos;
  const dark = darkAt(cycle, rails.f);
  return dark === null ? null : ballOf(body, grown, { x: dark.x - W / 2, y: dark.y - H / 2, inside: dark.inside });
}

/** The same for the card, about what one looks at. The universe closes on itself, and so does its one dark: of its copies those that reach into what is drawn of it. (One that only stands before the round cut, where nothing is drawn, would bite a piece out of it.) */
function darksNow(state: OmegaState, at: Place): GrainAsk['dark'] {
  const one = ONE_CENTRE.on ? oneDarkOf(state.cosmos.n, minuteOf(state)) : null;
  if (one === null || one.reach <= 0) return null;
  const copies: { place: Place; off: number }[] = [];
  for (let c = 0; c < 27; c += 1) {
    const place = [c % 3, Math.floor(c / 3) % 3, Math.floor(c / 9)].map((v, q) => one.centre[q] + (v - 1) * ONE.box) as unknown as Place;
    const off = Math.hypot(place[0] - at[0], place[1] - at[1], place[2] - at[2]);
    if (off - one.reach < BODY.none) copies.push({ place, off });
  }
  copies.sort((a, b) => a.off - b.off);
  return copies.length === 0 ? null : { at: copies.slice(0, 8).map(({ place }) => place), r: one.reach, band: bandAt(one.reach) };
}

/** What the whole hangs in: the dark of the site's darkest ground. */
const DARK = [3, 7, 5] as const;
/** As the slice opens: how much there is of the web; of the map's own picture, which is gone before anything beside the sheet shows that it has depth; and how far before and behind the sheet matter shows (over 1.4: all of it). */
const websAt = (open: number): number => ease(open / 0.3);
const mapsAt = (open: number): number => 1 - ease((open - 0.06) / 0.4);
const layerAt = (open: number): number => VIEW.thin * (2 / VIEW.thin) ** ease((open - 0.3) / 0.7);
/** In the map of a place the threads its galaxies lie on go on beneath it, whole for a notch, and are gone by a little over twice as near as where the road ends: by then the galaxies are things of their own, and the card has no more of them. */
const threadsAt = (wide: number): number => 1 - ease((Math.log(ROAD.least / wide) - 0.22) / 0.6);
function render(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  const out = OUTS.get(state);
  if (out === undefined || out.road === null) return omegaDoor.render(state, values, pixels, palette, env);
  const { visit } = out;
  const threads = visit === null ? 1 : state.rung === 'cosmos' ? threadsAt(out.road.wide) : 0;
  if (visit !== null && ((visit.shown >= 1 && threads <= 0) || out.drawer?.state !== 'card')) return omegaDoor.render(state, values, pixels, palette, env);
  const { w, h } = env;
  const { road, open } = out;
  const still = env.still === true;
  const chart = chartOf(state, env);
  const maps = mapsAt(open);
  out.sheetAge += 1;
  const of = `${road.at.join()} ${road.wide} ${road.turn} ${road.tip} ${open} ${chart.x} ${chart.y} ${chart.per} ${w} ${h} ${out.come} ${env.ground} ${palette.orchid}`;
  const same = of === out.of;
  // (The map's own picture, which the way out carries along: as it was when one left, drawn anew only where one stands and it can still be seen.)
  if (maps > 0 && (out.sheet === null || out.sheet.w !== w || out.sheet.h !== h || still || (same && out.sheetAge > PACE.chart))) {
    const drawn = out.sheet?.w === w && out.sheet.h === h ? out.sheet.pixels : new Uint32Array(w * h);
    drawn.fill(0);
    omegaDoor.render(state, values, drawn, palette, { ...env, pointer: null });
    out.sheet = sheetOf(drawn, chart, w, h, env.ground ?? 0);
    out.sheetAge = 0;
  }
  if (maps <= 0) out.sheet = null;
  out.of = of;
  const ground = env.ground === undefined || env.ground === 0 ? pixel(0, 0, 0) : env.ground;
  const dark = ease(open / 0.45);
  const to = [0, 1, 2].map((c) => Math.floor(((ground >>> (c * 8)) & 255) * (1 - dark) + DARK[c] * dark));
  const { n, rails } = state.cosmos;
  const grown = grownOf(state);
  const off = offOf(state, out);
  const eye = eyeNow(state, env, moved(road, off, -1));
  // (Nothing of the web in the fog, nor once it is all gone.)
  const minute = rails.f * 60;
  const fog = fogAt(rails.f) * websAt(open);
  const left = 1 - ease((minute - SEEN.fades) / (SEEN.gone - SEEN.fades));
  const light = websAt(open) * ease(out.come) * (inHour(minute) ? 1 : 0);
  const { cloth } = out.bodies;
  const sheet = maps > 0 ? out.sheet : null;
  const burns = { lit: litAt(state), left: rails.potentialLeft };
  const swallowed = cloth?.n === n ? darksNow(state, eye.at) : null;
  const shines = light * (swallowed === null ? left : 1);
  if (visit !== null && cloth?.n === n && out.drawer !== null) {
    // (As the map opened: the web's own picture of the place as dots on its plane, over its threads, in the one picture; square to the eye, which does not turn meanwhile.)
    const drawn = visit.sheet?.w === w && visit.sheet.h === h ? visit.sheet.pixels : new Uint32Array(w * h);
    drawn.fill(0);
    omegaDoor.render(state, values, drawn, palette, visit.shown >= 1 ? env : { ...env, pointer: null });
    visit.sheet = sheetOf(drawn, { x: 0, y: 0, per: perOf(state, env, state.cosmos.root.cam.z) }, w, h, env.ground ?? 0);
    const facing = { its: visit.sheet, off: [0, 0], faces: true };
    const near = ease(visit.shown);
    if (drawnByCard(out.drawer, cloth, { ...burns, grown, eye: eyeOn({ ...road, at: moved(road, off, -1).at }, w, h), w, h, ground: to, dark: swallowed, gain: usedTo(road.wide) * 2 ** -out.iris, light: shines * threads, sheet: facing, maps: near })) return;
    // (The card was taken away this very moment.)
    return omegaDoor.render(state, values, pixels, palette, env);
  }
  if (out.drawer !== null && cloth?.n === n && fog <= 0 && drawnByCard(out.drawer, cloth, { ...burns, grown, eye, w, h, ground: to, layer: layerAt(open), gain: gainAt(layerAt(open)) * usedTo(road.wide) * 2 ** -out.iris, dark: swallowed, light: shines, sheet: sheet === null ? null : { its: sheet, off }, maps })) return;
  const body = out.bodies.here?.n === n ? out.bodies.here : null;
  laidOn(out.picture, pixels, w, h, { ...burns, body, grown, dark: body === null ? null : darkNow(state, body, grown), eye: { ...eye, at: [0, 1, 2].map((c) => eye.at[c] + off[c]) as unknown as Place }, layer: layerAt(open), gain: gainAt(layerAt(open)) * usedTo(road.wide), light: light * (ONE_CENTRE.on ? 1 : left), sheet, maps, ground: to, still });
  if (fog <= 0) return;
  // (The map's picture of this very moment: what the fog's skin wears. It is boiling, so it is drawn for every picture.)
  if (out.skin.length !== w * h) out.skin = new Uint32Array(w * h);
  out.skin.fill(0);
  omegaDoor.render(state, values, out.skin, palette, { ...env, pointer: null });
  const heart = heartOf(state, out);
  layFog(pixels, w, h, eye, [0, 1, 2].map((c) => heart[c] - off[c]), heart, out.skin, skinOf(state, env, chart), fog, ground);
}

/** How the map's picture stands while the universe opens or draws into one (`drawChart` in `survey.ts`): it stays fitted till it is smaller than that by itself, about the window's middle, and goes round on every side. */
function skinOf(state: OmegaState, { w, h }: EngineEnv, chart: Chart): Chart {
  const scale = shownScale(state.cosmos.rails.f);
  if (scale >= 1) return chart;
  const { cam } = state.cosmos.root;
  return { x: cam.x - W / 2, y: cam.y - H / 2, per: Math.min(chart.per, Math.max(w / W, h / H) * scale) };
}

const OUTWARD: ReadonlySet<string> = new Set(['wheel-out', 'zoom-out']);
const INWARD: ReadonlySet<string> = new Set(['wheel-in', 'zoom-in']);
const TURNS: Readonly<Record<string, readonly [number, number]>> = { left: [0.03, 0], right: [-0.03, 0], up: [0, 0.03], down: [0, -0.03] };
function action(state: OmegaState, name: string, values: Values, env: EngineEnv): void {
  let out = OUTS.get(state);
  if (out === undefined) OUTS.set(state, (out = newOut()));
  if (name === WHOLE.on) return;
  const still = env.still === true;
  if (out.road === null) {
    if (!OUTWARD.has(name) || !charted(state) || !stands(state, out)) return omegaDoor.action?.(state, name, values, env);
    if (EVEN_WHEEL.on) {
      // (What was rolled before this one is none of its business.)
      wheelStep();
      wheelHeard(name);
    }
    const road = mapOn(state, env);
    Object.assign(out, { road, from: road.at, to: Math.log(road.wide) + VIEW.notch, rests: 0, home: null, spin: null, hand: null });
    if (still) step(state, values, env);
    return;
  }
  if (out.visit !== null) {
    // (W is the whole map, from wherever one is; all else is the web's.)
    if (name === SURVEY_ACTION) visitEnds(state, values, env, out, true);
    else omegaDoor.action?.(state, name, values, env);
    return;
  }
  if (EVEN_WHEEL.on && (OUTWARD.has(name) || INWARD.has(name) || name === 'wide')) wheelHeard(name);
  // (Sent home one goes home.)
  if (out.home !== null && (OUTWARD.has(name) || INWARD.has(name))) return;
  if (OUTWARD.has(name)) {
    out.to = Math.min(Math.log(allOf(state, env)), out.to + VIEW.notch);
    out.goal = null;
  } else if (INWARD.has(name)) {
    const map = Math.log(mapOn(state, env).wide);
    if (out.open < 1) {
      // (Still opening: the last notch in goes all the way back to the map.)
      out.to = out.to - VIEW.notch < map + VIEW.notch * 0.6 ? map : out.to - VIEW.notch;
    } else {
      // (As near as the road goes: on into a map of the place itself, and from there into one of its galaxies.)
      const least = Math.log(leastOf(state, env, out));
      if (out.drawer?.state === 'card' && inHour(minuteOf(state)) && out.to <= least + 1e-6 && Math.log(out.road.wide) < least + 0.02) {
        visitFrom(state, values, env, out, out.road);
        if (OUTS.get(state)?.visit !== null) omegaDoor.action?.(state, name, values, env);
        return;
      }
      goalNow(state, env, out, out.road);
      out.to = Math.max(Math.log(leastOf(state, env, out)), out.to - VIEW.notch);
    }
  } else if (name === SURVEY_ACTION || name === 'wide') goHome(out, still);
  else if (TURNS[name] !== undefined) out.spin = { turn: TURNS[name][0], tip: TURNS[name][1] };
  else return omegaDoor.action?.(state, name, values, env);
  if (still) step(state, values, env);
}

/** How many pictures have been laid, of how many points each, how many of them stand together in what one sees, the card's own time for it, and how evenly they come (the middle gap between two, and the one in twenty). */
function toldOf(drawer: Drawer | null): Reading[] {
  const card = drawer?.card ?? null;
  if (drawer === null || card === null) return [];
  const gaps = [...HAND.gaps.subarray(0, Math.min(HAND.laid, HAND.gaps.length))].sort((a, b) => a - b);
  const gap = (share: number): number => gaps[Math.floor((gaps.length - 1) * share)] ?? 0;
  const told: [string, number][] = [['laid', HAND.laid], ['fine', drawer.fine], ['points', card.points], ['rests', drawer.rests], ['beats', drawer.beats], ['ms', card.ms()], ['gap', gap(0.5)], ['late', gap(0.95)], ...card.took];
  return told.map(([name, value]) => ({ id: `${WHOLE_TOLD}${name}`, label: name, value, most: 1e9, quiet: true }));
}
const isAway = (state: OmegaState): boolean => {
  const out = OUTS.get(state);
  return out !== undefined && out.road !== null && (out.visit === null || out.visit.shown < 1);
};
/** OMEGA with the way on past the whole map. */
export const wholeEngine: Engine<OmegaState> = {
  ...omegaDoor,
  step,
  render,
  action,
  press: (state, x, y, values, env, move) => {
    if (!isAway(state)) omegaDoor.press?.(state, x, y, values, env, move);
  },
  probe: (state, x, y, values, env) => (isAway(state) ? null : (omegaDoor.probe?.(state, x, y, values, env) ?? null)),
  meters: (state, values, env) => {
    const had = omegaDoor.meters?.(state, values, env) ?? [];
    const out = OUTS.get(state);
    if (out === undefined || (out.visit !== null && out.visit.shown >= 1)) return had;
    // (At the whole map: that there is a way on, where there is one now.)
    if (out.road === null) return charted(state) && stands(state, out) ? [...had, { id: WHOLE_ON, label: 'ON', value: 1, most: 1, quiet: true }] : had;
    const { wide } = out.road;
    return [
      ...had,
      { id: WHOLE_ACROSS, label: 'ACROSS', value: Math.max(1, Math.round(wide * 1000)), most: 10000, quiet: true },
      { id: WHOLE_OUT, label: 'OUTSIDE', value: wide > allOf(state, env) * 0.97 ? 1 : 0, most: 1, quiet: true },
      { id: WHOLE_LATE, label: 'LATE', value: lastLight(state) === null ? 0 : 1, most: 1, quiet: true },
      { id: WHOLE_CARD, label: 'CARD', value: out.drawer?.state === 'card' ? 1 : 0, most: 1, quiet: true },
      ...toldOf(out.drawer),
      { id: WHOLE_WAITS, label: 'WAITS', value: readyNow(state, out) ? 0 : 1, most: 1, quiet: true },
    ];
  },
  marks: (state, values, env) => {
    const marks = omegaDoor.marks?.(state, values, env);
    // (None of the map's marks out there.)
    return isAway(state) ? { mode: 'smart', now: 0, rate: 1, marks: [] } : marks;
  },
};
/** The helper's end, with the page. */
export function endWholeHere(state: OmegaState): void {
  const out = OUTS.get(state);
  if (out !== undefined) endBody(out.bodies);
  if (out?.drawer) endDrawer(out.drawer);
  OUTS.delete(state);
}
