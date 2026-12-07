import { feed, newGovernor, reset, rungOf } from './governor';
import { dye, mix, pixel, shade } from '../engine';
import { bendSky, BIGGEST_DISC } from '../starfieldplus/lensing';
import { CYCLE_EPOCH, CYCLE_MINUTES, cycleAt, DISSOLVE_FROM, ease, phaseAt, scaleAt, STILL_FROM } from './cycle';
import { advance, CYCLICAL_SEED, H, hash, IGNITE, makeCycle, newState, stateAt, W } from './rails';
import { CALM, gliding, readSandboxAction, simNow } from './sandbox';
/**
 * CYCLICAL OMEGA's picture (SPEC-starfield-2.md, push 2): the rails (`./rails.ts`) moved on by the real clock and drawn. The
 * goo (the dark matter, his "cosmic information goo") as faint dithered density per cell; the matter as dots whose colour is
 * what it has left and whose brightness is how hard it burns now (his "Both"); the black holes as black discs, the biggest
 * bending the dots behind them (STARFIELDPLUS's lens, reused, `../starfieldplus/lensing.ts`). Dots, density and light only:
 * nothing is a picture of anything (the art rule).
 *
 * The universe is one periodic sheet, W by H; the screen shows it filled edge to edge ("cover"), cropped the long way.
 */
/**
 * The clock the picture reads (the checks pin it; the page and its thread read the real one). `now` is the REAL clock: SANDBOX's
 * own time is laid over it (`./sandbox.ts`), and the realm's pulse stays on it whatever SANDBOX does. `perf`: what AUTO's ladder
 * times a frame with.
 */
export const CYCLICAL_CLOCK = { now: () => Date.now(), perf: () => performance.now() };
export const HOME_CAM = { x: W / 2, y: H / 2, z: 1 };
/**
 * The zoom's range and the wheel's step; from where the matter's dots are drawn as small smudges of light (the KNOT rung: a
 * galaxy seen from afar), and how big (cells per zoom); how far the camera eases toward where it is sent each step.
 */
export const ZOOM = { most: 16, step: 1.25, smudgeFrom: 3, smudge: 0.28, ease: 0.3 };
/**
 * POINTER's pokes (SPEC-starfield-2's push 5, folded into SPEC-3's push 1): FRICTION, stirring, makes the matter under it burn
 * (friction added by you); BLACK HOLE drops a small hole that grows like the others. A poke is this browser's own and fades back
 * into the seeded timeline over `fade` ms (Luke's "your pokes are yours and fade back in a few minutes"), on the real clock.
 * The stirring is kept as points `gap` apart (universe units), at most `most`; their heat is laid on a coarse grid of the
 * universe (`HEAT_W` by `HEAT_H`), `reach` of its squares round each, and adds up to `burn` to a dot's burn.
 */
export const POKE = { fade: 180000, most: 96, gap: 0.004, reach: 3, burn: 0.6, holeMass: 0.3, holeGrow: 0.02 };
export const HEAT_W = 128;
export const HEAT_H = 64;
/** How much of a poke is left at this age (1 new, 0 gone), eased. */
export function pokeFade(age) {
    return age <= 0 ? 1 : age >= POKE.fade ? 0 : 1 - ease(age / POKE.fade);
}
/** A poked hole's mass at this age: it grows like the others, then fades back with the poke. */
export function pokeMass(age) {
    return (POKE.holeMass + (POKE.holeGrow * Math.max(0, age)) / 1000) * pokeFade(age);
}
/**
 * AUTO's ladder (SPEC-starfield-2, "Fallback ladder"; SPEC-starfield-3 D9 (b), push 2b): DETAIL AUTO watches its own frame in
 * windows of `window` ms, back to back (`governor.ts`, PORTABLE: GOVERNOR). A window whose median frame is over `over` ms
 * drops it one step (HIGH, MEDIUM, LOW); `every` ms of calm windows (a median at most 0.6 of `over`) climbs it back one, and
 * a climb that fails at once doubles the quiet it waits for next time, so it never flaps. `level` lives with the thread, so
 * a new grid keeps it. The 4-pixel grid after LOW is the page's to set and is not done here. `on`: the checks turn it off
 * where they pin pictures.
 */
// `least`: the fewest frames a window decides on. Kept low: a machine slow enough to need it may draw only a handful of frames
// in five seconds (at 20, a 300 ms frame never stepped down).
export const AUTO = { on: true, level: 0, window: 5000, every: 60000, over: 8, least: 5 };
const LADDER = ['high', 'medium', 'low'];
/** The ladder's watch, kept with its level (a sky started again at a new grid goes on watching where it was). */
const GOVERNOR = newGovernor({ rungs: LADDER.length, budgetMs: AUTO.over, window: AUTO.window, least: AUTO.least, quietMs: AUTO.every });
/** AUTO back at HIGH with its first window to come (the checks, between their runs). */
export function resetAuto() {
    reset(GOVERNOR);
    AUTO.level = rungOf(GOVERNOR);
}
/** What a black hole's mass is in suns, for the hover label (masses run from about 0.3 to 40: a few hundred thousand to tens of millions). */
export const SUNS_PER_MASS = 1000000;
/**
 * One realm (SPEC "Black holes share one realm", B9, his "Yes, always"): now and then every black hole in every pane brightens
 * on the same frame. On the real clock from the seed, so every pane and every visitor sees the same moment: time is cut into
 * `slot`s, and each slot has one pulse at a seeded point between `from` and `from + span` into it, so one pulse follows the
 * last by 40 to 120 seconds. Each lasts `lasts` ms (about a third of a second), rising and falling.
 */
export const REALM = { slot: 80000, from: 20000, span: 40000, lasts: 333 };
/** When the realm's pulse in slot `slot` starts (whole ms since the epoch of cycles, so it begins and ends on exact times). */
export function realmStart(slot) {
    return slot * REALM.slot + REALM.from + Math.floor((hash(CYCLICAL_SEED, 21, slot) / 2 ** 32) * REALM.span);
}
/** How bright the realm's pulse is at this real time, 0 (none, nearly always) to 1 (its middle). */
export function realmPulse(nowMs) {
    const t = nowMs - CYCLE_EPOCH;
    const into = t - realmStart(Math.floor(t / REALM.slot));
    return into >= 0 && into < REALM.lasts ? Math.sin((Math.PI * into) / REALM.lasts) : 0;
}
/** How much a pulse lightens the ring round a hole, at its middle, next to the disc. */
const PULSE = 0.75;
/** The dye the ring lightens toward: the freshest matter's (light only, nothing drawn). */
const PULSE_DYE = 'light-blue';
/**
 * PARALLEL (SPEC "The parallel switch"): the panes side by side. Pane 0 is the main timeline (so OFF and the first pane always
 * agree); pane i > 0 is its sibling universe i, from a related seed (`makeCycle(i, ...)`). With SPREAD they sit i/k of a cycle
 * apart (B8, "not concurrent but parallel"); IN STEP all at the same moment. They share one budget of dots (1/k each) and of
 * lenses (`MOST_LENSES` between them).
 */
export function parallelOf(values) {
    const asked = Number(values.parallel);
    return asked === 2 || asked === 3 || asked === 4 ? asked : 1;
}
/** PBH SPREAD as the rails take it: 0 narrow, 0.5 as it comes, 1 wide. */
export function pbhOf(values) {
    return values.pbh === 'narrow' ? 0 : values.pbh === 'wide' ? 1 : 0.5;
}
/** Pane `i` of `k`: its universe, how far ahead of the main timeline it is (in cycles), and its share of the budget. */
export function paneOf(values, i) {
    const k = parallelOf(values);
    return {
        u: i,
        offset: values.spread === 'step' ? 0 : i / k,
        share: 1 / k,
        spread: pbhOf(values),
        lenses: Math.max(1, Math.floor(MOST_LENSES / k)),
    };
}
/**
 * Where pane `i` of `k` sits on a grid `w` by `h`: its first column and width, and whether its universe is drawn turned a
 * quarter. The universe is twice as wide as it is tall; a tall pane drawn upright would show only a strip of it (a fifth, at
 * PARALLEL 4) and its share of the dots would look grainy, so a pane draws it whichever way round shows more of it (a cosmic
 * web has no up). Drawn into a buffer `bw` by `bh` (upright: the pane; turned: the pane on its side), then copied across.
 */
export function paneBox(w, h, k, i) {
    const x0 = Math.floor((i * w) / k);
    const pw = Math.floor(((i + 1) * w) / k) - x0;
    const turned = k > 1 && Math.max(h / W, pw / H) < Math.max(pw / W, h / H);
    return { x0, pw, turned, bw: turned ? h : pw, bh: turned ? pw : h };
}
/**
 * The goo is moved a sixteenth at a time (see `advance`), each dot about twice a second: it creeps a few hundredths of a cell
 * a second at most (a tenth in a 10-minute cycle), so nobody sees the slices. Its picture is drawn again a band of rows a
 * frame, in as many bands. On SERVER the whole goo moved at once was 5 ms; drawn whole every fourth frame it made the slowest
 * frames 7.
 */
export const GOO_PARTS = 16;
/** The most black holes that bend the sky at once (SPEC: "At most 6 black holes bend the sky at once"). */
export const MOST_LENSES = 6;
/**
 * A hole's ring as so many times its disc. STARFIELDPLUS bends a sparse sky at 5 (`LENS.ring`); here the goo fills the sky, and
 * at 5 its dithered threads were pulled into rings round rings that read as a drawn target, so this bends it less.
 */
export const RING = 3;
/** The faint light round a hole: out to so many times its disc, and never less than so many cells. */
const GLOW_SPAN = 0.9;
const GLOW_LEAST = 2.5;
/** Matter's colour by what it has left (A2, "wood more than ash"): fresh, then gold, red, and ash. From the site's dyes. */
const RAMP = [
    { p: 1, name: 'light-blue' },
    { p: 0.8, name: 'white' },
    { p: 0.6, name: 'daffodil' },
    { p: 0.4, name: 'tangerine' },
    { p: 0.25, name: 'salmon' },
    { p: 0.12, name: 'deep-red' },
    { p: 0, name: 'ash' },
];
const POTENTIAL_STEPS = 32;
const BRIGHT_STEPS = 8;
/** How dim a dot that is not burning is, and how much brighter one burning hardest is. */
const DIM = 0.5;
const GLOW = 0.7;
/**
 * A dot's burn (`friction`, its rate against the reference: about 0.3 to 0.5 for most at the peak, near 1 just after it
 * lights, under 0.1 for the embers late in FRICTION) to its brightness: full at 0.6, on a square root so the embers still
 * show. One over 0.6.
 */
const BURN_FULL = 1 / 0.6;
/**
 * The goo's four tones: how far from the ground toward moon-ink. Faint: the goo never glows. (Push 3: the top tone was 0.42
 * and held a fifth of the goo's squares from DARK MATTER to EVENT HORIZON, a flat light-grey wash on the plum theme with the
 * web lost in it; now dimmer, and a tenth.)
 */
const GOO_TONES = [0.1, 0.18, 0.26, 0.36];
/** How many goo dots in a cell, against the even spread, make its fullest tone (push 2: 2.5). */
const GOO_FULL = 3.5;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const HOLE = pixel(0, 0, 0);
function newRoot() {
    return { sandbox: CALM, cam: { ...HOME_CAM }, camTo: { ...HOME_CAM }, drag: null, pokes: [], heat: new Float32Array(HEAT_W * HEAT_H), heated: false, frameFrom: -1 };
}
export function viewAt(w, h, cam) {
    const base = Math.max(w / W, h / H);
    const s = base * cam.z;
    const ws = W * s;
    const hs = H * s;
    const free = cam.z !== 1 || cam.x !== HOME_CAM.x || cam.y !== HOME_CAM.y;
    const ox = free ? fold(cam.x * s - w / 2, ws) : (W * s - w) / 2;
    const oy = free ? fold(cam.y * s - h / 2, hs) : (H * s - h) / 2;
    const g = free ? Math.max(1, Math.round(cam.z)) : 1;
    return { s, ox, oy, ws, hs, free, g, cw: Math.ceil(w / g), ch: Math.ceil(h / g), key: `${w} ${h} ${s} ${ox} ${oy} ${g}`, z: cam.z, cx: cam.x, cy: cam.y };
}
/** The camera this pane draws through: the one universe on the screen has the root's; PARALLEL's panes are seen whole. */
function camOf(state, k) {
    return k === 1 ? state.root.cam : HOME_CAM;
}
/** How many panes are drawn: PARALLEL's, or one while SANDBOX has the screen (the main timeline alone). */
function panesShown(state) {
    return state.root.sandbox.on ? 1 : state.panes.length + 1;
}
const newSmall = () => ({
    count: new Int32Array(0),
    pre: new Int32Array(0),
    hor: new Int32Array(0),
    down: new Int32Array(0),
    cols: new Int32Array(0),
    rows: new Int32Array(0),
    wraps: new Int32Array(0),
    widths: new Int32Array(0),
    scale: new Float32Array(0),
    rails: null,
    tw: 0,
    th: 0,
    outside: 0,
    cell: new Int32Array(0),
    dirty: new Uint8Array(0),
});
const num = (values, key, fallback) => (typeof values[key] === 'number' ? values[key] : fallback);
/** The detail asked for; AUTO is HIGH until its ladder steps it down (`AUTO.level`). */
export function detailOf(values) {
    const asked = values.detail;
    if (asked === 'medium' || asked === 'low' || asked === 'high')
        return asked;
    return LADDER[Math.min(LADDER.length - 1, Math.max(0, AUTO.level))];
}
export function minutesOf(values) {
    return Math.min(CYCLE_MINUTES.most, Math.max(CYCLE_MINUTES.least, num(values, 'minutes', CYCLE_MINUTES.default)));
}
/** The knobs the panes are made for: a change to any of them makes them all again. */
function layoutOf(values) {
    return `${parallelOf(values)} ${values.spread === 'step' ? 'step' : 'spread'} ${pbhOf(values)}`;
}
/** The moment the universe is at: the shared one, or SANDBOX's own (`./sandbox.ts`). */
export function momentOf(state) {
    return simNow(state?.root.sandbox.clock ?? CALM.clock, CYCLICAL_CLOCK.now());
}
/** Every pane at this moment: the first is this state, the others its `panes` (their buffers kept where they were). */
function build(state, values) {
    const now = momentOf(state);
    const first = buildPane(state, values, 0, now);
    const old = state?.panes ?? [];
    first.panes = Array.from({ length: parallelOf(values) - 1 }, (_, j) => buildPane(old[j] ?? null, values, j + 1, now));
    first.layout = layoutOf(values);
    return first;
}
/** Pane `i` at moment `now` (see `paneOf`). */
function buildPane(state, values, i, now) {
    const minutes = minutesOf(values);
    const detail = detailOf(values);
    const pane = paneOf(values, i);
    const { n, f } = cycleAt(now, minutes, pane.offset);
    // At the turn the next cycle is already made (at POINT B): it goes on from its first moment, so the turn costs nothing.
    const ready = state !== null && state.next !== null && state.next.n === n && state.detail === detail && state.minutes === minutes &&
        state.u === pane.u && state.share === pane.share && state.spread === pane.spread
        ? state.next
        : null;
    const cycle = ready?.cycle ?? makeCycle(pane.u, n, { detail, share: pane.share, spread: pane.spread });
    const rails = ready !== null ? advance(cycle, ready.rails, f) : stateAt(cycle, f, newState(cycle));
    const built = {
        n,
        minutes,
        detail,
        cycle,
        rails,
        tick: 0,
        density: state?.density ?? new Float32Array(0),
        gooCell: new Int32Array(cycle.goo.n),
        countW: -1,
        countH: -1,
        smoothed: state?.smoothed ?? new Float32Array(0),
        gooLayer: state?.gooLayer ?? new Uint32Array(0),
        gooBack: state?.gooBack ?? new Uint32Array(0),
        gooFrozen: state?.gooFrozen ?? new Float32Array(0),
        gooStale: true,
        band: 0,
        palette: null,
        ground: 0,
        matterLut: state?.matterLut ?? new Uint32Array(POTENTIAL_STEPS * BRIGHT_STEPS),
        gooLut: state?.gooLut ?? new Uint32Array(GOO_TONES.length),
        next: null,
        small: state?.small ?? newSmall(),
        smallNext: state?.smallNext ?? newSmall(),
        other: state?.other ?? new Uint32Array(0),
        ...pane,
        panes: state?.panes ?? [],
        layout: state?.layout ?? '',
        buf: state?.buf ?? new Uint32Array(0),
        countKey: '',
        coarse: state?.coarse ?? new Float32Array(0),
        root: state?.root ?? newRoot(),
    };
    if (f >= STILL_FROM)
        makeNext(built);
    return built;
}
/** The next cycle at its first moment (see `CyclicalState.next`). */
function makeNext(state) {
    const cycle = makeCycle(state.u, state.n + 1, { detail: state.detail, share: state.share, spread: state.spread });
    state.next = { n: state.n + 1, cycle, rails: stateAt(cycle, 0, newState(cycle)) };
}
export function stepCyclical(state, values, env) {
    const root = state.root;
    // AUTO's ladder times from the first step after a picture to the end of the next picture (what the thread does a frame).
    if (root.frameFrom < 0)
        root.frameFrom = CYCLICAL_CLOCK.perf();
    if (layoutOf(values) !== state.layout) {
        Object.assign(state, build(state, values));
        return;
    }
    const now = momentOf(state);
    const k = panesShown(state);
    steer(state, values, env, k);
    if (k === 1) {
        stepPane(state, values, env, 0, now, viewAt(env.w, env.h, camOf(state, 1)));
        return;
    }
    for (let i = 0; i < k; i += 1) {
        const box = paneBox(env.w, env.h, k, i);
        stepPane(i === 0 ? state : state.panes[i - 1], values, { ...env, w: box.bw, h: box.bh }, i, now, viewAt(box.bw, box.bh, HOME_CAM));
    }
}
/**
 * One pane moved on to moment `now`, on its grid (`env`: the pane's own buffer, `bw` by `bh`) through `view`. The goo moves a
 * sixteenth a step while time creeps; when it jumps (SANDBOX's speeds, the strip scrubbed, the glide back) all of it moves at
 * once, or it would trail behind the matter for half a second.
 */
function stepPane(state, values, env, i, now, view) {
    const minutes = minutesOf(values);
    const detail = detailOf(values);
    const { n, f } = cycleAt(now, minutes, state.offset);
    if (n !== state.n || detail !== state.detail || minutes !== state.minutes) {
        Object.assign(state, buildPane(state, values, i, now));
        return;
    }
    const creeping = state.rails.f >= 0 && f >= state.rails.f && f - state.rails.f < JUMP;
    advance(state.cycle, state.rails, f, creeping ? { part: state.tick % GOO_PARTS, parts: GOO_PARTS } : undefined);
    state.tick += 1;
    if (f >= STILL_FROM && state.next === null)
        makeNext(state);
    // Drawn small, the goo is counted on the universe's full-size grid (`drawSmall`): kept here as it moves, like the full-size
    // count, which starts again after. At full size the small count is let go, so the next zoom counts afresh.
    if (scaleAt(f) < 1) {
        state.countKey = '';
        if (state.rails.movedParts > 0)
            sliceSmall(state.small, state.rails, env.w, env.h, state.rails.movedPart, state.rails.movedParts);
        return;
    }
    state.small.rails = null;
    if (countGoo(state, env.w, env.h, view))
        return;
    if (state.rails.movedParts > 0)
        countSlice(state, view, env.w, env.h, state.rails.movedPart, state.rails.movedParts);
}
/**
 * How far through the cycle one step may go with the goo still moved a sixteenth at a time: x1 moves a 60-minute cycle about
 * 1/100,000 a step; past x10 or a scrub, the whole goo moves at once.
 */
const JUMP = 2e-4;
/**
 * The goo counted afresh when the grid isn't the one it was counted for (a new cycle, a new size, the camera moved); true when
 * it was.
 */
function countGoo(state, w, h, view) {
    if (state.countKey === view.key && state.countW === w && state.countH === h)
        return false;
    const squares = view.g === 1 ? w * h : view.cw * view.ch;
    if (state.density.length !== squares) {
        state.density = new Float32Array(squares);
        state.smoothed = new Float32Array(squares);
    }
    if (state.gooLayer.length !== w * h)
        state.gooLayer = new Uint32Array(w * h);
    state.density.fill(0);
    state.gooCell.fill(-1);
    state.countW = w;
    state.countH = h;
    state.countKey = view.key;
    state.gooStale = true;
    countSlice(state, view, w, h, 0, 1);
    return true;
}
/**
 * Every `parts`-th goo dot from `part` moved: those that changed cell move their count. Through a moved camera the universe
 * wraps (a dot just off one edge is on the other); at the home camera a dot off the screen stays off it, as before.
 */
function countSlice(state, view, w, h, part, parts) {
    const { s, ox, oy, ws, hs, g, cw } = view;
    const rails = state.rails;
    const density = state.density;
    const cell = state.gooCell;
    const n = state.cycle.goo.n;
    for (let i = part; i < n; i += parts) {
        let now = -1;
        if (rails.gooIn[i] !== 1) {
            let fx = rails.gooX[i] * s - ox;
            let fy = rails.gooY[i] * s - oy;
            if (fx <= -1)
                fx += ws;
            if (fy <= -1)
                fy += hs;
            const x = fx | 0;
            const y = fy | 0;
            if (x >= 0 && x < w && y >= 0 && y < h)
                now = g === 1 ? y * w + x : ((y / g) | 0) * cw + ((x / g) | 0);
        }
        const was = cell[i];
        if (now === was)
            continue;
        if (was >= 0)
            density[was] -= 1;
        if (now >= 0)
            density[now] += 1;
        cell[i] = now;
    }
}
function colours(state, palette, ground) {
    if (state.palette === palette && state.ground === ground)
        return;
    state.palette = palette;
    state.ground = ground;
    state.gooStale = true;
    const stops = RAMP.map((stop) => ({ p: stop.p, c: dye(palette, stop.name) }));
    for (let k = 0; k < POTENTIAL_STEPS; k += 1) {
        const p = k / (POTENTIAL_STEPS - 1);
        let j = 0;
        while (j < stops.length - 2 && p < stops[j + 1].p)
            j += 1;
        const a = stops[j];
        const b = stops[j + 1];
        const base = mix(b.c, a.c, (p - b.p) / (a.p - b.p));
        for (let m = 0; m < BRIGHT_STEPS; m += 1)
            state.matterLut[k * BRIGHT_STEPS + m] = shade(base, DIM + (GLOW * m) / (BRIGHT_STEPS - 1));
    }
    const floor = ground === 0 ? pixel(0, 0, 0) : ground;
    const ink = dye(palette, 'moon-ink');
    for (let k = 0; k < GOO_TONES.length; k += 1)
        state.gooLut[k] = mix(floor, ink, GOO_TONES[k]);
}
/** Where the universe falls on a grid of `w` by `h` cells: cells per unit, and the crop. */
export function viewOf(w, h) {
    const s = Math.max(w / W, h / H);
    return { s, ox: (W * s - w) / 2, oy: (H * s - h) / 2 };
}
/** A black hole's disc, in cells, from its mass, at this view (the same size on any screen). */
export function discOf(mass, s) {
    return Math.min(BIGGEST_DISC, (0.8 + 1.1 * Math.sqrt(mass)) * (s / 512));
}
/**
 * The goo's rows `y0` to `y1` (not included) into `layer`, from the counts `density`: smoothed a little (1-2-1 each way),
 * then cut to four tones with an ordered dither. Measured against every goo dot spread evenly, swallowed ones included, so
 * the sky darkens as the holes take it.
 */
function drawGoo(state, w, h, s, y0, y1, density, layer) {
    const goo = state.cycle.goo;
    const smoothed = state.smoothed;
    // The rows' own, and one each side for the smoothing down the screen.
    for (let y = Math.max(0, y0 - 1); y <= Math.min(h - 1, y1); y += 1) {
        const row = y * w;
        for (let x = 0; x < w; x += 1) {
            const left = x > 0 ? density[row + x - 1] : density[row + x];
            const right = x < w - 1 ? density[row + x + 1] : density[row + x];
            smoothed[row + x] = left + 2 * density[row + x] + right;
        }
    }
    // The even spread: every goo dot over the whole universe's cells (W*H*s*s), times the 4 and the 4 of the blur.
    const even = (goo.n / (W * H * s * s)) * 16;
    const full = even > 0 ? 1 / (even * GOO_FULL) : 0;
    const tones = GOO_TONES.length;
    for (let y = y0; y < y1; y += 1) {
        const row = y * w;
        const up = y > 0 ? row - w : row;
        const down = y < h - 1 ? row + w : row;
        const b = (y & 3) << 2;
        for (let x = 0; x < w; x += 1) {
            const sum = smoothed[up + x] + 2 * smoothed[row + x] + smoothed[down + x];
            const level = sum === 0 ? 0 : Math.min(tones, Math.floor(sum * full * tones + BAYER[b + (x & 3)]));
            layer[row + x] = level > 0 ? state.gooLut[level - 1] : 0;
        }
    }
}
/**
 * The goo zoomed in (`view.g` cells a square): counted on the coarse grain, smoothed 1-2-1 each way there, then read back at
 * every cell between the four nearest squares and cut to the same four tones with the same dither. So a knot's goo is the same
 * soft density at any zoom rather than a scatter of single dots. The whole of it each frame (the camera moves it anyway).
 */
function drawCoarse(state, view, w, h) {
    const { g, cw, ch, s } = view;
    const density = state.density;
    const across = state.smoothed;
    if (state.coarse.length !== cw * ch)
        state.coarse = new Float32Array(cw * ch);
    const coarse = state.coarse;
    for (let y = 0; y < ch; y += 1) {
        const row = y * cw;
        for (let x = 0; x < cw; x += 1) {
            const left = x > 0 ? density[row + x - 1] : density[row + x];
            const right = x < cw - 1 ? density[row + x + 1] : density[row + x];
            across[row + x] = left + 2 * density[row + x] + right;
        }
    }
    for (let y = 0; y < ch; y += 1) {
        const row = y * cw;
        const up = y > 0 ? row - cw : row;
        const down = y < ch - 1 ? row + cw : row;
        for (let x = 0; x < cw; x += 1)
            coarse[row + x] = across[up + x] + 2 * across[row + x] + across[down + x];
    }
    const even = (state.cycle.goo.n / (W * H * s * s)) * 16 * g * g;
    const full = even > 0 ? 1 / (even * GOO_FULL) : 0;
    const tones = GOO_TONES.length;
    const layer = state.gooLayer;
    const lut = state.gooLut;
    for (let y = 0; y < h; y += 1) {
        const gy = Math.min(ch - 1, Math.max(0, (y + 0.5) / g - 0.5));
        const y0 = Math.floor(gy);
        const y1 = Math.min(ch - 1, y0 + 1);
        const ty = gy - y0;
        const r0 = y0 * cw;
        const r1 = y1 * cw;
        const b = (y & 3) << 2;
        const row = y * w;
        for (let x = 0; x < w; x += 1) {
            const gx = Math.min(cw - 1, Math.max(0, (x + 0.5) / g - 0.5));
            const x0 = Math.floor(gx);
            const x1 = Math.min(cw - 1, x0 + 1);
            const tx = gx - x0;
            const top = coarse[r0 + x0] + (coarse[r0 + x1] - coarse[r0 + x0]) * tx;
            const bottom = coarse[r1 + x0] + (coarse[r1 + x1] - coarse[r1 + x0]) * tx;
            const sum = top + (bottom - top) * ty;
            const level = sum <= 0 ? 0 : Math.min(tones, Math.floor(sum * full * tones + BAYER[b + (x & 3)]));
            layer[row + x] = level > 0 ? lut[level - 1] : 0;
        }
    }
}
/**
 * A whole number's place in a fixed shuffle, 0 to 1: which matter dots stay when the universe is drawn small. A full mix: a
 * plain multiply kept every so-many dots of the lattice, and the kept ones stood in diagonal streaks.
 */
function rank(i) {
    let k = Math.imul(i ^ (i >>> 16), 0x7feb352d);
    k = Math.imul(k ^ (k >>> 15), 0x846ca68b);
    return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
}
/** A square's turn in the dissolve into the next cycle, 0 to 1 (a fixed scatter, so no pattern shows). */
function turnOf(x, y) {
    let k = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1);
    k = Math.imul(k ^ (k >>> 15), 0x85ebca6b);
    return ((k ^ (k >>> 13)) >>> 0) / 4294967296;
}
/** `v` folded into 0 to `span`. */
const fold = (v, span) => v - span * Math.floor(v / span);
/**
 * Every `parts`-th goo dot from `part` moved: those that changed square on the small count's grid move their count, and
 * mark their rows. Nothing while the count isn't for these rails and this screen (`drawSmall` then counts afresh).
 */
function sliceSmall(small, rails, w, h, part, parts) {
    const { s } = viewOf(w, h);
    const tw = Math.max(1, Math.ceil(W * s - 1e-9));
    const th = Math.max(1, Math.ceil(H * s - 1e-9));
    const n = rails.gooIn.length;
    if (small.rails !== rails || small.tw !== tw || small.th !== th || small.cell.length !== n)
        return;
    const count = small.count;
    const cell = small.cell;
    const dirty = small.dirty;
    const kx = tw / W;
    const ky = th / H;
    for (let i = part; i < n; i += parts) {
        let now = -1;
        if (rails.gooIn[i] !== 1) {
            const x = Math.min(tw - 1, rails.gooX[i] * kx) | 0;
            const y = Math.min(th - 1, rails.gooY[i] * ky) | 0;
            now = y * tw + x;
        }
        const was = cell[i];
        if (now === was)
            continue;
        if (was >= 0) {
            count[was] -= 1;
            dirty[(was / tw) | 0] = 1;
            small.outside -= 1;
        }
        if (now >= 0) {
            count[now] += 1;
            dirty[(now / tw) | 0] = 1;
            small.outside += 1;
        }
        cell[i] = now;
    }
}
/**
 * The universe drawn at `sigma` of its size (under 1), tiled across the screen (it is periodic), centred as at full size:
 * the zoom into the next cycle, and the new cycle spreading back out. The same goo, matter and holes as at full size:
 * - the goo counted on the universe's full-size grid, which never changes, and each screen square reading the patch of it
 *   that it covers, weighted as the full-size picture smooths it (1-2-1 each way at full size); so its tones are the
 *   full-size ones however small the universe is, and as the scale changes the patches slide smoothly over a grid that
 *   holds still. (Counted on a grid of the shrunken universe's own size, every whole square of change sorted the goo
 *   afresh, and a fifth of the screen flickered at once three times a second);
 * - the matter thinned to `sigma` squared (a fixed share, the same dots each frame), so the screen holds as many lit
 *   squares as at full size and not a solid sheet of them;
 * - every hole at every copy of it on the screen: its disc and its light shrink with it, until each is a dot of faint
 *   light, the size of dust. The six biggest bend what is behind them, every copy, while their rings are a square or more
 *   and there is anything outside the holes to bend (at Luke's POINT B there is none: "The holes take it too").
 */
// Through a camera (SANDBOX's zoom and pan): `cam` scales it further and moves its middle; at the home camera every number is
// the one it always was.
function drawSmall(state, small, cycle, rails, sigma, out, w, h, cam = HOME_CAM) {
    const { s } = viewOf(w, h);
    const ss = s * sigma * cam.z;
    const tw = Math.max(1, Math.ceil(W * s - 1e-9));
    const th = Math.max(1, Math.ceil(H * s - 1e-9));
    const goo = cycle.goo;
    const tones = GOO_TONES.length;
    // The goo on the full-size grid (counted afresh only for a new moment or screen; the steps keep it), and summed along the
    // rows that changed.
    if (!(small.rails === rails && small.tw === tw && small.th === th && small.cell.length === goo.n)) {
        if (small.count.length !== tw * th) {
            small.count = new Int32Array(tw * th);
            small.pre = new Int32Array((tw + 1) * th);
        }
        if (small.cell.length !== goo.n)
            small.cell = new Int32Array(goo.n);
        if (small.dirty.length !== th)
            small.dirty = new Uint8Array(th);
        small.count.fill(0);
        small.cell.fill(-1);
        small.dirty.fill(1);
        small.outside = 0;
        small.rails = rails;
        small.tw = tw;
        small.th = th;
        sliceSmall(small, rails, w, h, 0, 1);
    }
    const dirty = small.dirty;
    for (let y = 0; y < th; y += 1) {
        if (dirty[y] === 0)
            continue;
        dirty[y] = 0;
        const count = small.count;
        const pre = small.pre;
        const from = y * tw;
        const to = y * (tw + 1);
        pre[to] = 0;
        for (let x = 0; x < tw; x += 1)
            pre[to + x + 1] = pre[to + x] + count[from + x];
    }
    if (small.outside === 0)
        out.fill(0);
    else {
        // Each screen column's span of the grid: the squares it covers, [e0, e1), and one more each side for the smoothing.
        if (small.cols.length !== 4 * w)
            small.cols = new Int32Array(4 * w);
        if (small.rows.length !== 4 * h)
            small.rows = new Int32Array(4 * h);
        const per = 1 / (sigma * cam.z);
        const span = (k, size, cells, whole, middle, edges) => {
            const a = (((k - size / 2) / ss + middle) * cells) / whole;
            const e0 = Math.floor(a + 1e-9);
            const e1 = Math.max(e0 + 1, Math.floor(a + per + 1e-9));
            edges[4 * k] = e0 - 1;
            edges[4 * k + 1] = e0;
            edges[4 * k + 2] = e1;
            edges[4 * k + 3] = e1 + 1;
        };
        for (let x = 0; x < w; x += 1)
            span(x, w, tw, W, cam.x, small.cols);
        for (let y = 0; y < h; y += 1)
            span(y, h, th, H, cam.y, small.rows);
        // Along: each grid row's weighted sum over each screen column's span (an edge past the grid comes round: it is periodic).
        if (small.hor.length !== th * w) {
            small.hor = new Int32Array(th * w);
            small.down = new Int32Array((th + 1) * w);
        }
        const pre = small.pre;
        const hor = small.hor;
        const cols = small.cols;
        // An edge past the grid: how many whole rows round (`wraps`, counted once a column, with the four edges' signs) and where
        // in the row it lands (the edge itself, folded back into the grid).
        if (small.wraps.length !== w) {
            small.wraps = new Int32Array(w);
            small.widths = new Int32Array(w);
        }
        const wraps = small.wraps;
        const widths = small.widths;
        for (let x = 0; x < w; x += 1) {
            const c = 4 * x;
            widths[x] = cols[c + 2] - cols[c + 1];
            let q = 0;
            for (let j = 0; j < 4; j += 1) {
                const e = cols[c + j];
                const turns = Math.floor(e / tw);
                q += j === 0 || j === 1 ? -turns : turns;
                cols[c + j] = e - turns * tw;
            }
            wraps[x] = q;
        }
        for (let y = 0; y < th; y += 1) {
            const at = y * (tw + 1);
            const total = pre[at + tw];
            const row = y * w;
            for (let x = 0; x < w; x += 1) {
                const c = 4 * x;
                hor[row + x] = wraps[x] * total + pre[at + cols[c + 3]] - pre[at + cols[c]] + pre[at + cols[c + 2]] - pre[at + cols[c + 1]];
            }
        }
        // Down: those summed down each screen column, then each screen row's weighted span of them.
        const down = small.down;
        for (let x = 0; x < w; x += 1)
            down[x] = 0;
        for (let y = 0; y < th; y += 1) {
            const row = y * w;
            for (let x = 0; x < w; x += 1)
                down[row + w + x] = down[row + x] + hor[row + x];
        }
        // The weights: (2 cx + 2) across times (2 cy + 2) down (at full size, one square each way, the full size's 16), against
        // the even spread, to the tones: worked out once a column (`scale`) and once a row.
        const even = goo.n / (tw * th);
        const scale = small.scale.length === w ? small.scale : (small.scale = new Float32Array(w));
        for (let x = 0; x < w; x += 1)
            scale[x] = tones / ((2 * widths[x] + 2) * even * GOO_FULL);
        const last = th * w;
        const rows = small.rows;
        const lut = state.gooLut;
        for (let y = 0; y < h; y += 1) {
            const r = 4 * y;
            const b = (y & 3) << 2;
            const q0 = Math.floor(rows[r] / th);
            const q1 = Math.floor(rows[r + 1] / th);
            const q2 = Math.floor(rows[r + 2] / th);
            const q3 = Math.floor(rows[r + 3] / th);
            const o0 = (rows[r] - q0 * th) * w;
            const o1 = (rows[r + 1] - q1 * th) * w;
            const o2 = (rows[r + 2] - q2 * th) * w;
            const o3 = (rows[r + 3] - q3 * th) * w;
            const q = q3 - q0 + q2 - q1;
            const across = 1 / (2 * (rows[r + 2] - rows[r + 1]) + 2);
            const row = y * w;
            for (let x = 0; x < w; x += 1) {
                const sum = q * down[last + x] + down[o3 + x] - down[o0 + x] + down[o2 + x] - down[o1 + x];
                const level = sum <= 0 ? 0 : (sum * scale[x] * across + BAYER[b + (x & 3)]) | 0;
                out[row + x] = level <= 0 ? 0 : lut[(level > tones ? tones : level) - 1];
            }
        }
    }
    // The matter, thinned, at every copy.
    const pw = W * ss;
    const ph = H * ss;
    const keep = Math.min(1, sigma * cam.z * (sigma * cam.z));
    const lut = state.matterLut;
    let matterOut = false;
    for (let i = 0; i < cycle.matter.n; i += 1) {
        if (rails.matterIn[i] === 1)
            continue;
        matterOut = true;
        if (rank(i) >= keep)
            continue;
        const colour = lut[Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1)) * BRIGHT_STEPS + Math.round(Math.min(1, Math.sqrt(rails.friction[i] * BURN_FULL)) * (BRIGHT_STEPS - 1))];
        const x0 = fold((rails.matterX[i] - cam.x) * ss + w / 2, pw);
        const y0 = fold((rails.matterY[i] - cam.y) * ss + h / 2, ph);
        for (let y = y0; y < h; y += ph) {
            const row = (y | 0) * w;
            for (let x = x0; x < w; x += pw)
                out[row + (x | 0)] = colour;
        }
    }
    // The holes, at every copy: the six biggest bend first, then every disc and its light.
    const born = [];
    for (let k = 0; k < cycle.holes.length; k += 1)
        if (rails.holeMass[k] > 0)
            born.push(k);
    born.sort((a, b) => rails.holeMass[b] - rails.holeMass[a]);
    if (small.outside > 0 || matterOut) {
        for (let j = 0; j < Math.min(state.lenses, born.length); j += 1) {
            const k = born[j];
            const ring = discOf(rails.holeMass[k], ss) * RING;
            if (!(ring >= 1))
                continue;
            const x0 = fold((rails.holeX[k] - cam.x) * ss + w / 2, pw);
            const y0 = fold((rails.holeY[k] - cam.y) * ss + h / 2, ph);
            for (let cy = y0 - ph * Math.ceil(ring / ph); cy < h + ring; cy += ph) {
                for (let cx = x0 - pw * Math.ceil(ring / pw); cx < w + ring; cx += pw)
                    bendSky(out, w, h, cx, cy, ring);
            }
        }
    }
    for (const k of born) {
        const r = discOf(rails.holeMass[k], ss);
        const glow = Math.max(1, GLOW_LEAST * sigma, r * GLOW_SPAN);
        const reach = r + glow;
        const r2 = r * r;
        const reach2 = reach * reach;
        const x0 = fold((rails.holeX[k] - cam.x) * ss + w / 2, pw);
        const y0 = fold((rails.holeY[k] - cam.y) * ss + h / 2, ph);
        for (let cy = y0 - ph * Math.ceil(reach / ph); cy < h + reach; cy += ph) {
            const ya = Math.max(0, Math.floor(cy - reach));
            const yb = Math.min(h - 1, Math.ceil(cy + reach));
            if (ya > yb)
                continue;
            for (let cx = x0 - pw * Math.ceil(reach / pw); cx < w + reach; cx += pw) {
                const xa = Math.max(0, Math.floor(cx - reach));
                const xb = Math.min(w - 1, Math.ceil(cx + reach));
                for (let y = ya; y <= yb; y += 1) {
                    const dy = y + 0.5 - cy;
                    const row = y * w;
                    for (let x = xa; x <= xb; x += 1) {
                        const dx = x + 0.5 - cx;
                        const d2 = dx * dx + dy * dy;
                        if (d2 <= r2)
                            out[row + x] = HOLE;
                        else if (d2 < reach2 && out[row + x] === 0) {
                            const fade = 1 - (Math.sqrt(d2) - r) / glow;
                            const level = Math.min(tones, Math.floor(fade * fade * tones + BAYER[((y & 3) << 2) + (x & 3)] - 0.25));
                            if (level > 0)
                                out[row + x] = state.gooLut[level - 1];
                        }
                    }
                }
            }
        }
    }
}
export function renderCyclical(state, pixels, palette, env, values) {
    // The realm's pulse is read once for the frame, so it lands on the same frame in every pane. Under reduced motion there is
    // none (coordinator-1206): the one still frame (`env.still`) would otherwise keep a pulse caught in it until the next knob.
    // It stays on the real clock whatever SANDBOX's time does (coordinator-1206: no flicker sixty times a minute at x1M).
    const pulse = env.still === true ? 0 : realmPulse(CYCLICAL_CLOCK.now());
    const k = panesShown(state);
    if (k === 1) {
        renderPane(state, pixels, palette, env, pulse, viewAt(env.w, env.h, camOf(state, 1)), true);
        watchFrame(state, values);
        return;
    }
    const { w, h } = env;
    for (let i = 0; i < k; i += 1) {
        const pane = i === 0 ? state : state.panes[i - 1];
        const { x0, pw, turned, bw, bh } = paneBox(w, h, k, i);
        if (pane.buf.length !== bw * bh)
            pane.buf = new Uint32Array(bw * bh);
        const buf = pane.buf;
        renderPane(pane, buf, palette, { ...env, w: bw, h: bh }, pulse, viewAt(bw, bh, HOME_CAM), false);
        if (turned) {
            // On its side: the pane's column x is the buffer's row x.
            for (let y = 0; y < h; y += 1) {
                const row = y * w + x0;
                for (let x = 0; x < pw; x += 1)
                    pixels[row + x] = buf[x * bw + y];
            }
        }
        else
            for (let y = 0; y < h; y += 1)
                pixels.set(buf.subarray(y * bw, y * bw + pw), y * w + x0);
    }
    // The panes' dividers: a dotted line in the theme's ink, every other cell down the first column of each pane after the first
    // (a tile line, not a drawing).
    const ink = mix(state.ground === 0 ? pixel(0, 0, 0) : state.ground, dye(palette, 'moon-ink'), DIVIDER);
    for (let i = 1; i < k; i += 1) {
        const x = paneBox(w, h, k, i).x0;
        for (let y = 0; y < h; y += 2)
            pixels[y * w + x] = ink;
    }
    watchFrame(state, values);
}
/** How far from the ground toward moon-ink the panes' dotted dividers are. */
const DIVIDER = 0.6;
/**
 * AUTO's ladder (`AUTO`): this frame's time (from its first step to the end of its picture) is fed to the governor, which says
 * when DETAIL steps down or back up.
 */
function watchFrame(state, values) {
    const root = state.root;
    const from = root.frameFrom;
    root.frameFrom = -1;
    if (!AUTO.on || values === undefined || values.detail !== 'auto' || from < 0)
        return;
    // SANDBOX's own time (x1M, a scrub, WATCH THE CYCLE) and the glide back move the whole sky at once each frame: not the calm
    // background's cost, so not counted (and the gap they leave starts the governor's window afresh: `JUMP_MS`).
    if (root.sandbox.on || gliding(root.sandbox.clock, CYCLICAL_CLOCK.now()))
        return;
    const t = CYCLICAL_CLOCK.perf();
    const moved = feed(GOVERNOR, t - from, t);
    if (moved !== null)
        AUTO.level = moved;
}
/** A position on the screen and its copies one universe away each side, those within `reach` of the screen (`size` wide). */
function copiesOf(c, span, size, reach, free) {
    if (!free)
        return [c];
    const c0 = fold(c, span);
    const out = [];
    for (const v of [c0 - span, c0, c0 + span])
        if (v + reach >= 0 && v - reach < size)
            out.push(v);
    return out;
}
/**
 * One black hole: a black disc of radius `r` with a faint glow of light round it (the light that circles just outside it),
 * fading out over a few cells and dithered like the goo, so it reads as light, not a drawn line; it only lights empty sky.
 * `lit`: the realm's pulse, lightening the ring toward `bright`, most next to the disc (light only).
 */
function drawHole(state, pixels, w, h, cx, cy, r, lit, bright, floor) {
    const tones = GOO_TONES.length;
    const span = Math.max(GLOW_LEAST, r * GLOW_SPAN);
    const out = r + span;
    const x0 = Math.max(0, Math.floor(cx - out));
    const x1 = Math.min(w - 1, Math.ceil(cx + out));
    const y0 = Math.max(0, Math.floor(cy - out));
    const y1 = Math.min(h - 1, Math.ceil(cy + out));
    const r2 = r * r;
    const out2 = out * out;
    for (let y = y0; y <= y1; y += 1) {
        const dy = y + 0.5 - cy;
        for (let x = x0; x <= x1; x += 1) {
            const dx = x + 0.5 - cx;
            const d2 = dx * dx + dy * dy;
            if (d2 <= r2)
                pixels[y * w + x] = HOLE;
            else if (d2 < out2) {
                const fade = 1 - (Math.sqrt(d2) - r) / span;
                if (pixels[y * w + x] === 0) {
                    const level = Math.min(tones, Math.floor(fade * fade * tones + BAYER[((y & 3) << 2) + (x & 3)] - 0.25));
                    if (level > 0)
                        pixels[y * w + x] = state.gooLut[level - 1];
                }
                if (lit > 0)
                    pixels[y * w + x] = mix(pixels[y * w + x] === 0 ? floor : pixels[y * w + x], bright, lit * fade);
            }
        }
    }
}
/** A matter dot at the KNOT rung: a small smudge of its light, `r` cells round, thinning out to its edge by the dither. */
function smudgeAt(pixels, w, h, cx, cy, r, colour) {
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(w - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(h - 1, Math.ceil(cy + r));
    const r2 = r * r;
    for (let y = y0; y <= y1; y += 1) {
        const dy = y + 0.5 - cy;
        const b = (y & 3) << 2;
        for (let x = x0; x <= x1; x += 1) {
            const dx = x + 0.5 - cx;
            const d2 = dx * dx + dy * dy;
            if (d2 >= r2)
                continue;
            const fade = 1 - d2 / r2;
            if (fade * fade > BAYER[b + (x & 3)])
                pixels[y * w + x] = colour;
        }
    }
}
/** The stirring's heat at a place in the universe, 0 to 1. */
function heatAt(heat, x, y) {
    const v = heat[Math.min(HEAT_H - 1, ((y / H) * HEAT_H) | 0) * HEAT_W + Math.min(HEAT_W - 1, ((x / W) * HEAT_W) | 0)];
    return v > 1 ? 1 : v;
}
/**
 * One pane drawn into `pixels`, `env.w` by `env.h`, through `view`; `pulse`: the realm's pulse this frame (0 to 1). `main`: the
 * one universe on the screen, which alone carries your pokes.
 */
function renderPane(state, pixels, palette, env, pulse, view, main) {
    const { w, h } = env;
    colours(state, palette, env.ground ?? 0);
    const { s, ox, oy, ws, hs, free } = view;
    const rails = state.rails;
    const cycle = state.cycle;
    const cam = { x: view.cx, y: view.cy, z: view.z };
    // Smaller than full size: the zoom into the next cycle (and, through its last frames, the next cycle showing through the
    // dust square by square), or the new cycle spreading back out.
    const sigma = scaleAt(rails.f);
    if (sigma < 1) {
        drawSmall(state, state.small, cycle, rails, sigma, pixels, w, h, cam);
        const next = state.next;
        if (rails.f >= DISSOLVE_FROM && next !== null) {
            if (state.other.length !== w * h)
                state.other = new Uint32Array(w * h);
            const other = state.other;
            drawSmall(state, state.smallNext, next.cycle, next.rails, sigma, other, w, h, cam);
            const u = (rails.f - DISSOLVE_FROM) / (1 - DISSOLVE_FROM);
            for (let y = 0; y < h; y += 1)
                for (let x = 0; x < w; x += 1)
                    if (turnOf(x, y) < u)
                        pixels[y * w + x] = other[y * w + x];
        }
        state.gooStale = true;
        return;
    }
    countGoo(state, w, h, view);
    if (view.g > 1)
        drawCoarse(state, view, w, h);
    else if (state.gooStale) {
        drawGoo(state, w, h, s, 0, h, state.density, state.gooLayer);
        state.gooStale = false;
        state.band = 0;
    }
    else {
        // A round of bands drawn behind from counts frozen at its start, then swapped in whole (Luke's scan lines, above).
        const band = state.band;
        if (band === 0) {
            if (state.gooFrozen.length !== state.density.length)
                state.gooFrozen = new Float32Array(state.density.length);
            state.gooFrozen.set(state.density);
            if (state.gooBack.length !== w * h)
                state.gooBack = new Uint32Array(w * h);
        }
        drawGoo(state, w, h, s, Math.floor((band * h) / GOO_PARTS), Math.floor(((band + 1) * h) / GOO_PARTS), state.gooFrozen, state.gooBack);
        state.band = (band + 1) % GOO_PARTS;
        if (state.band === 0) {
            const shown = state.gooLayer;
            state.gooLayer = state.gooBack;
            state.gooBack = shown;
        }
    }
    pixels.set(state.gooLayer);
    // The matter: colour by what it has left, brightness by how hard it burns now (and how hard you stirred it, POINTER's
    // FRICTION). Zoomed in to the KNOT rung each dot is a small smudge of light, a galaxy seen from afar.
    const lut = state.matterLut;
    const heat = main && state.root.heated ? state.root.heat : null;
    const smudge = view.z >= ZOOM.smudgeFrom ? ZOOM.smudge * view.z : 0;
    for (let i = 0; i < cycle.matter.n; i += 1) {
        if (rails.matterIn[i] === 1)
            continue;
        let fx = rails.matterX[i] * s - ox;
        let fy = rails.matterY[i] * s - oy;
        if (fx <= -1)
            fx += ws;
        if (fy <= -1)
            fy += hs;
        let x = 0;
        let y = 0;
        if (smudge === 0) {
            x = fx | 0;
            y = fy | 0;
            if (x < 0 || x >= w || y < 0 || y >= h)
                continue;
        }
        else if ((fx > w + smudge && fx - ws < -smudge) || (fy > h + smudge && fy - hs < -smudge))
            continue;
        let burn = rails.friction[i];
        if (heat !== null)
            burn += heatAt(heat, rails.matterX[i], rails.matterY[i]) * POKE.burn;
        const k = Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1));
        const m = Math.round(Math.min(1, Math.sqrt(burn * BURN_FULL)) * (BRIGHT_STEPS - 1));
        const colour = lut[k * BRIGHT_STEPS + m];
        if (smudge === 0)
            pixels[y * w + x] = colour;
        else
            for (const sx of copiesOf(fx, ws, w, smudge, true))
                for (const sy of copiesOf(fy, hs, h, smudge, true))
                    smudgeAt(pixels, w, h, sx, sy, smudge, colour);
    }
    // The black holes: the biggest few bend what is behind them, then every hole is a black disc with a faint glow of light
    // round it, so that at POINT B, with the goo and the matter all taken, the holes are what is left to see (Luke: "The holes
    // take it too": "at POINT B the sky is dark, with only the holes left"). Through a moved camera, at each copy that shows.
    const born = [];
    for (let k = 0; k < cycle.holes.length; k += 1)
        if (rails.holeMass[k] > 0)
            born.push(k);
    born.sort((a, b) => rails.holeMass[b] - rails.holeMass[a]);
    const lensed = born.slice(0, Math.min(state.lenses, born.length));
    const also = state.lensAlso ?? -1;
    if (also >= 0 && rails.holeMass[also] > 0 && !lensed.includes(also))
        lensed.push(also);
    for (const k of lensed) {
        const ring = discOf(rails.holeMass[k], s) * RING;
        for (const cx of copiesOf(rails.holeX[k] * s - ox, ws, w, ring, free))
            for (const cy of copiesOf(rails.holeY[k] * s - oy, hs, h, ring, free))
                bendSky(pixels, w, h, cx, cy, ring);
    }
    // Never from POINT B on: the universe holds truly still there (B3, B7).
    const lit = rails.f < STILL_FROM ? pulse * PULSE : 0;
    const bright = dye(palette, PULSE_DYE);
    const floor = state.ground === 0 ? pixel(0, 0, 0) : state.ground;
    for (const k of born) {
        const r = discOf(rails.holeMass[k], s);
        const reach = r + Math.max(GLOW_LEAST, r * GLOW_SPAN);
        for (const cx of copiesOf(rails.holeX[k] * s - ox, ws, w, reach, free))
            for (const cy of copiesOf(rails.holeY[k] * s - oy, hs, h, reach, free))
                drawHole(state, pixels, w, h, cx, cy, r, lit, bright, floor);
    }
    // Your black holes (POINTER's BLACK HOLE): the same disc and light, growing, then fading back.
    if (main) {
        const real = CYCLICAL_CLOCK.now();
        for (const poke of state.root.pokes) {
            if (poke.kind !== 'hole')
                continue;
            const mass = pokeMass(real - poke.at);
            if (!(mass > 0))
                continue;
            const r = discOf(mass, s);
            const reach = r + Math.max(GLOW_LEAST, r * GLOW_SPAN);
            for (const cx of copiesOf(poke.x * s - ox, ws, w, reach, true))
                for (const cy of copiesOf(poke.y * s - oy, hs, h, reach, true))
                    drawHole(state, pixels, w, h, cx, cy, r, lit, bright, floor);
        }
    }
}
export function cyclicalMeters(state) {
    const rails = state.rails;
    return [
        { id: 'entropy', label: 'ENTROPY', value: Math.round(rails.entropy * 100), most: 100 },
        { id: 'potential', label: 'POTENTIAL', value: Math.round(rails.potentialLeft * 100), most: 100 },
        { id: 'friction', label: 'FRICTION', value: Math.round(rails.frictionNow * 100), most: 100 },
        { id: 'cycle', label: 'CYCLE', value: state.n, most: Math.max(1, state.n) },
        // What AUTO (or the reader) drew it at: HIGH 3, MEDIUM 2, LOW 1.
        { id: 'detail', label: 'DETAIL', value: LADDER.length - LADDER.indexOf(state.detail), most: LADDER.length },
    ];
}
/** POINTER's choice on the calm background. */
export function pointerOf(values) {
    return values.pointer === 'hole' ? 'hole' : values.pointer === 'ignore' ? 'ignore' : 'friction';
}
/** A cell of the screen as a place in the universe, through a view. */
export function cellToUniverse(view, x, y) {
    return { x: fold((x + view.ox) / view.s, W), y: fold((y + view.oy) / view.s, H) };
}
/** The nearest way round between two places along a periodic side. */
const nearOn = (d, span) => d - span * Math.round(d / span);
/** A poke kept: the newest last, the oldest let go past `POKE.most` (your holes, at most twelve, kept among them). */
function addPoke(root, poke) {
    root.pokes.push(poke);
    if (poke.kind === 'hole') {
        const holes = root.pokes.filter((p) => p.kind === 'hole');
        if (holes.length > 12)
            root.pokes.splice(root.pokes.indexOf(holes[0]), 1);
    }
    while (root.pokes.length > POKE.most) {
        const first = root.pokes.findIndex((p) => p.kind === 'friction');
        root.pokes.splice(first < 0 ? 0 : first, 1);
    }
}
/** FRICTION stirred at a cell: a new point of heat, unless the last one is close by and fresh (`POKE.gap`). */
function stir(root, view, x, y, real, force = false) {
    const at = cellToUniverse(view, x, y);
    let last = null;
    for (let i = root.pokes.length - 1; i >= 0; i -= 1) {
        if (root.pokes[i].kind === 'friction') {
            last = root.pokes[i];
            break;
        }
    }
    if (!force && last !== null && real - last.at < 250 && Math.hypot(nearOn(at.x - last.x, W), nearOn(at.y - last.y, H)) < POKE.gap / view.z)
        return;
    addPoke(root, { kind: 'friction', x: at.x, y: at.y, at: real });
}
/** The stirring's heat laid on its grid again (it fades as the pokes do), and the pokes that have faded let go. */
function heatUp(root, real) {
    root.pokes = root.pokes.filter((p) => real - p.at < POKE.fade);
    const heat = root.heat;
    heat.fill(0);
    let any = false;
    const reach = POKE.reach;
    for (const poke of root.pokes) {
        if (poke.kind !== 'friction')
            continue;
        const fade = pokeFade(real - poke.at);
        if (!(fade > 0))
            continue;
        any = true;
        const hx = (poke.x / W) * HEAT_W;
        const hy = (poke.y / H) * HEAT_H;
        const bx = Math.floor(hx);
        const by = Math.floor(hy);
        for (let dy = -reach; dy <= reach; dy += 1) {
            for (let dx = -reach; dx <= reach; dx += 1) {
                const ex = bx + dx + 0.5 - hx;
                const ey = by + dy + 0.5 - hy;
                const d2 = (ex * ex + ey * ey) / (reach * reach);
                if (d2 >= 1)
                    continue;
                const cell = fold(by + dy, HEAT_H) * HEAT_W + fold(bx + dx, HEAT_W);
                heat[cell] += fade * (1 - d2);
            }
        }
    }
    root.heated = any;
}
/** The camera eased toward where it was sent (`camTo`): a share of the way each step, the zoom on its logarithm. */
function easeCam(root) {
    const c = root.cam;
    const t = root.camTo;
    if (c.x === t.x && c.y === t.y && c.z === t.z)
        return;
    const lz = Math.log(c.z);
    const lt = Math.log(t.z);
    const dx = nearOn(t.x - c.x, W);
    const dy = nearOn(t.y - c.y, H);
    if (Math.abs(lt - lz) < 1e-3 && Math.abs(dx) < 1e-5 && Math.abs(dy) < 1e-5) {
        root.cam = { ...t };
        return;
    }
    root.cam = { x: fold(c.x + dx * ZOOM.ease, W), y: fold(c.y + dy * ZOOM.ease, H), z: Math.exp(lz + (lt - lz) * ZOOM.ease) };
}
/**
 * Each step, before the panes move: LOOK's drag pans the view (SANDBOX), FRICTION's stirring lays heat where the pointer goes
 * (the calm background's POINTER, or SANDBOX's tool), the camera eases, the pokes fade.
 */
function steer(state, values, env, k) {
    const root = state.root;
    const real = CYCLICAL_CLOCK.now();
    const p = env.pointer;
    const mode = root.sandbox.on ? root.sandbox.tool : pointerOf(values);
    if (k === 1 && p !== null && p.down) {
        if (mode === 'look') {
            if (root.sandbox.on && root.drag !== null) {
                const v = viewAt(env.w, env.h, root.cam);
                const x = fold(root.cam.x - (p.x - root.drag.x) / v.s, W);
                const y = fold(root.cam.y - (p.y - root.drag.y) / v.s, H);
                root.cam = { x, y, z: root.cam.z };
                root.camTo = { x, y, z: root.camTo.z };
            }
            root.drag = { x: p.x, y: p.y };
        }
        else if (mode === 'friction') {
            const v = viewAt(env.w, env.h, root.cam);
            for (const point of env.trail ?? [])
                stir(root, v, point.x, point.y, real);
            stir(root, v, p.x, p.y, real);
        }
    }
    else
        root.drag = null;
    easeCam(root);
    if (root.pokes.length > 0 || root.heated)
        heatUp(root, real);
}
/** The camera sent `by` times closer (or further) about a cell, keeping the place under it where it is. */
function zoomAbout(root, env, by, px, py) {
    const base = Math.max(env.w / W, env.h / H);
    const t = root.camTo;
    const z = Math.min(ZOOM.most, Math.max(1, t.z * by));
    // Zoomed all the way out on the calm background, the view goes home (it has no other way to pan back).
    if (z <= 1 && !root.sandbox.on) {
        root.camTo = { ...HOME_CAM };
        return;
    }
    const ux = t.x + (px - env.w / 2) / (base * t.z);
    const uy = t.y + (py - env.h / 2) / (base * t.z);
    root.camTo = { x: fold(ux - (px - env.w / 2) / (base * z), W), y: fold(uy - (py - env.h / 2) / (base * z), H), z };
}
/**
 * The window's keys and the page's: SANDBOX's state (`sandbox {...}`, from `./sandbox.ts`); the wheel over the bare desk zooms
 * where the pointer is, + and - zoom at the middle, the arrows pan a tenth of the screen, ESC (`wide`) goes home. The camera is
 * for the one universe on the screen only.
 */
export function actCyclical(state, action, env) {
    const root = state.root;
    const sandbox = readSandboxAction(action);
    if (sandbox !== null) {
        const was = root.sandbox;
        root.sandbox = sandbox;
        // WATCH THE CYCLE starting: the camera pulls back to see the web form. Leaving SANDBOX: back home with the moment.
        const watch = sandbox.clock.watch;
        if (watch !== null && (was.clock.watch === null || was.clock.watch.to !== watch.to))
            root.camTo = { ...HOME_CAM };
        if (was.on && !sandbox.on)
            root.camTo = { ...HOME_CAM };
        if (!sandbox.on || sandbox.tool !== 'look')
            root.drag = null;
        return;
    }
    if (panesShown(state) !== 1)
        return;
    const p = env.pointer;
    const mid = { x: env.w / 2, y: env.h / 2 };
    const base = Math.max(env.w / W, env.h / H);
    const step = (dx, dy) => {
        const t = root.camTo;
        root.camTo = { x: fold(t.x + (dx * env.w) / (base * t.z), W), y: fold(t.y + (dy * env.h) / (base * t.z), H), z: t.z };
    };
    if (action === 'wheel-in')
        zoomAbout(root, env, ZOOM.step, p?.x ?? mid.x, p?.y ?? mid.y);
    else if (action === 'wheel-out')
        zoomAbout(root, env, 1 / ZOOM.step, p?.x ?? mid.x, p?.y ?? mid.y);
    else if (action === 'zoom-in')
        zoomAbout(root, env, ZOOM.step, mid.x, mid.y);
    else if (action === 'zoom-out')
        zoomAbout(root, env, 1 / ZOOM.step, mid.x, mid.y);
    else if (action === 'left')
        step(-0.1, 0);
    else if (action === 'right')
        step(0.1, 0);
    else if (action === 'up')
        step(0, -0.1);
    else if (action === 'down')
        step(0, 0.1);
    else if (action === 'wide')
        root.camTo = { ...HOME_CAM };
}
/** A press on the bare background: POINTER's poke (calm), or SANDBOX's tool. With PARALLEL's panes it leaves them alone. */
export function pressCyclical(state, x, y, values, env) {
    const root = state.root;
    if (panesShown(state) !== 1)
        return;
    const mode = root.sandbox.on ? root.sandbox.tool : pointerOf(values);
    const view = viewAt(env.w, env.h, root.cam);
    const real = CYCLICAL_CLOCK.now();
    if (mode === 'hole') {
        const at = cellToUniverse(view, x, y);
        addPoke(root, { kind: 'hole', x: at.x, y: at.y, at: real });
    }
    else if (mode === 'friction')
        stir(root, view, x, y, real, true);
}
/** A black hole's mass in suns, in words: `3.1 MILLION SUNS`, `300,000 SUNS`. */
export function sunsOf(mass) {
    const n = mass * SUNS_PER_MASS;
    if (n >= 1e9)
        return `${(n / 1e9).toFixed(1)} BILLION SUNS`;
    if (n >= 1e6)
        return `${(n / 1e6).toFixed(1)} MILLION SUNS`;
    return `${(Math.round(n / 1000) * 1000).toLocaleString('en-US')} SUNS`;
}
/**
 * The hover label's words for what is under a cell (SPEC-starfield-3, "the hover label"), or null where there is nothing to
 * name: a black hole (`BLACK HOLE · 3.1 MILLION SUNS · SWALLOWING`; yours: `BLACK HOLE · YOURS · ...`), else a knot of the web
 * (`KNOT 41 · FRICTION · 12 SUNS BURNING`). A knot is the matter one primordial hole will swallow, gathered round it (B5), so it
 * is numbered by that hole. While the universe is drawn small (the zoom at the turn, the spreading after it), the phase alone.
 */
export const KNOT = { reach: 5, dense: 2, least: 3, burning: 0.1, near: 0.01 };
export function probeCyclical(state, x, y, env) {
    if (panesShown(state) !== 1)
        return null;
    const rails = state.rails;
    const cycle = state.cycle;
    const phase = phaseAt(rails.f);
    if (scaleAt(rails.f) < 1)
        return phase.word;
    const view = viewAt(env.w, env.h, state.root.cam);
    const at = cellToUniverse(view, x, y);
    const cells = (ux, uy) => Math.hypot(nearOn(ux - at.x, W), nearOn(uy - at.y, H)) * view.s;
    const real = CYCLICAL_CLOCK.now();
    for (const poke of state.root.pokes) {
        if (poke.kind !== 'hole')
            continue;
        const age = real - poke.at;
        const mass = pokeMass(age);
        if (!(mass > 0))
            continue;
        if (cells(poke.x, poke.y) <= Math.max(discOf(mass, view.s), 1) + 1.5)
            return `BLACK HOLE · YOURS · ${sunsOf(mass)} · ${pokeFade(age) < 0.5 ? 'FADING' : 'GROWING'}`;
    }
    let best = -1;
    let bestD = Infinity;
    for (let k = 0; k < cycle.holes.length; k += 1) {
        if (!(rails.holeMass[k] > 0))
            continue;
        const d = cells(rails.holeX[k], rails.holeY[k]);
        if (d <= Math.max(discOf(rails.holeMass[k], view.s), 1) + 1.5 && d < bestD) {
            best = k;
            bestD = d;
        }
    }
    if (best >= 0) {
        const list = cycle.takes[best];
        const counted = rails.holeCounted[best];
        const t = rails.t;
        const doing = rails.f >= STILL_FROM
            ? 'STILL'
            : (counted < list.length && list[counted] - t < KNOT.near) || (counted > 0 && t - list[counted - 1] < KNOT.near)
                ? 'SWALLOWING'
                : 'QUIET';
        return `BLACK HOLE · ${sunsOf(rails.holeMass[best])} · ${doing}`;
    }
    // A knot: enough matter round the pointer, against the even spread, to be one; numbered by the hole most of it will fall into.
    const reach = (KNOT.reach / view.s) * Math.sqrt(view.z);
    const owners = new Map();
    let near = 0;
    for (let i = 0; i < cycle.matter.n; i += 1) {
        if (rails.matterIn[i] === 1)
            continue;
        if (Math.hypot(nearOn(rails.matterX[i] - at.x, W), nearOn(rails.matterY[i] - at.y, H)) > reach)
            continue;
        near += 1;
        owners.set(cycle.owner[i], (owners.get(cycle.owner[i]) ?? 0) + 1);
    }
    const expected = (cycle.matter.n * Math.PI * reach * reach) / (W * H);
    if (near < Math.max(KNOT.least, expected * KNOT.dense))
        return null;
    let owner = -1;
    let most = 0;
    for (const [h, count] of owners)
        if (count > most)
            [owner, most] = [h, count];
    let burning = 0;
    for (let i = 0; i < cycle.matter.n; i += 1)
        if (cycle.owner[i] === owner && rails.matterIn[i] !== 1 && rails.friction[i] >= KNOT.burning)
            burning += 1;
    const early = phase.id === 'open' || phase.id === 'pbh' || phase.id === 'dark' || rails.t < IGNITE.from;
    const suns = burning > 0 ? `${burning} ${burning === 1 ? 'SUN' : 'SUNS'} BURNING` : early ? 'NO SUNS YET' : 'ALL SUNS SPENT';
    return `KNOT ${owner + 1} · ${phase.word} · ${suns}`;
}
/**
 * The matter dot drawn nearest a cell, within `reach` cells, or -1 (push 2a: the dot the wheel dives into at the cosmos's
 * deepest zoom). The one universe on the screen only, at its full size: with PARALLEL's panes, or once the universe is drawn
 * small at the end of its cycle, there is no dive.
 */
export function dotUnder(state, x, y, env, reach) {
    if (panesShown(state) !== 1 || scaleAt(state.rails.f) < 1)
        return -1;
    const rails = state.rails;
    const view = viewAt(env.w, env.h, state.root.cam);
    const at = cellToUniverse(view, x, y);
    let best = -1;
    let bestD = reach;
    for (let i = 0; i < state.cycle.matter.n; i += 1) {
        if (rails.matterIn[i] === 1)
            continue;
        const d = Math.hypot(nearOn(rails.matterX[i] - at.x, W), nearOn(rails.matterY[i] - at.y, H)) * view.s;
        if (d < bestD) {
            best = i;
            bestD = d;
        }
    }
    return best;
}
/**
 * D9 (a), the prefetch: the dots within `reach` cells of (x, y), by the same rules as `dotUnder`, written into the caller's
 * columns (their index and where they lie on the screen, in cells): the nearest `idx.length` of them, when more lie within
 * reach. Returns how many.
 */
export function dotsNear(state, x, y, env, reach, idx, sx, sy) {
    if (panesShown(state) !== 1 || scaleAt(state.rails.f) < 1)
        return 0;
    const rails = state.rails;
    const view = viewAt(env.w, env.h, state.root.cam);
    const at = cellToUniverse(view, x, y);
    const most = Math.min(idx.length, sx.length, sy.length);
    let n = 0;
    for (let i = 0; i < state.cycle.matter.n; i += 1) {
        if (rails.matterIn[i] === 1)
            continue;
        const dx = nearOn(rails.matterX[i] - at.x, W) * view.s;
        const dy = nearOn(rails.matterY[i] - at.y, H) * view.s;
        const d = dx * dx + dy * dy;
        if (d > reach * reach)
            continue;
        let k = n;
        if (n === most) {
            // Full: this dot takes the place of the farthest kept, if it is nearer.
            let far = -1;
            for (let j = 0; j < most; j += 1) {
                const fd = (sx[j] - x) * (sx[j] - x) + (sy[j] - y) * (sy[j] - y);
                if (fd > far) {
                    far = fd;
                    k = j;
                }
            }
            if (!(d < far))
                continue;
        }
        else
            n += 1;
        idx[k] = i;
        sx[k] = x + dx;
        sy[k] = y + dy;
    }
    return n;
}
/** The camera put round dot `i` at zoom `z` at once, no glide (push 2a: the climb back out of a galaxy lands on its dot). */
export function centreOnDot(state, i, z) {
    const cam = { x: state.rails.matterX[i], y: state.rails.matterY[i], z: Math.min(ZOOM.most, z) };
    state.root.cam = { ...cam };
    state.root.camTo = { ...cam };
}
export const cyclicalEngine = {
    id: 'cyclical',
    cell: (values) => num(values, 'cell', 3),
    rate: () => 30,
    init: (_env, values) => build(null, values),
    step: (state, values, env) => stepCyclical(state, values, env),
    render: (state, values, pixels, palette, env) => renderCyclical(state, pixels, palette, env, values),
    action: (state, action, _values, env) => actCyclical(state, action, env),
    press: (state, x, y, values, env) => pressCyclical(state, x, y, values, env),
    probe: (state, x, y, _values, env) => probeCyclical(state, x, y, env),
    meters: (state) => cyclicalMeters(state),
    // The still frame is the moment now: nothing to settle.
    stillSteps: 1,
};
