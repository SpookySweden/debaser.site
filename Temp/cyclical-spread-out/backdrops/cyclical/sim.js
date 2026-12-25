"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cyclicalEngine = exports.webOvalOf = exports.webColours = exports.webSeenIn = exports.webInkOf = exports.dotZoom = exports.allMeetings = exports.keptMeetings = exports.KNOT = exports.keyReach = exports.AIM = exports.RESTS = exports.GRIP = exports.focusDot = exports.seenZoom = exports.UNIVERSE_LY = exports.SWARM_FROM = exports.STAMP_NOW = exports.stampsAgain = exports.STAMP_LOOK = exports.goingNow = exports.topInk = exports.TONE_STEP = exports.sizeOf = exports.sizeStepOf = exports.traitOf = exports.TRAIT_PLAIN = exports.grownOf = exports.DISC = exports.spreadOf = exports.RAMP = exports.RING = exports.MOST_LENSES = exports.GOO_PARTS = exports.REALM = exports.SUNS_PER_MASS = exports.AUTO = exports.HEAT_H = exports.HEAT_W = exports.POKE = exports.RIM = exports.SMUDGE = exports.ZOOM = exports.openCam = exports.HOME_CAM = exports.CYCLICAL_CLOCK = void 0;
exports.pokeFade = pokeFade;
exports.pokeMass = pokeMass;
exports.resetAuto = resetAuto;
exports.realmStart = realmStart;
exports.realmGlow = realmGlow;
exports.realmPulse = realmPulse;
exports.parallelOf = parallelOf;
exports.pbhOf = pbhOf;
exports.paneOf = paneOf;
exports.paneBox = paneBox;
exports.newRoot = newRoot;
exports.viewAt = viewAt;
exports.panesShown = panesShown;
exports.detailOf = detailOf;
exports.minutesOf = minutesOf;
exports.momentOf = momentOf;
exports.stepCyclical = stepCyclical;
exports.hazeAt = hazeAt;
exports.viewOf = viewOf;
exports.discOf = discOf;
exports.renderCyclical = renderCyclical;
exports.drawHole = drawHole;
exports.traitsOf = traitsOf;
exports.newCrowd = newCrowd;
exports.crowdAdd = crowdAdd;
exports.smudgeRadius = smudgeRadius;
exports.longOf = longOf;
exports.crowdDraw = crowdDraw;
exports.shapeAt = shapeAt;
exports.coreAt = coreAt;
exports.renderNeighbours = renderNeighbours;
exports.inkOf = inkOf;
exports.sparkleOn = sparkleOn;
exports.litOf = litOf;
exports.stampFor = stampFor;
exports.holesWhole = holesWhole;
exports.endingAt = endingAt;
exports.homeDotOf = homeDotOf;
exports.cyclicalMeters = cyclicalMeters;
exports.pointerOf = pointerOf;
exports.cellToUniverse = cellToUniverse;
exports.follow = follow;
exports.dragCyclical = dragCyclical;
exports.letWebGo = letWebGo;
exports.goDotAt = goDotAt;
exports.hoverDot = hoverDot;
exports.aimHeld = aimHeld;
exports.aimDot = aimDot;
exports.actCyclical = actCyclical;
exports.pressCyclical = pressCyclical;
exports.sunsOf = sunsOf;
exports.lifeDotOf = lifeDotOf;
exports.holesShown = holesShown;
exports.heartSunsOf = heartSunsOf;
exports.galaxyLine = galaxyLine;
exports.keepCut = keepCut;
exports.swallowWords = swallowWords;
exports.heartSeedOf = heartSeedOf;
exports.heartNow = heartNow;
exports.probeCyclical = probeCyclical;
exports.dotUnder = dotUnder;
exports.dotsNear = dotsNear;
exports.centreOnDot = centreOnDot;
exports.camForDot = camForDot;
exports.zoomPast = zoomPast;
exports.sizeAt = sizeAt;
exports.dotAt = dotAt;
const deepfield_1 = require("./deepfield");
const governor_1 = require("./governor");
const engine_1 = require("../engine");
const lensing_1 = require("../starfieldplus/lensing");
const zoomfx_1 = require("../starfieldplus/zoomfx");
const readout_1 = require("./readout");
const surroundings_1 = require("./surroundings");
const places_1 = require("./places");
const galaxies_1 = require("./galaxies");
const home_switch_1 = require("./home-switch");
const words_1 = require("./words");
const map_marks_1 = require("./map-marks");
const web_bend_1 = require("./web-bend");
const stream_look_1 = require("./stream-look");
const hole_look_1 = require("./hole-look");
const cosmology_1 = require("./cosmology");
const lift_1 = require("./lift");
const fate_1 = require("./fate");
const way_out_1 = require("./way-out");
const drawing_in_1 = require("./drawing-in");
const rim_look_1 = require("./rim-look");
const cycle_1 = require("./cycle");
const width_words_1 = require("./width-words");
const rails_1 = require("./rails");
const momentum_1 = require("./momentum");
const great_1 = require("./great");
const last_blue_1 = require("./last-blue");
const darkmatter_1 = require("./darkmatter");
const darkweb_1 = require("./darkweb");
const sandbox_1 = require("./sandbox");
const dwarfs_1 = require("./dwarfs");
const one_light_1 = require("./one-light");
const giants_1 = require("./giants");
const stamps_1 = require("./stamps");
const looking_1 = require("../seeing/looking");
const soup_1 = require("./soup");
const weigh_web_1 = require("../seeing/weigh-web");
const pair_map_1 = require("./pair-map");
const click_go_1 = require("./click-go");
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
exports.CYCLICAL_CLOCK = { now: () => Date.now(), perf: () => performance.now() };
exports.HOME_CAM = { x: rails_1.W / 2, y: rails_1.H / 2, z: 1 };
/**
 * Where OMEGA opens, and where ESC goes: with HOME on, the view that rests on it (`HOME_CAM`). With HOME off there is nothing to
 * rest on, so the whole web, however far its galaxies have spread by now (GL6b: `k`, `spreadAt`; the wheel's own floor, 1/k).
 */
const openCam = (k) => ({ ...exports.HOME_CAM, z: home_switch_1.HOME.on ? exports.HOME_CAM.z : 1 / k });
exports.openCam = openCam;
/**
 * The zoom's range and the wheel's step; from where the matter's dots are drawn as small smudges of light (the KNOT rung: a
 * galaxy seen from afar), and how big (cells per zoom); how far the camera eases toward where it is sent each step.
 */
exports.ZOOM = { most: 48, step: 1.25, smudgeFrom: 3, smudge: 0.28, ease: 0.3 };
/**
 * OMEGA-STRUCTURE part 7 (DEPTH): a galaxy's smudge shows its kind. Its size is the kind's (dwarf, spiral, giant) times the
 * plain one, to at most `most` cells; from `shapeFrom` it is a dithered oval with a bright core cell (a spiral tilted, from
 * its patch, and flat; a giant round; a dwarf faint, with no core); from `heartFrom` a galaxy with a heart has one dark cell
 * inside its core. At most `cells` cells of shaped smudge a frame in all: past that, the ones farthest from the middle of the
 * screen are drawn at the plain size.
 */
exports.SMUDGE = { sizes: [0.65, 1.35], swarm: { density: 1, power: 2.5, dim: 0.5, core: 0.4 }, size: [0.6, 1, 1.5], most: 96, shapeFrom: 16, blend: 11, heartFrom: 32, flat: 0.5, faint: 0.55, boost: 0.7, longer: 0.5, halo: 1.3, dim: 0.65, middle: 0.35, middleTo: 0.3, core: 0.8 };
/**
 * The seam for `bendRim` (OMEGA-STRUCTURE part 2, `starfieldplus/lensing.ts`, STARFIELD's lane): how a hole whose disc is
 * past `BIGGEST_DISC` bends the sky. Until it is on main this is null and such a hole bends nothing (its black inside hides
 * what `bendSky` could reach); when it lands, one line wires it: `RIM.bend = bendRim` (it returns the cells it moved).
 * `budget`: the most cells those bends may move in a frame, in screens (biggest hole first).
 */
exports.RIM = { bend: lensing_1.bendRim, budget: 1.5 };
/**
 * POINTER's pokes (SPEC-starfield-2's push 5, folded into SPEC-3's push 1): FRICTION, stirring, makes the matter under it burn
 * (friction added by you); BLACK HOLE drops a small hole that grows like the others. A poke is this browser's own and fades back
 * into the seeded timeline over `fade` ms (Luke's "your pokes are yours and fade back in a few minutes"), on the real clock.
 * The stirring is kept as points `gap` apart (universe units), at most `most`; their heat is laid on a coarse grid of the
 * universe (`HEAT_W` by `HEAT_H`), `reach` of its squares round each, and adds up to `burn` to a dot's burn.
 */
exports.POKE = { fade: 180000, most: 96, gap: 0.004, reach: 3, burn: 0.6, holeMass: 0.3, holeGrow: 0.02 };
exports.HEAT_W = 128;
exports.HEAT_H = 64;
/** How much of a poke is left at this age (1 new, 0 gone), eased. */
function pokeFade(age) {
    return age <= 0 ? 1 : age >= exports.POKE.fade ? 0 : 1 - (0, cycle_1.ease)(age / exports.POKE.fade);
}
/** A poked hole's mass at this age: it grows like the others, then fades back with the poke. */
function pokeMass(age) {
    return (exports.POKE.holeMass + (exports.POKE.holeGrow * Math.max(0, age)) / 1000) * pokeFade(age);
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
exports.AUTO = { on: true, level: 0, window: 5000, every: 60000, over: 8, least: 5 };
const LADDER = ['high', 'medium', 'low'];
/** The ladder's watch, kept with its level (a sky started again at a new grid goes on watching where it was). */
const GOVERNOR = (0, governor_1.newGovernor)({ rungs: LADDER.length, budgetMs: exports.AUTO.over, window: exports.AUTO.window, least: exports.AUTO.least, quietMs: exports.AUTO.every });
/** AUTO back at HIGH with its first window to come (the checks, between their runs). */
function resetAuto() {
    (0, governor_1.reset)(GOVERNOR);
    exports.AUTO.level = (0, governor_1.rungOf)(GOVERNOR);
}
/** What a black hole's mass is in suns, for the hover label (masses run from about 0.3 to 40 and more: a few hundred million to tens of billions; `places.ts` holds the figure, one for the seats' hearts too). */
exports.SUNS_PER_MASS = places_1.SUNS_PER_MASS;
/**
 * One realm (SPEC "Black holes share one realm", B9, his "Yes, always"): now and then every black hole in every pane brightens
 * on the same frame. On the real clock from the seed, so every pane and every visitor sees the same moment: time is cut into
 * `slot`s, and each slot has one pulse at a seeded point between `from` and `from + span` into it, so one pulse follows the
 * last by 40 to 120 seconds. Each lasts `lasts` ms (about a third of a second), rising and falling.
 */
exports.REALM = { slot: 80000, from: 20000, span: 40000, lasts: 333 };
/** When the realm's pulse in slot `slot` starts (whole ms since the epoch of cycles, so it begins and ends on exact times). */
function realmStart(slot) {
    return slot * exports.REALM.slot + exports.REALM.from + Math.floor(((0, rails_1.hash)(rails_1.CYCLICAL_SEED, 21, slot) / 2 ** 32) * exports.REALM.span);
}
/** Ms since the last realm pulse began (a pulse's slot holds all its carry-on: the next slot's pulse is 40 s or more away), or -1 before this slot's. */
function sincePulse(nowMs) {
    const t = nowMs - cycle_1.CYCLE_EPOCH;
    const into = t - realmStart(Math.floor(t / exports.REALM.slot));
    return into >= 0 && into < momentum_1.SETTLE ? into : -1;
}
/** The realm pulse with its carry-on (`./momentum.ts`): the ring's glow, 0 to 1: today's rise, then a slow cooling. */
function realmGlow(nowMs) {
    return (0, momentum_1.glowAt)(sincePulse(nowMs));
}
/** How bright the realm's pulse is at this real time, 0 (none, nearly always) to 1 (its middle). */
function realmPulse(nowMs) {
    const t = nowMs - cycle_1.CYCLE_EPOCH;
    const into = t - realmStart(Math.floor(t / exports.REALM.slot));
    return into >= 0 && into < exports.REALM.lasts ? Math.sin((Math.PI * into) / exports.REALM.lasts) : 0;
}
/** The wave this frame (`renderCyclical` sets it, once, for every pane): how far it has run (0 to 1) and how strong it is (0: none). */
const wave = { run: 0, strength: 0 };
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
function parallelOf(values) {
    const asked = Number(values.parallel);
    return asked === 2 || asked === 3 || asked === 4 ? asked : 1;
}
/** PBH SPREAD as the rails take it: 0 narrow, 0.5 as it comes, 1 wide. */
function pbhOf(values) {
    return values.pbh === 'narrow' ? 0 : values.pbh === 'wide' ? 1 : 0.5;
}
/** Pane `i` of `k`: its universe, how far ahead of the main timeline it is (in cycles), and its share of the budget. */
function paneOf(values, i) {
    const k = parallelOf(values);
    return {
        u: i,
        offset: values.spread === 'step' ? 0 : i / k,
        share: 1 / k,
        spread: pbhOf(values),
        lenses: Math.max(1, Math.floor(exports.MOST_LENSES / k)),
    };
}
/**
 * Where pane `i` of `k` sits on a grid `w` by `h`: its first column and width, and whether its universe is drawn turned a
 * quarter. The universe is twice as wide as it is tall; a tall pane drawn upright would show only a strip of it (a fifth, at
 * PARALLEL 4) and its share of the dots would look grainy, so a pane draws it whichever way round shows more of it (a cosmic
 * web has no up). Drawn into a buffer `bw` by `bh` (upright: the pane; turned: the pane on its side), then copied across.
 */
function paneBox(w, h, k, i) {
    const x0 = Math.floor((i * w) / k);
    const pw = Math.floor(((i + 1) * w) / k) - x0;
    const turned = k > 1 && Math.max(h / rails_1.W, pw / rails_1.H) < Math.max(pw / rails_1.W, h / rails_1.H);
    return { x0, pw, turned, bw: turned ? h : pw, bh: turned ? pw : h };
}
/**
 * The goo is moved a sixteenth at a time (see `advance`), each dot about twice a second: it creeps a few hundredths of a cell
 * a second at most (a tenth in a 10-minute cycle), so nobody sees the slices. Its picture is drawn again a band of rows a
 * frame, in as many bands. On SERVER the whole goo moved at once was 5 ms; drawn whole every fourth frame it made the slowest
 * frames 7.
 */
exports.GOO_PARTS = 16;
/** The most black holes that bend the sky at once (SPEC: "At most 6 black holes bend the sky at once"). */
exports.MOST_LENSES = 6;
/**
 * A hole's ring as so many times its disc. STARFIELDPLUS bends a sparse sky at 5 (`LENS.ring`); here the goo fills the sky, and
 * at 5 its dithered threads were pulled into rings round rings that read as a drawn target, so this bends it less.
 */
exports.RING = 3;
/** The faint light round a hole: out to so many times its disc, and never less than so many cells. */
const GLOW_SPAN = 0.9;
const GLOW_LEAST = 2.5;
/** The one width of the warm ring round every disc, from a disc of the width GLOW_SPAN makes it to the greatest (nothing jumps between sizes). */
const RING_WIDTH = GLOW_SPAN * lensing_1.BIGGEST_DISC;
const RIM_WARM = 4;
const RIM_DYE = 'tangerine';
/** ...which comes little by little over this much more of its size, as a hole grows, feeds or is rolled in on. */
const RIM_COMES = 0.3;
const ringOf = (r) => Math.max(GLOW_LEAST, Math.min(r * GLOW_SPAN, RING_WIDTH * lensUnit));
/** Matter's colour by what it has left (A2, "wood more than ash"): fresh, then gold, red, and ash. From the site's dyes. */
exports.RAMP = [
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
/** THE LONG RED GLOW: how much brighter than DIM an old galaxy stays with hardly any burning (its many small red stars): the more, the less it has left. */
const RED_LIGHT = 0.5;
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
const HOLE = (0, engine_1.pixel)(0, 0, 0);
/** `k`: the spread as it opens (`openCam`). (SURVEY, `survey.ts`, looks through a root of its own, so the one it came from is left as it is; it sets its own camera.) */
function newRoot(k = 1) {
    return { sandbox: sandbox_1.CALM, cam: (0, exports.openCam)(k), camTo: (0, exports.openCam)(k), drag: null, glide: null, roamed: false, pokes: [], heat: new Float32Array(exports.HEAT_W * exports.HEAT_H), heated: false, frameFrom: -1, aim: null, lag: 0 };
}
/** GL6b: the camera's zoom `cam.z` is the size zoom; times `k` (`spreadAt`, the galaxies drawn further apart) it is the place zoom. */
function viewAt(w, h, cam, k = 1) {
    const base = Math.max(w / rails_1.W, h / rails_1.H);
    // (Zoomed all the way out, 1/k by k is the whole universe: 1, as at POINT B.)
    const zk = Math.abs(cam.z * k - 1) < 1e-9 ? 1 : cam.z * k;
    const s = base * zk;
    const ws = rails_1.W * s;
    const hs = rails_1.H * s;
    // (Free: the camera moved. Centred, at the whole universe (zk 1) or at the resting view (z 1, the spread alone), the still
    // picture's ways are kept: the goo a slice a step.)
    const free = (zk !== 1 && cam.z !== 1) || cam.x !== exports.HOME_CAM.x || cam.y !== exports.HOME_CAM.y;
    const homeX = (rails_1.W * s - w) / 2;
    const homeY = (rails_1.H * s - h) / 2;
    const whole = free && zk === 1;
    const px = whole ? Math.round((cam.x - exports.HOME_CAM.x) * s) : 0;
    const py = whole ? Math.round((cam.y - exports.HOME_CAM.y) * s) : 0;
    const ox = whole ? fold(homeX + px, ws) : free ? fold(cam.x * s - w / 2, ws) : homeX;
    const oy = whole ? fold(homeY + py, hs) : free ? fold(cam.y * s - h / 2, hs) : homeY;
    const g = free ? Math.max(1, Math.round(zk)) : 1;
    return { s, ox, oy, ws, hs, free, g, cw: Math.ceil(w / g), ch: Math.ceil(h / g), key: `${w} ${h} ${s} ${ox} ${oy} ${g}`, z: cam.z, cx: cam.x, cy: cam.y, bx: px & 3, by: py & 3, lift: cam.lift ?? 0, k };
}
/** GL6b: how much further apart the galaxies are drawn now (`spreadAt`); 1 outside OUT AND BACK. */
/** (And, riding a meeting, how much its lens draws everything apart and big: `lensOf`, pair-map.ts; 1 but there.) */
const spreadOf = (state) => (0, cosmology_1.spreadAt)(state.rails.f) * (0, pair_map_1.lensOf)(state);
exports.spreadOf = spreadOf;
/** The same view of what lies lowest of all, behind every galaxy: the web's haze and its black holes (`lift.ts`). */
function lowView(w, h, view) {
    const z = (0, lift_1.refocus)(view.z, view.lift, lift_1.LIFT.floor);
    return z === null || z === view.z ? view : viewAt(w, h, { x: view.cx, y: view.cy, z }, view.k);
}
/** What `lift.ts` places the galaxies through. `seen`: the zoom it reads. */
const liftView = (w, h, cam, seen = cam.z, k = 1) => ({ w, h, x: cam.x, y: cam.y, height: (0, lift_1.heightOf)(cam.z, cam.lift ?? 0), seen, k });
const isDeep = (cam) => (0, lift_1.openAt)((0, lift_1.heightOf)(cam.z, cam.lift ?? 0)) > 0;
const placed = (0, lift_1.newLifted)();
/** The galaxies placed again, far past the edges, for their companions (GRAND part 4). */
const farPlaced = (0, lift_1.newLifted)();
/** The camera this pane draws through: the one universe on the screen has the root's; PARALLEL's panes are seen whole. */
function camOf(state, k) {
    return k === 1 ? state.root.cam : exports.HOME_CAM;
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
function detailOf(values) {
    const asked = values.detail;
    if (asked === 'medium' || asked === 'low' || asked === 'high')
        return asked;
    return LADDER[Math.min(LADDER.length - 1, Math.max(0, exports.AUTO.level))];
}
function minutesOf(values) {
    return Math.min(cycle_1.CYCLE_MINUTES.most, Math.max(cycle_1.CYCLE_MINUTES.least, num(values, 'minutes', cycle_1.CYCLE_MINUTES.default)));
}
/** The knobs the panes are made for: a change to any of them makes them all again. */
function layoutOf(values) {
    return `${parallelOf(values)} ${values.spread === 'step' ? 'step' : 'spread'} ${pbhOf(values)}`;
}
/** The moment the universe is at: the shared one, or SANDBOX's own (`./sandbox.ts`). */
function momentOf(state) {
    return (0, sandbox_1.simNow)(state?.root.sandbox.clock ?? sandbox_1.CALM.clock, exports.CYCLICAL_CLOCK.now());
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
    const { n, f } = (0, cycle_1.cycleAt)(now, minutes, pane.offset);
    // At the turn the next cycle is already made (at POINT B): it goes on from its first moment, so the turn costs nothing.
    const ready = state !== null && state.next !== null && state.next.n === n && state.detail === detail && state.minutes === minutes &&
        state.u === pane.u && state.share === pane.share && state.spread === pane.spread
        ? state.next
        : null;
    const cycle = ready?.cycle ?? (0, rails_1.makeCycle)(pane.u, n, { detail, share: pane.share, spread: pane.spread });
    const rails = ready !== null ? (0, rails_1.advance)(cycle, ready.rails, f) : (0, rails_1.stateAt)(cycle, f, (0, rails_1.newState)(cycle));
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
        crowd: state?.crowd ?? newCrowd(),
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
        root: state?.root ?? newRoot((0, cosmology_1.spreadAt)(f)),
    };
    traitsOf(cycle);
    (0, lift_1.liftsOf)(cycle);
    if (f >= cycle_1.STILL_FROM)
        makeNext(built);
    return built;
}
/** The next cycle at its first moment (see `CyclicalState.next`). */
function makeNext(state) {
    const cycle = (0, rails_1.makeCycle)(state.u, state.n + 1, { detail: state.detail, share: state.share, spread: state.spread });
    traitsOf(cycle);
    (0, lift_1.liftsOf)(cycle);
    state.next = { n: state.n + 1, cycle, rails: (0, rails_1.stateAt)(cycle, 0, (0, rails_1.newState)(cycle)) };
}
function stepCyclical(state, values, env) {
    (0, exports.stampsAgain)(state);
    const root = state.root;
    // AUTO's ladder times from the first step after a picture to the end of the next picture (what the thread does a frame).
    if (root.frameFrom < 0)
        root.frameFrom = exports.CYCLICAL_CLOCK.perf();
    if (layoutOf(values) !== state.layout) {
        Object.assign(state, build(state, values));
        return;
    }
    const now = momentOf(state);
    const k = panesShown(state);
    steer(state, values, env, k);
    if (k === 1) {
        const was = followed(state, env);
        stepPane(state, values, env, 0, now, lowView(env.w, env.h, viewAt(env.w, env.h, camOf(state, 1), (0, exports.spreadOf)(state))));
        // (After the step: the spread of the moment it moved to.)
        if (was !== null)
            follow(state, was);
        restCam(root, (0, exports.spreadOf)(state));
        floorCam(root, (0, exports.spreadOf)(state));
        return;
    }
    // (Over PARALLEL's panes there is no camera to follow with.)
    root.aim = null;
    for (let i = 0; i < k; i += 1) {
        const box = paneBox(env.w, env.h, k, i);
        stepPane(i === 0 ? state : state.panes[i - 1], values, { ...env, w: box.bw, h: box.bh }, i, now, viewAt(box.bw, box.bh, exports.HOME_CAM));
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
    const { n, f } = (0, cycle_1.cycleAt)(now, minutes, state.offset);
    if (n !== state.n || detail !== state.detail || minutes !== state.minutes) {
        Object.assign(state, buildPane(state, values, i, now));
        return;
    }
    const creeping = state.rails.f >= 0 && f >= state.rails.f && f - state.rails.f < JUMP;
    (0, rails_1.advance)(state.cycle, state.rails, f, creeping ? { part: state.tick % exports.GOO_PARTS, parts: exports.GOO_PARTS } : undefined);
    state.tick += 1;
    if (f >= cycle_1.STILL_FROM && state.next === null)
        makeNext(state);
    // Drawn small, the goo is counted on the universe's full-size grid (`drawSmall`): kept here as it moves, like the full-size
    // count, which starts again after. At full size the small count is let go, so the next zoom counts afresh.
    if ((0, darkmatter_1.shownScale)(f) < 1) {
        state.countKey = '';
        if (state.rails.movedParts > 0)
            sliceSmall(state.small, state.rails, env.w, env.h, state.rails.movedPart, state.rails.movedParts);
        return;
    }
    state.small.rails = null;
    // DARK MATTER unseen: the goo is not drawn, so it is not counted.
    if (darkmatter_1.DARK.look !== 'goo' || countGoo(state, env.w, env.h, view))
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
const COUNTED = new WeakMap();
function countSlice(state, view, w, h, part, parts) {
    const { s, ox, oy, ws, hs, g, cw } = view;
    const edge = view.free ? 0 : -1;
    const rails = state.rails;
    const density = state.density;
    const cell = state.gooCell;
    const n = state.cycle.goo.n;
    // (What each dot was counted as, so that the same is taken off again: one that the edge of the dark is coming for counts for less and less.)
    let counted = COUNTED.get(cell);
    if (counted === undefined)
        COUNTED.set(cell, (counted = new Float32Array(n)));
    for (let i = part; i < n; i += parts) {
        let now = -1;
        if (rails.gooIn[i] !== 1) {
            let fx = rails.gooX[i] * s - ox;
            let fy = rails.gooY[i] * s - oy;
            if (fx < 0 && fx <= edge)
                fx += ws;
            if (fy < 0 && fy <= edge)
                fy += hs;
            const x = fx | 0;
            const y = fy | 0;
            if (x >= 0 && x < w && y >= 0 && y < h)
                now = g === 1 ? y * w + x : ((y / g) | 0) * cw + ((x / g) | 0);
        }
        const was = cell[i];
        const there = (0, rim_look_1.dustShown)(state.cycle, i, rails.t);
        if (now === was && there === counted[i])
            continue;
        if (was >= 0)
            density[was] -= counted[i];
        if (now >= 0)
            density[now] += there;
        counted[i] = there;
        cell[i] = now;
    }
}
function colours(state, palette, ground, zoom = 1) {
    const haze = hazeAt(zoom);
    const layer = (0, looking_1.looking)();
    if (state.palette === palette && state.ground === ground && state.haze === haze && (state.seenIn ?? 'off') === looking_1.SEEING.layer)
        return;
    state.seenIn = looking_1.SEEING.layer;
    state.haze = haze;
    state.palette = palette;
    state.ground = ground;
    state.gooStale = true;
    const stops = exports.RAMP.map((stop) => ({ p: stop.p, c: (0, engine_1.dye)(palette, stop.name) }));
    for (let k = 0; k < POTENTIAL_STEPS; k += 1) {
        const p = k / (POTENTIAL_STEPS - 1);
        let j = 0;
        while (j < stops.length - 2 && p < stops[j + 1].p)
            j += 1;
        const a = stops[j];
        const b = stops[j + 1];
        const base = (0, engine_1.mix)(b.c, a.c, (p - b.p) / (a.p - b.p));
        for (let m = 0; m < BRIGHT_STEPS; m += 1)
            state.matterLut[k * BRIGHT_STEPS + m] = layer === null || layer === 'natural' ? (0, engine_1.shade)(base, Math.max(DIM + RED_LIGHT * (1 - p), DIM + (GLOW * m) / (BRIGHT_STEPS - 1))) : (0, looking_1.galaxyInk)(layer, palette, p, m / (BRIGHT_STEPS - 1));
    }
    const floor = ground === 0 ? (0, engine_1.pixel)(0, 0, 0) : ground;
    const ink = (0, engine_1.dye)(palette, 'moon-ink');
    for (let k = 0; k < GOO_TONES.length; k += 1)
        state.gooLut[k] = (0, engine_1.mix)(floor, ink, GOO_TONES[k] * haze);
}
/** UV3a: how many more feeding holes bend the sky besides the biggest, and how fast the jets' knots travel (turns of the cycle's share). */
const FED_LENSES = 4;
const JET_TURNS = 4000;
/** The colours a feeding hole's light is made of: white-hot, and the meal's (a galaxy's colour by what it had left, the goo's tone for goo). */
function holeInksOf(state, look, bright, floor) {
    const top = Math.round(look.left * (POTENTIAL_STEPS - 1)) * BRIGHT_STEPS + BRIGHT_STEPS - 1;
    const galaxy = state.matterLut[top];
    const goo = state.gooLut[state.gooLut.length - 1];
    const meal = look.galaxies === 0 ? goo : (0, engine_1.mix)(galaxy, goo, look.gooShare);
    return { white: (0, engine_1.mix)(bright, (0, engine_1.pixel)(255, 255, 255), 0.75), meal, floor };
}
/** The web's haze thins out as you come in (gone at the deepest zoom, where a galaxy's own sky takes over): none of it goes at once. */
const HAZE = { from: 12, to: 46 };
function hazeAt(zoom) {
    return zoom <= HAZE.from ? 1 : 1 - smooth(Math.min(1, Math.log(zoom / HAZE.from) / Math.log(HAZE.to / HAZE.from)));
}
/** Where the universe falls on a grid of `w` by `h` cells: cells per unit, and the crop. */
function viewOf(w, h) {
    const s = Math.max(w / rails_1.W, h / rails_1.H);
    return { s, ox: (rails_1.W * s - w) / 2, oy: (rails_1.H * s - h) / 2 };
}
/** The most a disc may take of the screen's height (DEPTH: a black screen is a dead end), reached slowly from `DISC.from`. */
exports.DISC = { from: 0.25, most: 0.36, soft: 0.2 };
/**
 * A black hole's disc, in cells, from its mass, at this view (the same size on any screen). With the screen's height `h`, past
 * a quarter of it the disc keeps growing but eases toward 0.36 of it and never passes: it is the drawn disc, and what is
 * pointed at and what the dive reaches for follow it.
 */
function discOf(mass, s, h = 0) {
    const raw = (0, rim_look_1.discAcross)(mass) * s;
    if (!(h > 0))
        return raw;
    const top = exports.DISC.from * h;
    if (raw <= top)
        return raw;
    return top + (exports.DISC.most - exports.DISC.from) * h * (1 - Math.exp(-(raw - top) / (exports.DISC.soft * h)));
}
/**
 * NOTHING POPS: a hole on the web comes from nothing when it is born, over the first of these shares of the cycle, and grows to its full disc by the
 * law its words and its galaxy's heart go by (`heartShareAt`: a seed, then grown some minutes later). Everything of a hole's goes by this disc:
 * its light, its bend, its pull, and what is pointed at. (A galaxy needs none of it: its light climbs by its own burning.)
 */
const HOLE_COMES = 0.012;
/** (And THE DRAWING IN: a hole the edge of the dark has reached goes the same way, `holeThere`.) */
const comeOf = (cycle, f, k) => smooth(Math.max(0, Math.min(1, (f - cycle.holes[k].born) / HOLE_COMES))) * (0, rim_look_1.holeThere)(cycle, f, k);
const grownOf = (cycle, f, k) => (0, cosmology_1.heartShareAt)(f, cycle.holes[k].born, cycle.holes[k].id, cycle.n) * comeOf(cycle, f, k);
exports.grownOf = grownOf;
/** The holes there are, the biggest first by what is drawn of them now: one just born takes no other's place among those that bend the sky. */
/** Whether hole `k` is on the map now: born, and not gone into the dark. */
const stands = (cycle, rails, k) => rails.holeMass[k] > 0 && (0, rim_look_1.holeThere)(cycle, rails.f, k) > 0;
function bornBySize(cycle, rails) {
    const size = Array.from(rails.holeMass, (mass, k) => (mass > 0 ? mass * (0, exports.grownOf)(cycle, rails.f, k) : 0));
    const born = [];
    for (let k = 0; k < cycle.holes.length; k += 1)
        if (stands(cycle, rails, k))
            born.push(k);
    return born.sort((a, b) => size[b] - size[a]);
}
const holeDisc = (cycle, rails, k, s, h = 0) => discOf(rails.holeMass[k], s, h) * (0, exports.grownOf)(cycle, rails.f, k);
/**
 * The goo's rows `y0` to `y1` (not included) into `layer`, from the counts `density`: smoothed a little (1-2-1 each way),
 * then cut to four tones with an ordered dither. Measured against every goo dot spread evenly, swallowed ones included, so
 * the sky darkens as the holes take it.
 */
function drawGoo(state, w, h, s, y0, y1, density, layer, bx = 0, by = 0) {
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
    const even = (goo.n / (rails_1.W * rails_1.H * s * s)) * 16;
    const full = even > 0 ? 1 / (even * GOO_FULL) : 0;
    const tones = GOO_TONES.length;
    for (let y = y0; y < y1; y += 1) {
        const row = y * w;
        const up = y > 0 ? row - w : row;
        const down = y < h - 1 ? row + w : row;
        const b = ((y + by) & 3) << 2;
        for (let x = 0; x < w; x += 1) {
            const sum = smoothed[up + x] + 2 * smoothed[row + x] + smoothed[down + x];
            const level = sum === 0 ? 0 : Math.min(tones, Math.floor(sum * full * tones + BAYER[b + ((x + bx) & 3)]));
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
    const even = (state.cycle.goo.n / (rails_1.W * rails_1.H * s * s)) * 16 * g * g;
    const full = even > 0 ? 1 / (even * GOO_FULL) : 0;
    const tones = GOO_TONES.length;
    const layer = state.gooLayer;
    const lut = state.gooLut;
    // DEPTH: from about zoom 6 the tone follows the window's own field (its ranks, so every tone takes about a fifth of it) and
    // seeded finer wisps ride on it, eased in with the zoom (`e`) so nothing jumps. The fixed scale clipped a thick web at its top tone.
    const e = smooth((view.z - SLAB.from) / (SLAB.full - SLAB.from));
    const ranks = e > 0 ? ranksOf(state) : RANKS_NONE;
    const invEven = even > 0 ? 1 / even : 0;
    let lo = 0;
    let span = 0;
    const at = (x, y) => {
        const gy = Math.min(ch - 1, Math.max(0, (y + 0.5) / g - 0.5));
        const gx = Math.min(cw - 1, Math.max(0, (x + 0.5) / g - 0.5));
        const y0 = Math.floor(gy);
        const x0 = Math.floor(gx);
        const y1 = Math.min(ch - 1, y0 + 1);
        const x1 = Math.min(cw - 1, x0 + 1);
        const top = coarse[y0 * cw + x0] + (coarse[y0 * cw + x1] - coarse[y0 * cw + x0]) * (gx - x0);
        const bottom = coarse[y1 * cw + x0] + (coarse[y1 * cw + x1] - coarse[y1 * cw + x0]) * (gx - x0);
        return top + (bottom - top) * (gy - y0);
    };
    if (e > 0) {
        lo = Infinity;
        let hi = -Infinity;
        for (let y = 0; y < h; y += 8) {
            for (let x = 0; x < w; x += 8) {
                const v = at(x, y);
                if (v < lo)
                    lo = v;
                if (v > hi)
                    hi = v;
            }
        }
        span = hi - lo;
        CDF.fill(0);
        let n = 0;
        for (let y = 0; y < h; y += 8) {
            for (let x = 0; x < w; x += 8) {
                CDF[span > 0 ? Math.min(CDF_BINS - 1, Math.floor(((at(x, y) - lo) / span) * CDF_BINS)) : 0] += 1;
                n += 1;
            }
        }
        let run = 0;
        for (let j = 0; j < CDF_BINS; j += 1) {
            const here = CDF[j];
            CDF[j] = (run + here / 2) / n;
            run += here;
        }
    }
    const spacing = Math.max(2, s * SLAB.wisp);
    const inv1 = 1 / spacing;
    const inv2 = inv1 * SLAB.finer;
    const wx = view.ox;
    const wy = view.oy;
    if (WISPS.length < (w >> 1) + 2)
        WISPS = new Float32Array((w >> 1) + 2);
    if (SUMS.length < (w >> 2) + 2)
        SUMS = new Float32Array((w >> 2) + 2);
    if (e > 0) {
        // The tone is worked out once for each 2 by 2 cells (the field and the wisps are wider than that), the dither tells the four apart.
        // The wisps are fixed to the universe: made again only when the view moves.
        const bw = (w >> 1) + 1;
        const wkey = `${view.key} ${inv1}`;
        const rows = (h >> 1) + 1;
        if (WISP_KEY !== wkey || WISP_FIELD.length !== bw * rows || (WISP_COARSE && WISP_STILL > 0)) {
            // While the view moves (a zoom, a glide) the field is made for each 4 by 4 cells and copied (a quarter of the work); the frame
            // after it comes to rest the full one is made.
            const moving = WISP_KEY !== wkey || WISP_FIELD.length !== bw * rows;
            if (WISP_FIELD.length !== bw * rows)
                WISP_FIELD = new Float32Array(bw * rows);
            WISP_KEY = wkey;
            WISP_COARSE = moving;
            WISP_STILL = 0;
            const step = moving ? 2 : 1;
            for (let yb = 0; yb < rows; yb += step) {
                const py = yb * 2 + 1 + wy;
                for (let xb = 0; xb < bw; xb += step) {
                    const px = xb * 2 + 1 + wx;
                    const v = (ridge(px * inv1, py * inv1) + 0.6 * ridge(px * inv2 + 17.3, py * inv2 + 5.1)) / 1.6 - 0.5;
                    WISP_FIELD[yb * bw + xb] = v;
                    if (moving) {
                        if (xb + 1 < bw)
                            WISP_FIELD[yb * bw + xb + 1] = v;
                        if (yb + 1 < rows) {
                            WISP_FIELD[(yb + 1) * bw + xb] = v;
                            if (xb + 1 < bw)
                                WISP_FIELD[(yb + 1) * bw + xb + 1] = v;
                        }
                    }
                }
            }
        }
        else if (WISP_COARSE)
            WISP_STILL += 1;
        const wisps = WISP_FIELD;
        for (let y = 0; y < h; y += 1) {
            const row = y * w;
            const b = (y & 3) << 2;
            if ((y & 1) === 0) {
                for (let xb = 0; xb << 1 < w; xb += 1) {
                    const x = xb << 1;
                    // The field is read once for each 4 by 4 cells.
                    if ((xb & 1) === 0 && (y & 3) === 0)
                        SUMS[xb >> 1] = at(x + 2, y + 2);
                    const sum = SUMS[xb >> 1];
                    const old = sum <= 0 ? 0 : Math.min(1, sum * full) * tones;
                    // The rank among the whole cosmos's (once an age), with at most a quarter of the lift from this window's own.
                    const rv = CDF[span > 0 ? Math.max(0, Math.min(CDF_BINS - 1, Math.floor(((sum - lo) / span) * CDF_BINS))) : 0];
                    const r = sum * invEven;
                    const rg = ranks[Math.min(RANK_BINS - 1, ((r / (r + 2)) * RANK_BINS) | 0)];
                    const rk = rg + SLAB.view * (rv - rg);
                    const wisp = wisps[(y >> 1) * bw + xb];
                    const next = (rk - SLAB.black) * SLAB.rise + SLAB.wisps * wisp * (0.2 + rk);
                    WISPS[xb] = old + (next - old) * e;
                }
            }
            for (let x = 0; x < w; x += 1) {
                const v = WISPS[x >> 1];
                const level = v < SLAB.floor ? 0 : (v + BAYER[b + (x & 3)]) | 0;
                layer[row + x] = level > 0 ? lut[(level > tones ? tones : level) - 1] : 0;
            }
        }
        return;
    }
    // The fixed scale: each column's squares and share worked out once (not for every cell of every row).
    if (COLS.length < w) {
        COLS = new Int32Array(w);
        COLT = new Float32Array(w);
    }
    for (let x = 0; x < w; x += 1) {
        const gx = Math.min(cw - 1, Math.max(0, (x + 0.5) / g - 0.5));
        const x0 = Math.floor(gx);
        COLS[x] = x0;
        COLT[x] = gx - x0;
    }
    const scale = full * tones;
    for (let y = 0; y < h; y += 1) {
        const gy = Math.min(ch - 1, Math.max(0, (y + 0.5) / g - 0.5));
        const y0 = Math.floor(gy);
        const ty = gy - y0;
        const r0 = y0 * cw;
        const r1 = Math.min(ch - 1, y0 + 1) * cw;
        const b = (y & 3) << 2;
        const row = y * w;
        for (let x = 0; x < w; x += 1) {
            const x0 = COLS[x];
            const x1 = x0 + 1 < cw ? x0 + 1 : x0;
            const tx = COLT[x];
            const a = coarse[r0 + x0];
            const c = coarse[r1 + x0];
            const top = a + (coarse[r0 + x1] - a) * tx;
            const bottom = c + (coarse[r1 + x1] - c) * tx;
            const sum = top + (bottom - top) * ty;
            let level = sum <= 0 ? 0 : (sum * scale + BAYER[b + (x & 3)]) | 0;
            if (level > tones)
                level = tones;
            layer[row + x] = level > 0 ? lut[level - 1] : 0;
        }
    }
}
let COLS = new Int32Array(0);
let COLT = new Float32Array(0);
// `view`: the most of the window's own ranks a tone takes (a quarter), the rest from the whole cosmos's. Below rank `black` the
// cell is the background; above it the rank climbs `rise` tones to the top. `floor`: under it the cell stays the background.
const SLAB = { from: 1.2, full: 5, wisp: 0.0009, finer: 2.3, wisps: 1.5, view: 0.25, black: 0.5, rise: 7, floor: 0.2 };
// The whole cosmos's own ranks (7b): the goo counted on a fixed grid over the universe, smoothed as the picture's counts are, and
// the density (against an even spread) ranked, once for each age (a fiftieth of the cycle), not once for each view. A void then
// ranks low whichever window it is looked at through, so it stays the background.
const RANK = { w: 256, h: 128, every: 0.02 };
const RANK_BINS = 256;
const RANKS_NONE = new Float32Array(RANK_BINS);
const RANKS = new WeakMap();
const RANK_COUNT = new Float32Array(RANK.w * RANK.h);
const RANK_ACROSS = new Float32Array(RANK.w * RANK.h);
function ranksOf(state) {
    const cycle = state.cycle;
    const bucket = Math.floor(state.rails.f / RANK.every);
    const had = RANKS.get(cycle);
    if (had !== undefined && had.bucket === bucket)
        return had.ranks;
    const { w, h } = RANK;
    const rails = state.rails;
    const n = cycle.goo.n;
    RANK_COUNT.fill(0);
    for (let i = 0; i < n; i += 1) {
        if (rails.gooIn[i] === 1)
            continue;
        const x = Math.floor((((rails.gooX[i] % rails_1.W) + rails_1.W) % rails_1.W) * (w / rails_1.W)) % w;
        const y = Math.floor((((rails.gooY[i] % rails_1.H) + rails_1.H) % rails_1.H) * (h / rails_1.H)) % h;
        RANK_COUNT[y * w + x] += (0, rim_look_1.dustShown)(cycle, i, rails.t);
    }
    for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
            RANK_ACROSS[y * w + x] = RANK_COUNT[y * w + ((x + w - 1) % w)] + 2 * RANK_COUNT[y * w + x] + RANK_COUNT[y * w + ((x + 1) % w)];
        }
    }
    const even = n > 0 ? (16 * n) / (w * h) : 0;
    const hist = new Float32Array(RANK_BINS);
    for (let y = 0; y < h; y += 1) {
        const up = ((y + h - 1) % h) * w;
        const down = ((y + 1) % h) * w;
        for (let x = 0; x < w; x += 1) {
            const sum = RANK_ACROSS[up + x] + 2 * RANK_ACROSS[y * w + x] + RANK_ACROSS[down + x];
            const r = even > 0 ? sum / even : 0;
            hist[Math.min(RANK_BINS - 1, ((r / (r + 2)) * RANK_BINS) | 0)] += 1;
        }
    }
    const ranks = had?.ranks ?? new Float32Array(RANK_BINS);
    let run = 0;
    for (let j = 0; j < RANK_BINS; j += 1) {
        ranks[j] = (run + hist[j] / 2) / (w * h);
        run += hist[j];
    }
    RANKS.set(cycle, { bucket, ranks });
    return ranks;
}
let WISPS = new Float32Array(0);
let SUMS = new Float32Array(0);
let WISP_FIELD = new Float32Array(0);
let WISP_KEY = '';
let WISP_COARSE = false;
let WISP_STILL = 0;
const CDF_BINS = 128;
const CDF = new Float32Array(CDF_BINS);
const WISP_TABLE = (() => {
    const t = new Uint8Array(64 * 64);
    for (let i = 0; i < t.length; i += 1)
        t[i] = Math.floor(rank(i * 7919 + 101) * 256);
    return t;
})();
/** A ridge of value noise at (u, v) lattice units: 1 along the curves where the noise is mid-way, 0 away from them. */
function ridge(u, v) {
    const iu = Math.floor(u);
    const iv = Math.floor(v);
    const fu = u - iu;
    const fv = v - iv;
    const su = fu * fu * (3 - 2 * fu);
    const sv = fv * fv * (3 - 2 * fv);
    const a = iu & 63;
    const b = (iu + 1) & 63;
    const c = (iv & 63) << 6;
    const d = ((iv + 1) & 63) << 6;
    const top = WISP_TABLE[c + a] + (WISP_TABLE[c + b] - WISP_TABLE[c + a]) * su;
    const bottom = WISP_TABLE[d + a] + (WISP_TABLE[d + b] - WISP_TABLE[d + a]) * su;
    const n = (top + (bottom - top) * sv) / 255;
    return 1 - Math.abs(2 * n - 1);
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
    const tw = Math.max(1, Math.ceil(rails_1.W * s - 1e-9));
    const th = Math.max(1, Math.ceil(rails_1.H * s - 1e-9));
    const n = rails.gooIn.length;
    if (small.rails !== rails || small.tw !== tw || small.th !== th || small.cell.length !== n)
        return;
    const count = small.count;
    const cell = small.cell;
    const dirty = small.dirty;
    const kx = tw / rails_1.W;
    const ky = th / rails_1.H;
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
function drawSmall(state, small, cycle, rails, sigma, out, w, h, cam = exports.HOME_CAM) {
    const { s } = viewOf(w, h);
    const ss = s * sigma * cam.z;
    const tw = Math.max(1, Math.ceil(rails_1.W * s - 1e-9));
    const th = Math.max(1, Math.ceil(rails_1.H * s - 1e-9));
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
    if (small.outside === 0 || darkmatter_1.DARK.look !== 'goo')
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
            span(x, w, tw, rails_1.W, cam.x, small.cols);
        for (let y = 0; y < h; y += 1)
            span(y, h, th, rails_1.H, cam.y, small.rows);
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
    const pw = rails_1.W * ss;
    const ph = rails_1.H * ss;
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
    const born = bornBySize(cycle, rails);
    if (small.outside > 0 || matterOut) {
        for (let j = 0; j < Math.min(state.lenses, born.length); j += 1) {
            const k = born[j];
            const ring = holeDisc(cycle, rails, k, ss) * exports.RING;
            if (!(ring >= 1))
                continue;
            const x0 = fold((rails.holeX[k] - cam.x) * ss + w / 2, pw);
            const y0 = fold((rails.holeY[k] - cam.y) * ss + h / 2, ph);
            for (let cy = y0 - ph * Math.ceil(ring / ph); cy < h + ring; cy += ph) {
                for (let cx = x0 - pw * Math.ceil(ring / pw); cx < w + ring; cx += pw)
                    (0, lensing_1.bendSky)(out, w, h, cx, cy, ring, lensUnit);
            }
        }
    }
    for (const k of born) {
        const r = holeDisc(cycle, rails, k, ss);
        const glow = Math.max(1, GLOW_LEAST * sigma, r * GLOW_SPAN) * comeOf(cycle, rails.f, k);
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
/**
 * ONE LOOK (Luke, 2026-12-12): a black hole bends the sky the one way UNSEEN's GRID 4 does, whatever the GRID. The lens's sizes
 * (`lensing.ts`) are set in cells; this is how many of the GRID's cells make one of GRID 4's, so a finer GRID does not shrink the bend
 * or send a great hole through `bendRim` where GRID 4 uses `bendSky`.
 */
let lensUnit = 1;
/** SHOW VIEW is up: the holes a reader dropped are not drawn (they are all still there, and drawn again when it goes). Set as each picture begins. */
let dropsHidden = false;
function renderCyclical(state, pixels, palette, env, values) {
    dropsHidden = values?.showing === true;
    if (values)
        lensUnit = 4 / Math.max(1, num(values, 'cell', 4));
    // The realm's pulse is read once for the frame, so it lands on the same frame in every pane. Under reduced motion there is
    // none (coordinator-1206): the one still frame (`env.still`) would otherwise keep a pulse caught in it until the next knob.
    // It stays on the real clock whatever SANDBOX's time does (coordinator-1206: no flicker sixty times a minute at x1M).
    const real = exports.CYCLICAL_CLOCK.now();
    const pulse = env.still === true ? 0 : realmGlow(real);
    const since = env.still === true ? -1 : sincePulse(real);
    wave.run = (0, momentum_1.waveRun)(since);
    wave.strength = (0, momentum_1.waveStrength)(since);
    setSparkle(state, env, real);
    const k = panesShown(state);
    for (let i = 1; i < k; i += 1)
        greatAhead(state.panes[i - 1].cycle);
    if (k === 1) {
        renderPane(state, pixels, palette, env, pulse, viewAt(env.w, env.h, camOf(state, 1), (0, exports.spreadOf)(state)), true);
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
        renderPane(pane, buf, palette, { ...env, w: bw, h: bh }, pulse, viewAt(bw, bh, exports.HOME_CAM), false);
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
    const ink = (0, engine_1.mix)(state.ground === 0 ? (0, engine_1.pixel)(0, 0, 0) : state.ground, (0, engine_1.dye)(palette, 'moon-ink'), DIVIDER);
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
    if (!exports.AUTO.on || values === undefined || values.detail !== 'auto' || from < 0)
        return;
    // SANDBOX's own time (x1M, a scrub, WATCH THE CYCLE) and the glide back move the whole sky at once each frame: not the calm
    // background's cost, so not counted (and the gap they leave starts the governor's window afresh: `JUMP_MS`).
    if (root.sandbox.on || (0, sandbox_1.gliding)(root.sandbox.clock, exports.CYCLICAL_CLOCK.now()))
        return;
    const t = exports.CYCLICAL_CLOCK.perf();
    const moved = (0, governor_1.feed)(GOVERNOR, t - from, t);
    if (moved !== null)
        exports.AUTO.level = moved;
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
function drawHole(state, pixels, w, h, cx, cy, r, lit, bright, floor, rippling = false, come = 1) {
    if (rippling && wave.strength > 0)
        drawWave(pixels, w, h, cx, cy, r, bright, floor);
    const tones = GOO_TONES.length;
    // (`come`: a hole just born has its ring of light little by little, as its disc.)
    const span = ringOf(r) * come;
    const warm = r > lensing_1.BIGGEST_DISC * lensUnit && state.palette !== null ? (0, engine_1.dye)(state.palette, RIM_DYE) : 0;
    const warmth = 0.6 * smooth(Math.min(1, Math.max(0, r / (lensing_1.BIGGEST_DISC * lensUnit) - 1) / RIM_COMES));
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
                    pixels[y * w + x] = (0, engine_1.mix)(pixels[y * w + x] === 0 ? floor : pixels[y * w + x], bright, lit * fade);
                if (warm !== 0) {
                    // A great disc's rim: a thin warm dithered ring at its edge, four cells deep.
                    const near = 1 - (Math.sqrt(d2) - r) / RIM_WARM;
                    if (near > 0 && near * near * 1.2 > BAYER[((y & 3) << 2) + (x & 3)])
                        pixels[y * w + x] = (0, engine_1.mix)(pixels[y * w + x] === 0 ? floor : pixels[y * w + x], warm, warmth * near);
                }
            }
        }
    }
}
/**
 * The wave a realm pulse leaves round a hole: one thin dotted ring (the dither, like the glow) that runs out to `AFTER.reach` discs,
 * fast and then ever slower, thinning out as it goes (`./momentum.ts`). It lights only empty sky. Light only, no shape.
 */
function drawWave(pixels, w, h, cx, cy, r, bright, floor) {
    const rr = r + r * momentum_1.AFTER.reach * wave.run;
    const lo = Math.max(0, rr - 1);
    const hi = rr + 1;
    const y0 = Math.max(0, Math.floor(cy - hi));
    const y1 = Math.min(h - 1, Math.ceil(cy + hi));
    const k = wave.strength * 0.5;
    for (let y = y0; y <= y1; y += 1) {
        const dy = y + 0.5 - cy;
        const outer = hi * hi - dy * dy;
        if (outer <= 0)
            continue;
        const inner = lo * lo - dy * dy;
        const xo = Math.sqrt(outer);
        const xi = inner > 0 ? Math.sqrt(inner) : 0;
        // The ring's two arcs on this row: left of the middle and right of it.
        for (let side = 0; side < 2; side += 1) {
            const a = side === 0 ? cx - xo : cx + xi;
            const b = side === 0 ? cx - xi : cx + xo;
            const xa = Math.max(0, Math.floor(a));
            const xb = Math.min(w - 1, Math.ceil(b));
            for (let x = xa; x <= xb; x += 1) {
                if (pixels[y * w + x] !== 0)
                    continue;
                const dx = x + 0.5 - cx;
                const edge = 1 - Math.abs(Math.sqrt(dx * dx + dy * dy) - rr);
                if (edge > 0 && edge * wave.strength > BAYER[((y & 3) << 2) + (x & 3)])
                    pixels[y * w + x] = (0, engine_1.mix)(floor, bright, k * edge);
            }
        }
    }
}
/**
 * A matter dot at the KNOT rung: a small smudge of its light, `r` cells round, thinning out to its edge by the dither. `part`: how
 * far it has turned into its shape (`shapeAt` has those grains of it).
 */
function smudgeAt(pixels, w, h, cx, cy, r, colour, part = 0, trait = 0) {
    const [gx, gy] = [Math.floor(cx), Math.floor(cy)];
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(w - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(h - 1, Math.ceil(cy + r));
    const r2 = r * r;
    let hit = r > SMUDGE_SURE;
    for (let y = y0; y <= y1; y += 1) {
        const dy = y + 0.5 - cy;
        const b = (y & 3) << 2;
        for (let x = x0; x <= x1; x += 1) {
            const dx = x + 0.5 - cx;
            const d2 = dx * dx + dy * dy;
            if (d2 >= r2)
                continue;
            const fade = 1 - d2 / r2;
            if (fade * fade > BAYER[b + (x & 3)] && (part === 0 || grainOf(x - gx, y - gy, trait + 3) >= part)) {
                pixels[y * w + x] = colour;
                hit = true;
            }
        }
    }
    // (So small that it fell between the dither's lit places: one cell, as the dot it was a roll ago. Till 2026-12-25 it went out there.)
    if (!hit && part === 0 && one_light_1.ONE_LIGHT.on && gx >= 0 && gx < w && gy >= 0 && gy < h)
        pixels[gy * w + gx] = colour;
}
/** Past this half a smudge always hits some. */
const SMUDGE_SURE = 3;
/** A dot's trait: its galaxy's kind (bits 0-1: 0 dwarf, 1 spiral, 2 giant), 4: it has a heart, bits 3-7: its tilt (32 steps of a half turn), bits 8-10: its size (7b: 0.65 to 1.35 times the kind's, in eight steps). */
exports.TRAIT_PLAIN = 1;
const NO_TRAITS = new Uint16Array(0);
const TRAITS = new WeakMap();
/** The trait of the galaxy in patch `patch`, of kind `kind` (HOME's is its own: `traitsOf`). */
const traitOf = (kind, patch) => kind | ((kind > 0 ? 1 : 0) << 2) | (((0, rails_1.hash)(rails_1.CYCLICAL_SEED, 32, patch) & 31) << 3) | (((0, rails_1.hash)(rails_1.CYCLICAL_SEED, 33, patch) & 7) << 8);
exports.traitOf = traitOf;
/** Each matter dot's trait byte, from the place its patch holds (made once with the cycle: about 2 ms over 18,000 dots at HIGH). */
function traitsOf(cycle) {
    const kept = TRAITS.get(cycle);
    if (kept)
        return kept;
    const places = (0, places_1.placesOf)(cycle);
    const m = cycle.matter;
    const out = new Uint16Array(m.n);
    // Home's few dots show the one galaxy it is (`structure.ts` homeSpec): a spiral with a heart, its kind's own size, leaning as it does.
    const home = 1 | (1 << 2) | (((0, rails_1.hash)(rails_1.CYCLICAL_SEED, 32, (0, places_1.patchIndexOf)(rails_1.W / 2, rails_1.H / 2)) & 31) << 3);
    for (let i = 0; i < m.n; i += 1) {
        const patch = (0, places_1.patchIndexOf)(m.qx[i], m.qy[i]);
        out[i] = places.home[patch] === 1 ? home : (0, exports.traitOf)(places.kind[patch], patch);
    }
    TRAITS.set(cycle, out);
    return out;
}
function newCrowd() {
    return { n: 0, shaped: 0, x: new Float32Array(0), y: new Float32Array(0), r: new Float32Array(0), colour: new Uint32Array(0), trait: new Uint16Array(0), zoom: new Float32Array(0), dot: new Int32Array(0), light: new Float32Array(0) };
}
function crowdAdd(c, x, y, r, colour, trait, zoom, dot = -1, light = -1) {
    if (c.n === c.x.length) {
        const size = Math.max(1024, c.n * 2);
        const grow = (a) => {
            const b = new a.constructor(size);
            b.set(a);
            return b;
        };
        c.x = grow(c.x);
        c.y = grow(c.y);
        c.r = grow(c.r);
        c.colour = grow(c.colour);
        c.trait = grow(c.trait);
        c.zoom = grow(c.zoom);
        c.dot = grow(c.dot);
        c.light = grow(c.light);
    }
    const n = c.n;
    c.x[n] = x;
    c.y[n] = y;
    c.r[n] = r;
    c.colour[n] = colour;
    c.trait[n] = trait;
    c.zoom[n] = zoom;
    c.dot[n] = dot;
    c.light[n] = light;
    c.n = n + 1;
}
/** 0 to 1 eased: 0 up to the start, 1 from the end. */
const smooth = (v) => {
    const t = Math.min(1, Math.max(0, v));
    return t * t * (3 - 2 * t);
};
/**
 * A galaxy's smudge radius at this zoom, in cells: the kind's size, the plain one's growth with the zoom, and (DEPTH) a boost
 * that makes them 1.7 times bigger at zoom 16 (they are specks there) and brings them back to the old size at 48.
 */
function smudgeRadius(zoom, trait) {
    const boost = 1 + exports.SMUDGE.boost * (zoom <= 16 ? smooth((zoom - exports.ZOOM.smudgeFrom) / (16 - exports.ZOOM.smudgeFrom)) : 1 - smooth((zoom - 16) / 32));
    return Math.min(exports.SMUDGE.most, exports.ZOOM.smudge * zoom * exports.SMUDGE.size[trait & 3] * (0, exports.sizeOf)(trait) * boost);
}
/** The step of it in its trait. */
const sizeStepOf = (trait) => (trait >> 8) & 7;
exports.sizeStepOf = sizeStepOf;
/** A galaxy's own size against its kind's: 0.65 to 1.35 (seeded, in its trait). */
const sizeOf = (trait) => {
    const step = (0, exports.sizeStepOf)(trait);
    // Step 0 is the kind's own size (a trait made without one, TRAIT_PLAIN); 1 to 7 run 0.65 to 1.35.
    return step === 0 ? 1 : exports.SMUDGE.sizes[0] + ((exports.SMUDGE.sizes[1] - exports.SMUDGE.sizes[0]) * (step - 1)) / 6;
};
exports.sizeOf = sizeOf;
/** How much longer a spiral is than its old length at this zoom: 1 at 16, 1.5 at 48. */
function longOf(zoom) {
    return 1 + exports.SMUDGE.longer * smooth((zoom - 16) / 32);
}
/** The cells a shaped smudge of radius `r` and this trait covers, with the halo round it: its oval's area. */
function shapeCells(r, trait, long) {
    const kind = trait & 3;
    return Math.PI * r * r * (kind === 1 ? exports.SMUDGE.flat * long : 1) * (kind === 0 ? 1 : exports.SMUDGE.halo * exports.SMUDGE.halo) + 1;
}
/**
 * The crowd drawn, the farthest first, each at its own zoom and in its own shape, however many there are. `crowd.shaped` is the cells shaped.
 * UV1a: with `ink` (an `InkSource`: the colours its galaxies are read from) a shaped galaxy is its stamp inside the same oval where `stampable` says so.
 * WHAT A GALAXY LOOKS LIKE IS ITS OWN AFFAIR (2026-12-25): till then only the 64 biggest had their grains, only 60,000 cells in all were shaped and the
 * rest were flat discs, and a fast pan made ovals of them all. In a thick knot (370 at once) one after another went from grains to disc and back as
 * others passed it, up to 18 times on one roll in. Nothing here asks what the others do any more (Temp/GRAINS/flips.cjs, cost.cjs).
 */
function crowdDraw(c, pixels, w, h, ink = null) {
    // (What of it is on the screen.)
    const cellsOf = (j) => {
        const r = c.r[j] * longOf(c.zoom[j]) * exports.SMUDGE.halo;
        const across = Math.min(w, c.x[j] + r) - Math.max(0, c.x[j] - r);
        const down = Math.min(h, c.y[j] + r) - Math.max(0, c.y[j] - r);
        return across <= 0 || down <= 0 ? 0 : shapeCells(c.r[j], c.trait[j], longOf(c.zoom[j])) * Math.min(1, (across * down) / (4 * r * r));
    };
    let drawn = 0;
    c.stamped = 0;
    let flat = true;
    for (let j = 1; flat && j < c.n; j += 1)
        flat = c.zoom[j] === c.zoom[0];
    const order = Array.from({ length: c.n }, (_, j) => j);
    if (!flat)
        order.sort((a, b) => c.zoom[a] - c.zoom[b]);
    for (const j of order) {
        const zoom = c.zoom[j];
        if (c.colour[j] === 0)
            continue;
        // (The one its own sky is taking the place of: what is left of its oval.)
        const left = j === c.stood ? (c.left ?? 1) : 1;
        if (left <= 0) {
            drawn += cellsOf(j);
            continue;
        }
        const going = ink === null || c.dot[j] < 0 ? null : (0, exports.goingNow)(ink.state, c.dot[j]);
        if (ink !== null && going !== null && going.shown < 1) {
            drawn += goingDraw(c, j, pixels, w, h, ink, going, left);
        }
        else {
            // (Coming near enough it turns from a plain smudge into its shape, grain by grain.)
            const part = zoom >= exports.SMUDGE.shapeFrom ? 1 : (zoom - exports.SMUDGE.blend) / (exports.SMUDGE.shapeFrom - exports.SMUDGE.blend);
            if (part < 1)
                smudgeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], part, c.trait[j]);
            const stamp = ink === null ? null : stampFor(c, j, ink);
            if (stamp === null)
                shapeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], c.trait[j], zoom, longOf(zoom), Math.min(part, left));
            else {
                // UV1a: the halo round it as the oval's, then its own grains in the oval, then the core and heart on top.
                const shown = Math.min(part, left);
                shapeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], c.trait[j], zoom, longOf(zoom), shown, false);
                grainsAt(pixels, w, h, c.x[j], c.y[j], stamp, shown);
                coreAt(pixels, w, h, c.x[j], c.y[j], c.colour[j], c.trait[j], zoom, exports.STAMP_NOW.cells, shown);
                (c.stampedDots ?? (c.stampedDots = []))[c.stamped] = c.dot[j];
                (c.stampedStamps ?? (c.stampedStamps = []))[c.stamped] = stamp;
                c.stamped += 1;
            }
            drawn += cellsOf(j);
        }
    }
    c.shaped = drawn;
}
/**
 * THE DRAWING IN: one the edge of the dark is coming for. Grain by grain its own look gives way to an oval of the same light, which turns to the
 * coast and is drawn out along it; past its date the oval is a dotted stroke, going. Returns its share of the crowd's cells.
 */
function goingDraw(c, j, pixels, w, h, ink, going, left) {
    const zoom = c.zoom[j];
    const { cycle, rails } = ink.state;
    const long = longOf(zoom);
    const part = zoom >= exports.SMUDGE.shapeFrom ? 1 : (zoom - exports.SMUDGE.blend) / (exports.SMUDGE.shapeFrom - exports.SMUDGE.blend);
    const own = 1 - smooth((1 - going.shown) * 4);
    const shown = Math.min(part, left);
    if (part < 1)
        smudgeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], Math.max(part, 1 - going.left), c.trait[j]);
    const stroke = (0, rim_look_1.strokeOf)(cycle, rails.matterX[c.dot[j]], rails.matterY[c.dot[j]], going);
    shapeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], c.trait[j], zoom, long, Math.min(shown, going.left * (going.shown > 0 ? 1 : 0.5)), true, stroke);
    const stamp = own > 0 ? stampFor(c, j, ink) : null;
    if (stamp !== null) {
        grainsAt(pixels, w, h, c.x[j], c.y[j], stamp, Math.min(shown, own));
        coreAt(pixels, w, h, c.x[j], c.y[j], c.colour[j], c.trait[j], zoom, exports.STAMP_NOW.cells, Math.min(shown, own), going.light);
    }
    return shapeCells(c.r[j], c.trait[j], long);
}
const CORE = (0, engine_1.pixel)(255, 255, 255);
/** A grain's luck, 0 to 1, from its cell's place against its galaxy's centre and its trait (so it stays put while the galaxy does). */
function grainOf(ix, iy, trait) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(trait + 1, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
/** A pixel's brightness, 0 to 255. */
const luma = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
/** One tone of the goo, in brightness: what "two tones above" is counted in. */
exports.TONE_STEP = 22;
/**
 * A galaxy at the oval rung (DEPTH): the web round it a tone darker (its halo), then a dithered oval of three tones (a faint
 * edge, a middle, and a bright core of two or three cells in the spirals and giants, always at least two tones above what is
 * behind it), a spiral tilted by its trait and flat and, deep in, longer; a giant round; a dwarf faint with no core. From
 * SMUDGE.heartFrom one dark cell in the core of one with a heart. `body` false (UV1a): the halo only, no oval and no core (a stamp
 * is put down inside it, then `coreAt`).
 */
function shapeAt(pixels, w, h, cx, cy, r, colour, trait, zoom, long = 1, part = 1, body = true, stroke = null) {
    const [gx0, gy0] = [Math.floor(cx), Math.floor(cy)];
    const kind = trait & 3;
    // (`stroke`, THE DRAWING IN: drawn out along the coast, no more cells in all, and turned to it the short way; a round one has no lean of its own.)
    const a = (kind === 1 ? r * long : r) * (stroke?.long ?? 1);
    const b = (kind === 1 ? r * exports.SMUDGE.flat : r) / Math.sqrt(stroke?.long ?? 1);
    const own = (((trait >> 3) & 31) * Math.PI) / 32;
    const turn = stroke === null ? 0 : stroke.lean - own - Math.PI * Math.round((stroke.lean - own) / Math.PI);
    const angle = own + (kind === 1 ? (stroke?.out ?? 0) : 1) * turn;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const halo = kind === 0 ? 1 : exports.SMUDGE.halo;
    const reach = Math.ceil(a * halo) + 1;
    const x0 = Math.max(0, Math.floor(cx - reach));
    const x1 = Math.min(w - 1, Math.ceil(cx + reach));
    const y0 = Math.max(0, Math.floor(cy - reach));
    const y1 = Math.min(h - 1, Math.ceil(cy + reach));
    const strength = kind === 0 ? exports.SMUDGE.faint : 1;
    const edge = colour;
    const middle = (0, engine_1.shade)((0, engine_1.mix)(colour, CORE, exports.SMUDGE.middle), stroke?.light ?? 1);
    const h2 = halo * halo;
    // (From where to where a row crosses it: a flat one lying aslant fills a small part of the square round it. A cell to spare at either end; each is asked all the same.)
    const [ia, ib] = [1 / (a * a), 1 / (b * b)];
    const [qa, qb, qc] = [cos * cos * ia + sin * sin * ib, cos * sin * (ia - ib), sin * sin * ia + cos * cos * ib];
    for (let y = y0; y <= y1; y += 1) {
        const dy = y + 0.5 - cy;
        const row = (y & 3) << 2;
        const wide = qb * qb * dy * dy - qa * (qc * dy * dy - h2);
        if (wide <= -1e-9)
            continue;
        const [middleX, halfX] = [cx - (qb * dy) / qa, Math.sqrt(Math.max(0, wide)) / qa];
        const last = Math.min(x1, Math.ceil(middleX + halfX) + 1);
        // (Its halo alone: over the oval inside it, where nothing is drawn, in one step.)
        const inside = body ? 0 : qb * qb * dy * dy - qa * (qc * dy * dy - 1);
        const halfIn = inside > 0 ? Math.sqrt(inside) / qa : 0;
        const [over, to] = halfIn > 3 ? [Math.ceil(middleX - halfIn) + 1, Math.floor(middleX + halfIn) - 2] : [0, -1];
        for (let x = Math.max(x0, Math.floor(middleX - halfX) - 2); x <= last; x += 1) {
            if (x >= over && x < to)
                x = to;
            const dx = x + 0.5 - cx;
            const u = (dx * cos + dy * sin) / a;
            const v = (dy * cos - dx * sin) / b;
            const q = u * u + v * v;
            if (q >= h2 || (part < 1 && grainOf(x - gx0, y - gy0, trait + 3) >= part))
                continue;
            if (q >= 1) {
                // The web a tone darker just round the galaxy.
                const p = pixels[y * w + x];
                const k = (h2 - q) / (h2 - 1);
                // A giant's surround is half as dark and soft (a swarm has no edge to ring); the others' as before.
                if (p !== 0) {
                    // Where galaxies crowd, a whole tone step round each one drew circles; a giant's is dithered away to nothing instead.
                    if (kind !== 2)
                        pixels[y * w + x] = (0, engine_1.shade)(p, 1 - (1 - exports.SMUDGE.dim) * k);
                    else if (k * k > BAYER[row + (x & 3)])
                        pixels[y * w + x] = (0, engine_1.shade)(p, 1 - (1 - exports.SMUDGE.dim) * exports.SMUDGE.swarm.dim);
                }
                continue;
            }
            if (!body)
                continue;
            const fade = 1 - q;
            if (kind === 2) {
                // A giant is a swarm: single grains thinning outward to nothing (the chance falls as fade to the 2.5), no edge.
                // Thickest in the middle with no solid disc: the lighter tone is a grain too, more of them toward the core.
                const gx = Math.floor(x - cx);
                const gy = Math.floor(y - cy);
                if (grainOf(gx, gy, trait) < exports.SMUDGE.swarm.density * fade * fade * Math.sqrt(fade))
                    pixels[y * w + x] = grainOf(gy, gx, trait + 7) < 1 - q / exports.SMUDGE.swarm.core ? middle : edge;
                continue;
            }
            if (fade * fade * strength > BAYER[row + (x & 3)])
                pixels[y * w + x] = q < exports.SMUDGE.middleTo ? middle : edge;
        }
    }
    if (body)
        coreAt(pixels, w, h, cx, cy, colour, trait, zoom, a, part, stroke?.light);
}
/** How many cells across the core of one `a` cells long is. */
const acrossOf = (a) => (a >= 7 ? 3 : a >= 3.5 ? 2 : 1);
/** A shaped galaxy's bright core (two or three cells, two tones above what is behind it) and its heart: the last of `shapeAt`, and drawn over a stamp. */
function coreAt(pixels, w, h, cx, cy, colour, trait, zoom, a, part, light = 1) {
    const kind = trait & 3;
    if (kind === 0 || a < 2 || part < 0.5)
        return;
    // The core: two or three cells across, bright, and always two tones above what is behind it.
    const across = acrossOf(a);
    const ix = Math.floor(cx) - ((across - 1) >> 1);
    const iy = Math.floor(cy) - ((across - 1) >> 1);
    // (`light`, THE DRAWING IN: a core goes out with the rest of it.)
    const core = (0, engine_1.shade)((0, engine_1.mix)(colour, CORE, exports.SMUDGE.core), light);
    for (let y = iy; y < iy + across; y += 1) {
        for (let x = ix; x < ix + across; x += 1) {
            if (x < 0 || x >= w || y < 0 || y >= h)
                continue;
            pixels[y * w + x] = light < 1 || luma(core) >= luma(pixels[y * w + x]) + 2 * exports.TONE_STEP ? core : CORE;
        }
    }
    const hx = Math.floor(cx);
    const hy = Math.floor(cy);
    if ((trait & 4) !== 0 && zoom >= exports.SMUDGE.heartFrom && hx >= 0 && hx < w && hy >= 0 && hy < h)
        pixels[hy * w + hx] = HOLE;
}
/** The stirring's heat at a place in the universe, 0 to 1. */
function heatAt(heat, x, y) {
    const v = heat[Math.min(exports.HEAT_H - 1, ((y / rails_1.H) * exports.HEAT_H) | 0) * exports.HEAT_W + Math.min(exports.HEAT_W - 1, ((x / rails_1.W) * exports.HEAT_W) | 0)];
    return v > 1 ? 1 : v;
}
/**
 * The galaxies of the web alone, through this camera, on `pixels` as they are: none of its haze, none of its holes, and not dot
 * `skip` (the one you are in: `dive.ts`).
 */
function renderNeighbours(state, pixels, palette, env, cam, skip) {
    if ((0, darkmatter_1.shownScale)(state.rails.f) < 1)
        return;
    colours(state, palette, env.ground ?? 0, cam.z);
    setSparkle(state, env, exports.CYCLICAL_CLOCK.now());
    drawMatter(state, pixels, env.w, env.h, viewAt(env.w, env.h, cam, (0, exports.spreadOf)(state)), null, skip, cam.z, env.still === true);
}
/**
 * The matter: colour by what it has left, brightness by how hard it burns now (and how hard you stirred it, POINTER's
 * FRICTION). Zoomed in to the KNOT rung each dot is a small smudge of light, a galaxy seen from afar.
 */
function drawMatter(state, pixels, w, h, view, heat, skip = -1, seen = view.z, still = false) {
    const { s, ox, oy, ws, hs, free } = view;
    const { rails, cycle } = state;
    const deep = liftView(w, h, { x: view.cx, y: view.cy, z: view.z, lift: view.lift }, seen, view.k);
    if ((0, lift_1.openAt)(deep.height) > 0) {
        drawDeep(state, pixels, deep, heat, skip, still);
        return;
    }
    const smudge = view.z >= exports.ZOOM.smudgeFrom ? exports.ZOOM.smudge * view.z : 0;
    // A galaxy's kind sets its smudge's size (and, from SMUDGE.shapeFrom, its shape): one trait byte a dot (`traitsOf`).
    const traits = smudge > 0 ? traitsOf(cycle) : NO_TRAITS;
    const band = bandNow(state);
    const drawnOut = band === null ? 1 : rim_look_1.GOING.long;
    const biggest = smudge > 0 ? smudgeRadius(view.z, 2) * (1 + exports.SMUDGE.longer) * exports.SMUDGE.halo * drawnOut + 1 : 0;
    const shaped = view.z >= exports.SMUDGE.shapeFrom;
    const crowd = state.crowd;
    crowd.n = 0;
    const edge = free ? 0 : -1;
    const dwarfs = dwarfs_1.DWARFS.on ? (0, dwarfs_1.dwarfsOf)(cycle) : null;
    const pairs = (0, pair_map_1.pairsAt)(state);
    for (let i = 0; i < cycle.matter.n; i += 1) {
        // (What the edge has taken is there a moment longer, a dotted stroke.)
        if ((rails.matterIn[i] === 1 && (band === null || rails.t >= band.until[i])) || i === skip)
            continue;
        let fx = rails.matterX[i] * s - ox;
        let fy = rails.matterY[i] * s - oy;
        // GALAXIES MEET: where the pass has it; the lighter one, once the two are one, not at all.
        if (pairs !== null && pairs.flags[i] !== 0) {
            if ((0, pair_map_1.oneWith)(state, i) !== i)
                continue;
            const at = (0, pair_map_1.pairPlace)(state, i, deep);
            [fx, fy] = [free ? fold(at.x, ws) : at.x, free ? fold(at.y, hs) : at.y];
        }
        if (fx < 0 && fx <= edge)
            fx += ws;
        if (fy < 0 && fy <= edge)
            fy += hs;
        let x = 0;
        let y = 0;
        if (smudge === 0) {
            x = fx | 0;
            y = fy | 0;
            if (x < 0 || x >= w || y < 0 || y >= h)
                continue;
        }
        else if ((fx > w + biggest && fx - ws < -biggest) || (fy > h + biggest && fy - hs < -biggest))
            continue;
        const colour = pairs === null ? inkOf(state, i, heat, 0, dwarfs) : (0, pair_map_1.burstInk)(state, i, inkOf(state, i, heat, 0, dwarfs));
        if (smudge === 0)
            pixels[y * w + x] = colour;
        else {
            const trait = traits.length > i ? traits[i] : exports.TRAIT_PLAIN;
            const r = smudgeRadius(view.z, trait);
            const reachR = shaped ? r * longOf(view.z) * exports.SMUDGE.halo * (band !== null && rails.f > band.from[i] ? drawnOut : 1) + 1 : r;
            for (const sx of copiesOf(fx, ws, w, reachR, true)) {
                for (const sy of copiesOf(fy, hs, h, reachR, true)) {
                    if (shaped)
                        crowdAdd(crowd, sx, sy, r, colour, trait, view.z, i);
                    else
                        smudgeAt(pixels, w, h, sx, sy, r, colour, band === null ? 0 : 1 - (0, exports.goingNow)(state, i).left, trait);
                }
            }
        }
    }
    if (shaped)
        crowdDraw(crowd, pixels, w, h, { state, heat, floor: 0, whole: still });
}
/** A galaxy's ink: its colour by what it has left, its light by how hard it burns now (and how hard you stirred it). `older`
 * (UV1a): that many age steps on (`STAMP_LOOK.age` of the colour's steps each), as a stamp's core and swell are read. `dwarfs` (UV1b):
 * the web's own drawing, where a dwarf sparkles or sits dim (dwarfs.ts); without them (a stamp, the sky inside a galaxy) the ink is steady. */
function inkOf(state, i, heat, older = 0, dwarfs = null) {
    const { rails } = state;
    const going = (0, exports.goingNow)(state, i);
    const stirred = heat === null ? 0 : heatAt(heat, rails.matterX[i], rails.matterY[i]);
    const burn = rails.friction[i] + stirred * exports.POKE.burn;
    const k = Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1));
    const m = Math.round(Math.min(1, Math.sqrt(burn * BURN_FULL)) * (BRIGHT_STEPS - 1));
    const aged = older === 0 && going.shown === 1 ? k : Math.min(POTENTIAL_STEPS - 1, Math.max(0, k - older * exports.STAMP_LOOK.age - Math.round(rim_look_1.GOING.cooler * (1 - going.shown))));
    let lit = state.matterLut[aged * BRIGHT_STEPS + m];
    // (Each universe's own bursts: with PARALLEL on, several are drawn in one picture.)
    if (SPARKLE.of !== state.cycle)
        setBlue(state.cycle);
    const blue = SPARKLE.blue === null ? 0 : (0, last_blue_1.blueAt)(SPARKLE.blue, i, rails.f);
    if (blue > 0)
        lit = (0, engine_1.mix)(lit, state.matterLut[state.matterLut.length - 1], blue);
    if (dwarfs !== null && dwarfs.is[i] !== 0)
        lit = (0, dwarfs_1.dwarfInk)(lit, dwarfs, i, rails.potential[i], Math.min(1, Math.sqrt(rails.friction[i] * BURN_FULL)), stirred, SPARKLE.moment, SPARKLE.calm);
    return dimmed(state, lit, going);
}
/** The ink of suns just lit: the freshest matter's, burning full, a little toward white (GALAXIES MEET). */
const topInk = (state) => (0, engine_1.mix)(state.matterLut[(POTENTIAL_STEPS - 1) * BRIGHT_STEPS + BRIGHT_STEPS - 1], CORE, 0.3);
exports.topInk = topInk;
/** THE DRAWING IN (`rim-look.ts`): how galaxy `i` stands as the edge of the dark comes for it, and an ink of its with the light it has then. */
const RIM_NOW = { of: null, f: -1, band: null };
function bandNow({ cycle, rails }) {
    if (RIM_NOW.of !== cycle || RIM_NOW.f !== rails.f)
        Object.assign(RIM_NOW, { of: cycle, f: rails.f, band: (0, rim_look_1.bandAt)(cycle, rails.f) });
    return RIM_NOW.band;
}
const goingNow = (state, i) => (0, rim_look_1.goingOf)(state.cycle, bandNow(state), i, state.rails.f);
exports.goingNow = goingNow;
const dimmed = (state, ink, going) => (going.light === 1 ? ink : (0, engine_1.mix)(state.ground === 0 ? (0, engine_1.pixel)(0, 0, 0) : state.ground, ink, going.light));
/** UV1b: the frame's moment, and whether the sparkle is held still; and the last blue ones of the cycle being drawn (`of`), or null. */
const SPARKLE = { moment: 0, calm: true, of: null, blue: null };
function setBlue(cycle) {
    SPARKLE.of = cycle;
    SPARKLE.blue = (0, last_blue_1.lastBlueOf)(cycle);
}
/** Held still under reduced motion and whenever time is not at its own pace (sped up, WATCH THE CYCLE, the glide back to NOW): a spell lasts seconds, so faster it is noise. */
function setSparkle(state, env, real) {
    const { clock } = state.root.sandbox;
    SPARKLE.moment = momentOf(state);
    setBlue(state.cycle);
    greatAhead(state.cycle);
    SPARKLE.calm = env.still === true || (0, sandbox_1.speedNow)(clock, real) > 1 || (0, sandbox_1.gliding)(clock, real);
}
/** The sparkle's moment moved on in a picture that this file does not draw (`block.ts`, turning): else it would stand still, and leap when the map is back. */
function sparkleOn(state, env) {
    const { clock } = state.root.sandbox;
    const real = exports.CYCLICAL_CLOCK.now();
    SPARKLE.moment = momentOf(state);
    SPARKLE.calm = env.still === true || (0, sandbox_1.speedNow)(clock, real) > 1 || (0, sandbox_1.gliding)(clock, real);
}
/**
 * UV1a's look: a step of age (of POTENTIAL_STEPS' 32) and how far a bright cell goes to white.
 */
exports.STAMP_LOOK = { age: 4, bright: 0.55 };
/** Each sky's own stamps: which are made and which still wait hangs on the way it came, and on nothing another sky did. */
const STAMPS_KEPT = new WeakMap();
function stampsOf(state) {
    let kept = STAMPS_KEPT.get(state);
    if (kept === undefined)
        STAMPS_KEPT.set(state, (kept = (0, stamps_1.makeCache)()));
    return kept;
}
/** So many stamps may be made again: once a step, not once a picture, so that a picture drawn twice is the same twice. */
const stampsAgain = (state) => stampsOf(state).begin(stamps_1.STAMPS.made);
exports.stampsAgain = stampsAgain;
/** The stamp drawn now: its long half in cells, the galaxy's twelve colours (four ages by three tones), its young share. */
exports.STAMP_NOW = { cells: 0, young: 0, gain: 1, tones: new Uint32Array(12), ink: (tone, shift) => exports.STAMP_NOW.tones[(shift + 1) * 3 + tone - 1] };
/** A galaxy's light as `drawDeep` puts it on the floor (-1: its ink as it is). */
function litOf(ink, light, floor) {
    if (light < 0)
        return ink;
    return light < 1 ? (0, engine_1.mix)(floor, ink, light) : (0, engine_1.shade)(ink, Math.min(light, 255 / Math.max(1, ink & 255, (ink >>> 8) & 255, (ink >>> 16) & 255)));
}
/** The giant or the dwarf drawn now, and the light its suns are to have (null: another galaxy, or its stamp). */
const SWARM_NOW = { swarm: null, want: 0, older: 0, shines: [0, 0, 0, 0, 0, 0] };
const swarmInk = (tone, older) => exports.STAMP_NOW.ink(tone, older ? 1 : 0);
/** The least half (cells) a galaxy is drawn sun by sun at. */
exports.SWARM_FROM = 2;
const NO_CELLS = { dens: new Uint8Array(0), shift: new Int8Array(0) };
/** The galaxy `stampFor` was asked for last, put down: a giant and a dwarf sun by sun (`giants.ts`), another by its stamp. */
function grainsAt(pixels, w, h, x, y, stamp, part) {
    const { swarm, want, older, shines } = SWARM_NOW;
    if (swarm !== null)
        (0, giants_1.swarmAt)(pixels, w, h, x, y, exports.STAMP_NOW.cells, swarm, want, one_light_1.LIES, swarmInk, shines, older, part);
    else
        (0, stamps_1.stampAt)(pixels, w, h, x, y, stamp, exports.STAMP_NOW.cells, exports.STAMP_NOW.ink, exports.STAMP_NOW.young, part, exports.STAMP_NOW.gain);
}
/**
 * Crowd member `j`'s stamp if it is stamped (GALAXY-LIFE 15.2: its own dealt arms, from the seed the dive enters), or null for the
 * plain oval. Sets STAMP_NOW to what `stampAt` reads.
 * `always`: a stamp however small it is (GALAXIES MEET's two).
 */
function stampFor(c, j, source, always = false) {
    const i = c.dot[j];
    if (i < 0)
        return null;
    const trait = c.trait[j];
    const kindIx = trait & 3;
    const kind = places_1.KIND_IDS[kindIx];
    const look = (0, stamps_1.lookOf)(kind);
    const long = longOf(c.zoom[j]);
    const r = c.r[j];
    // The oval as `shapeAt` draws it: a spiral long and flat, turned by its trait; a giant and a dwarf round.
    const a = kindIx === 1 ? r * long : r;
    const flat = kindIx === 1 ? exports.SMUDGE.flat / long : 1;
    // EACH GIANT ITS OWN, and each dwarf: no stamp, its own suns one by one (from where there is room for more than a cell or two).
    const swarms = !always && kindIx !== 1 && giants_1.GIANT.on && one_light_1.ONE_LIGHT.on && stamps_1.STAMPS.on;
    if (!always && !(swarms ? a >= exports.SWARM_FROM : (0, stamps_1.stampable)(look, a, flat)))
        return null;
    const tilt = kindIx === 1 ? (((trait >> 3) & 31) * Math.PI) / 32 : 0;
    const { state, heat, floor } = source;
    const seed = (0, galaxies_1.galaxySeed)(state.u, state.n, state.cycle.matter, i);
    const giant = swarms && kindIx === 2 ? (0, giants_1.giantOf)(state.cycle, (0, places_1.patchIndexOf)(state.cycle.matter.qx[i], state.cycle.matter.qy[i]), state.rails.f, (0, exports.allMeetings)(state.cycle)) : null;
    SWARM_NOW.swarm = giant !== null ? (0, giants_1.giantSwarm)(giant, seed) : swarms ? (0, giants_1.dwarfSwarm)(seed) : null;
    const stamp = swarms ? { look, seed, n: 0, half: Math.round(a), flat: giant?.flat ?? 1, tilt: giant?.lean ?? 0, arms: 0, bar: false, sense: 0, ...NO_CELLS } : stampsOf(state).get(look, kind, seed, a, flat, tilt, always || source.whole === true);
    const light = c.light[j];
    const going = (0, exports.goingNow)(state, i).light;
    for (let s = -1; s <= 2; s += 1) {
        const base = litOf(inkOf(state, i, heat, s), light, floor);
        exports.STAMP_NOW.tones[(s + 1) * 3] = base;
        exports.STAMP_NOW.tones[(s + 1) * 3 + 1] = (0, engine_1.shade)((0, engine_1.mix)(base, CORE, exports.SMUDGE.middle), going);
        exports.STAMP_NOW.tones[(s + 1) * 3 + 2] = (0, engine_1.shade)((0, engine_1.mix)(base, CORE, exports.STAMP_LOOK.bright), going);
    }
    // Young grains on its arms while it has fuel and burns.
    const m = Math.min(1, Math.sqrt(state.rails.friction[i] * BURN_FULL));
    exports.STAMP_NOW.young = state.rails.potential[i] * m;
    exports.STAMP_NOW.cells = a;
    // A GALAXY'S LIGHT IS ONE SUM: as many grains as the light takes that it has at this distance, its core's taken off (`coreAt`).
    exports.STAMP_NOW.gain = 1;
    if (swarms) {
        const across = kindIx === 0 ? 0 : acrossOf(a);
        SWARM_NOW.want = Math.max(0, (0, one_light_1.lightAt)(kind, c.colour[j], c.zoom[j]) * a * a - across * across * (0, one_light_1.lightOf)((0, engine_1.mix)(c.colour[j], CORE, exports.SMUDGE.core)));
        // (From the one colour its smudge has to its older suns' as its own sky comes.)
        // (A dwarf's suns are all of one age.)
        SWARM_NOW.older = kindIx === 0 ? 0 : smooth(Math.min(1, Math.max(0, Math.log(c.zoom[j] / one_light_1.ONE_LIGHT.from) / Math.log(one_light_1.ONE_LIGHT.full / one_light_1.ONE_LIGHT.from))));
        for (let tone = 1; tone <= 3; tone += 1)
            for (const old of [false, true])
                SWARM_NOW.shines[tone - 1 + (old ? 3 : 0)] = (0, one_light_1.lightOf)(swarmInk(tone, old));
    }
    else if (one_light_1.ONE_LIGHT.on && !always && stamp.thick !== undefined) {
        const across = kindIx === 0 ? 0 : acrossOf(a);
        const core = across * across * (0, one_light_1.lightOf)((0, engine_1.mix)(c.colour[j], CORE, exports.SMUDGE.core));
        exports.STAMP_NOW.gain = (0, one_light_1.grainsFor)(stamp.thick, stamp.half, flat, exports.STAMP_NOW.tones, exports.STAMP_NOW.young, Math.max(0, (0, one_light_1.lightAt)(kind, c.colour[j], c.zoom[j]) - core / (a * a)));
    }
    return stamp;
}
/**
 * The web in depth (DIVE part 3; Luke, 2026-12-11: "weeding through the universe on the way to it"): each galaxy at its own zoom
 * (`./lift.ts`), so those nearer than the one you go to grow and slide out past the edges and those beyond it stay behind, dimmer.
 */
function drawDeep(state, pixels, view, heat, skip, still) {
    const { w, h } = view;
    const traits = traitsOf(state.cycle);
    const floor = state.ground === 0 ? (0, engine_1.pixel)(0, 0, 0) : state.ground;
    const crowd = state.crowd;
    crowd.n = 0;
    crowd.stood = -1;
    crowd.left = state.standIn?.left;
    const band = bandNow(state);
    const lens = (0, pair_map_1.lensOf)(state);
    (0, lift_1.placeDots)(placed, state.cycle, state.rails, view, MARGIN * lens, 0, undefined, band?.until);
    // GALAXIES MEET: the two of a meeting where the pass has them; those with their grains are drawn after the crowd.
    const jobs = pair_map_1.MEET.on ? (0, pair_map_1.pairJobs)(state, view, skip, still) : [];
    if (pair_map_1.MEET.on)
        (0, pair_map_1.pairsInto)(placed, state, view, MARGIN * lens, 0, new Set(jobs.map((job) => job.meet)));
    const dwarfs = dwarfs_1.DWARFS.on ? (0, dwarfs_1.dwarfsOf)(state.cycle) : null;
    for (let n = 0; n < placed.n; n += 1) {
        const i = placed.dot[n];
        const zoom = placed.zoom[n];
        const x = placed.x[n];
        const y = placed.y[n];
        if (zoom < exports.ZOOM.smudgeFrom && (x < 0 || x >= w || y < 0 || y >= h))
            continue;
        // (Of no colour, it is not drawn, but has its share of the crowd's cells: the rest look the same without it.)
        if (i === skip) {
            crowdAdd(crowd, x, y, smudgeRadius(zoom, traits[i]) * lens, 0, traits[i], zoom);
            continue;
        }
        const light = placed.light[n] * (lens === 1 ? 1 : (0, pair_map_1.besideRide)(state, i, zoom));
        if (light <= 0.02 && lens !== 1)
            continue;
        const ink = pair_map_1.MEET.on ? (0, pair_map_1.burstInk)(state, i, inkOf(state, i, heat, 0, dwarfs)) : inkOf(state, i, heat, 0, dwarfs);
        // (No brighter than its own colour goes: past that it would turn white.)
        const colour = light < 1 ? (0, engine_1.mix)(floor, ink, light) : (0, engine_1.shade)(ink, Math.min(light, 255 / Math.max(1, ink & 255, (ink >>> 8) & 255, (ink >>> 16) & 255)));
        if (zoom < exports.ZOOM.smudgeFrom) {
            pixels[Math.floor(y) * w + Math.floor(x)] = colour;
            continue;
        }
        const r = smudgeRadius(zoom, traits[i]) * (lens === 1 ? 1 : (0, pair_map_1.lensFor)(state, i));
        if (i === state.standIn?.dot)
            crowd.stood = crowd.n;
        if (zoom >= exports.SMUDGE.blend)
            crowdAdd(crowd, x, y, r, colour, traits[i], zoom, i, light);
        else
            smudgeAt(pixels, w, h, x, y, r, colour, band === null ? 0 : 1 - (0, exports.goingNow)(state, i).left, traits[i]);
    }
    crowdDraw(crowd, pixels, w, h, { state, heat, floor, whole: still });
    if (jobs.length > 0)
        (0, pair_map_1.drawPairs)(state, pixels, view, heat, floor, jobs);
}
/** How far past the screen's edges a galaxy may stand and still show on it: the biggest one's long half, halo and all. */
const MARGIN = 92;
/**
 * THE DRIVE'S WINDOW (as STARFIELDPLUS's `__debaserDriveSeen`; C3's lag, 2026-12-13): the local drive
 * (`scripts/drive-omega-cosmology.cjs`) leaves `globalThis.__debaserDriveSeen` in the sky's thread, and each frame drawn says
 * here the moment it was drawn at, the real time, and the clock SANDBOX gave the sky, so the drive can set the frame beside
 * the readout. Nothing shipped sets it: on the served site it is absent and nothing changes.
 */
function driveSeen(state, cam, sigma) {
    const seen = globalThis.__debaserDriveSeen;
    if (typeof seen !== 'object' || seen === null)
        return;
    const clock = state.root.sandbox.clock;
    const was = seen.cyclical?.frames ?? 0;
    seen.cyclical = {
        frames: was + 1,
        f: state.rails.f,
        n: state.n,
        moment: momentOf(state),
        real: exports.CYCLICAL_CLOCK.now(),
        clock: { own: clock.own, paused: clock.paused, speed: clock.speed, pace: clock.pace, anchorSim: clock.anchorSim, anchorReal: clock.anchorReal },
        cam: { x: cam.x, y: cam.y, z: cam.z },
        sigma,
    };
}
/**
 * One pane drawn into `pixels`, `env.w` by `env.h`, through `view`; `pulse`: the realm's pulse this frame (0 to 1). `main`: the
 * one universe on the screen, which alone carries your pokes.
 */
/** FOUR WAYS OF SEEING, WEIGHT: the opening's own picture, on the map's scale (`weighLight`), till here (a share of the cycle); then the map comes over it as it thins. */
const WEIGHS = { from: 0.05, full: 0.08 };
/** Every black hole of the whole universe as `renderPane` draws it, once each: its middle (cells), its disc, its ring of light, and as far as anything of it is drawn (its bending, its jets and bubbles). Yours too. */
function holesWhole(state, env) {
    const { rails, cycle } = state;
    const { s, ox, oy, k: spread } = lowView(env.w, env.h, viewAt(env.w, env.h, state.root.cam, (0, exports.spreadOf)(state)));
    const out = [];
    const add = (id, x, y, r, blows = false) => {
        if (r > 0)
            out.push({ id, x: x * s - ox, y: y * s - oy, r, ring: r + ringOf(r), reach: Math.max(r * exports.RING, r + ringOf(r), blows ? r * (hole_look_1.BUBBLE_LONGEST * 1.25 + 3) : 0, r + (r > lensing_1.BIGGEST_DISC * lensUnit ? (0, lensing_1.lensReach)(Infinity, lensUnit) : 0)) });
    };
    for (let k = 0; k < cycle.holes.length; k += 1)
        if (stands(cycle, rails, k))
            add(k, rails.holeX[k], rails.holeY[k], holeDisc(cycle, rails, k, s / (spread / (0, pair_map_1.lensOf)(state)), env.h), (0, hole_look_1.holeLookOf)(cycle, k, rails.t, rails.f).state !== 0 || (0, hole_look_1.bubbleOf)(cycle, k, rails.t, rails.f) !== null);
    if (!dropsHidden)
        for (const poke of state.root.pokes)
            if (poke.kind === 'hole')
                add(-poke.at, poke.x, poke.y, discOf(pokeMass(exports.CYCLICAL_CLOCK.now() - poke.at), s / (spread / (0, pair_map_1.lensOf)(state)), env.h));
    return out;
}
/** What the dark matter is told of the time besides the moment (`DarkView`): the step it is, how long a cycle lasts on its clock, whether that is everybody's. */
function ticksOf(state) {
    const { on, clock } = state.root.sandbox;
    const real = exports.CYCLICAL_CLOCK.now();
    return { tick: state.tick, steps: state.steps ?? state.tick, lasts: (state.minutes * 60000) / Math.max(1, (0, sandbox_1.speedNow)(clock, real)), shared: !on && !(0, sandbox_1.gliding)(clock, real) };
}
/** The web by its weight, in place of its light (`../seeing/weigh-web.ts`): the hidden sheet, every galaxy where it is drawn, every hole. */
function weighed(state, pixels, palette, w, h, view, low, seen, cycle, rails, calm, clock, main, still) {
    // (A ride's lens draws the holes as much bigger as the rest: it is no spread of theirs.)
    if ((0, pair_map_1.lensOf)(state) !== 1)
        low = { ...low, k: low.k / (0, pair_map_1.lensOf)(state) };
    const { s, ox, oy, ws, hs, free } = low;
    pixels.fill(0);
    Object.assign(state, { countKey: '', countW: w, countH: h });
    state.gooStale = true;
    const share = Math.min(1, (rails.f - WEIGHS.from) / (WEIGHS.full - WEIGHS.from));
    if (share < 1) {
        (0, darkmatter_1.drawUnseen)(pixels, w, h, { ...low, seen, ...ticksOf(state) }, cycle, rails, palette, state.ground, clock, calm, () => 0);
        (0, weigh_web_1.weighLight)(pixels, w, palette, state.ground, 1 - (0, cycle_1.ease)(share));
    }
    (0, weigh_web_1.weighWeb)(pixels, w, h, low, seen, cycle, rails, palette, state.ground, (0, cycle_1.ease)(share), still, (put) => {
        const traits = traitsOf(cycle);
        const deep = liftView(w, h, { x: view.cx, y: view.cy, z: view.z, lift: view.lift }, seen, view.k);
        if ((0, lift_1.openAt)(deep.height) > 0) {
            (0, lift_1.placeDots)(placed, cycle, rails, deep, MARGIN);
            if (pair_map_1.MEET.on)
                (0, pair_map_1.pairsInto)(placed, state, deep, MARGIN);
            for (let n = 0; n < placed.n; n += 1)
                put(placed.x[n], placed.y[n], smudgeRadius(placed.zoom[n], traits[placed.dot[n]]) * (0, pair_map_1.lensOf)(state), false);
        }
        else
            for (let i = 0; i < cycle.matter.n; i += 1) {
                if (rails.matterIn[i] === 1 || (pair_map_1.MEET.on && (0, pair_map_1.oneWith)(state, i) !== i))
                    continue;
                const r = view.z >= exports.ZOOM.smudgeFrom ? smudgeRadius(view.z, traits[i]) : 0;
                // (A cell each, and all of them there: its one place, and no list made for each of eighteen thousand.)
                if (r === 0 && view.free) {
                    const x = fold(rails.matterX[i] * view.s - view.ox, view.ws);
                    const y = fold(rails.matterY[i] * view.s - view.oy, view.hs);
                    if (x < w && y < h)
                        put(x, y, 0, false);
                    continue;
                }
                for (const x of copiesOf(rails.matterX[i] * view.s - view.ox, view.ws, w, r * 2, view.free))
                    for (const y of copiesOf(rails.matterY[i] * view.s - view.oy, view.hs, h, r * 2, view.free))
                        put(x, y, r, false);
            }
        if (main && state.root.round !== undefined && state.root.round.places.length === 0)
            (0, darkmatter_1.keepBare)(state.root.round, pixels);
        for (let k = 0; k < cycle.holes.length; k += 1) {
            if (!stands(cycle, rails, k))
                continue;
            const r = holeDisc(cycle, rails, k, s / low.k, h);
            if (!(r > 0))
                continue; // (Just born, it comes from nothing here as everywhere.)
            for (const x of copiesOf(rails.holeX[k] * s - ox, ws, w, r, free))
                for (const y of copiesOf(rails.holeY[k] * s - oy, hs, h, r, free))
                    put(x, y, r, true);
        }
        // Your own, as they grow and go (POINTER's BLACK HOLE).
        if (main && !dropsHidden)
            for (const poke of state.root.pokes) {
                const mass = poke.kind === 'hole' ? pokeMass(exports.CYCLICAL_CLOCK.now() - poke.at) : 0;
                if (!(mass > 0))
                    continue;
                const r = discOf(mass, s / low.k, h);
                for (const x of copiesOf(poke.x * s - ox, ws, w, r, true))
                    for (const y of copiesOf(poke.y * s - oy, hs, h, r, true))
                        put(x, y, r, true);
            }
    });
}
/**
 * THE BLACK ENDING (`rim-look.ts`), where it stands: `black`, nothing is left to see; `rises`, the crunch's lights come up out of it, where
 * they will stand as it begins; `laid`, the share of the cycle by which the universe is laid on the screen: the crunch's first, all through
 * the rise. When it is calm there is no rise: black until the small universe's still picture.
 */
function endingAt(state, env) {
    const { f } = state.rails;
    // DARK MATTER's ending and opening: not in reduced motion, nor at SANDBOX's speeds where each turn would be a flash.
    const speed = (0, sandbox_1.speedNow)(state.root.sandbox.clock, exports.CYCLICAL_CLOCK.now());
    const calm = env.still === true || speed > 100;
    const comes = f >= rim_look_1.ENDS.rise && f < darkmatter_1.ENDING.from && (0, rim_look_1.goesOf)(state.cycle) !== null;
    const rises = comes && !calm;
    const black = darkmatter_1.DARK.look !== 'goo' && ((0, rim_look_1.blackAt)(state.cycle, f) || (comes && calm && f < rim_look_1.ENDS.still));
    return { black, rises, laid: rises ? darkmatter_1.ENDING.from : f, calm, speed };
}
function renderPane(state, pixels, palette, env, pulse, view, main) {
    const { w, h } = env;
    const seen = main ? view.z * Math.exp(-state.root.lag) : view.z;
    colours(state, palette, env.ground ?? 0, seen);
    const low = lowView(w, h, view);
    const { s, ox, oy, ws, hs, free } = low;
    const rails = state.rails;
    const cycle = state.cycle;
    const cam = { x: view.cx, y: view.cy, z: view.z };
    // Smaller than full size: the zoom into the next cycle (and, through its last frames, the next cycle showing through the
    // dust square by square), or the new cycle spreading back out.
    const sigma = (0, darkmatter_1.shownScale)(rails.f);
    // THE BLACK ENDING: from POINT B nothing is left to see; then the crunch's lights come up. (The next opening is still made meanwhile, inside `drawEnding`.)
    const { black, rises, laid, calm, speed } = endingAt(state, env);
    if (main)
        driveSeen(state, cam, sigma);
    const small = (0, darkmatter_1.shownScale)(laid);
    const smallView = { s: viewOf(w, h).s * small * cam.z, cx: cam.x, cy: cam.y, clock: momentOf(state) / Math.max(1, speed) };
    const ending = () => (0, darkmatter_1.drawEnding)(pixels, w, h, rails.f, palette, state.ground, state.next?.cycle ?? null, calm, smallView);
    if (black) {
        pixels.fill(0);
        if (sigma < 1)
            ending();
        Object.assign(state, { countKey: '', countW: w, countH: h, gooStale: true });
        return;
    }
    if (sigma < 1) {
        // (WEIGHT: what stands shrinks as the universe does; what the last pinch makes of it is on the map's scale too.)
        const weighs = looking_1.SEEING.layer === 'weight';
        // (The rise lasts minutes, over a universe that stands still: its lights are gathered once, and again only when what they are made of has
        // changed: the cycle, the next one, the colours, the screen, the place looked at.)
        const riseFor = rises ? [cycle, state.next?.cycle, state.palette, state.ground, state.haze, state.seenIn, w, h, smallView.s, cam.x, cam.y, state.lenses] : null;
        const kept = riseFor !== null && state.rise !== undefined && riseFor.every((v, k) => v === state.rise?.of[k]);
        if (riseFor === null)
            state.rise = undefined;
        if (kept) {
            // (Nothing of the zoom's picture is needed.)
        }
        else if (weighs && rails.f >= cycle_1.STILL_FROM) {
            const ss = viewOf(w, h).s * small * cam.z;
            (0, weigh_web_1.weighSmall)(pixels, w, h, ss, cam.x, cam.y, palette, state.ground, (put) => {
                const traits = traitsOf(cycle);
                for (let i = 0; i < cycle.matter.n; i += 1)
                    if (rails.matterIn[i] !== 1)
                        put(rails.matterX[i], rails.matterY[i], smudgeRadius(cam.z * small, traits[i]) * (cam.z * small >= exports.ZOOM.smudgeFrom ? 1 : 0), false);
                for (let k = 0; k < cycle.holes.length; k += 1) {
                    const r = stands(cycle, rails, k) ? holeDisc(cycle, rails, k, ss, h) : 0;
                    if (r > 0)
                        put(rails.holeX[k], rails.holeY[k], r, true);
                }
            });
        }
        else
            drawSmall(state, state.small, cycle, rails, small, pixels, w, h, cam);
        const next = state.next;
        // (COSMOLOGY's pinch: where the small universe shows each old hole, and the clock, `drawEnding`'s `SmallView`.)
        if (darkmatter_1.DARK.look !== 'goo') {
            ending();
            if (riseFor !== null) {
                if (!kept)
                    state.rise = { of: riseFor, lights: (0, darkmatter_1.riseOf)(pixels, w, h, palette, state.ground, state.next?.cycle ?? null, smallView) };
                if (state.rise !== undefined)
                    (0, darkmatter_1.drawRise)(pixels, state.rise.lights, rails.f, state.ground);
            }
        }
        else if (rails.f >= cycle_1.DISSOLVE_FROM && next !== null) {
            if (state.other.length !== w * h)
                state.other = new Uint32Array(w * h);
            const other = state.other;
            drawSmall(state, state.smallNext, next.cycle, next.rails, sigma, other, w, h, cam);
            const u = (rails.f - cycle_1.DISSOLVE_FROM) / (1 - cycle_1.DISSOLVE_FROM);
            for (let y = 0; y < h; y += 1)
                for (let x = 0; x < w; x += 1)
                    if (turnOf(x, y) < u)
                        pixels[y * w + x] = other[y * w + x];
        }
        state.gooStale = true;
        if (weighs)
            (0, weigh_web_1.weighLight)(pixels, w, palette, state.ground);
        return;
    }
    if (looking_1.SEEING.layer === 'weight' && rails.f >= WEIGHS.from) {
        weighed(state, pixels, palette, w, h, view, low, seen, cycle, rails, calm, momentOf(state) / Math.max(1, speed), main, env.still === true);
        return;
    }
    if (darkmatter_1.DARK.look === 'goo')
        countGoo(state, w, h, low);
    if (darkmatter_1.DARK.look !== 'goo') {
        Object.assign(state, { countKey: '', countW: w, countH: h });
        pixels.fill(0);
    }
    else if (low.g > 1)
        drawCoarse(state, low, w, h);
    else if (state.gooStale) {
        drawGoo(state, w, h, s, 0, h, state.density, state.gooLayer, low.bx, low.by);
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
        drawGoo(state, w, h, s, Math.floor((band * h) / exports.GOO_PARTS), Math.floor(((band + 1) * h) / exports.GOO_PARTS), state.gooFrozen, state.gooBack, low.bx, low.by);
        state.band = (band + 1) % exports.GOO_PARTS;
        if (state.band === 0) {
            const shown = state.gooLayer;
            state.gooLayer = state.gooBack;
            state.gooBack = shown;
        }
    }
    if (darkmatter_1.DARK.look === 'goo')
        pixels.set(state.gooLayer);
    // UV3b: the web's threads bend toward a hole that is taking something (web-bend.ts), on the goo alone, before anything else is laid.
    // (GL6b: a hole keeps its size while space spreads, its disc from the size zoom; the frame's callers hand it `s`.)
    const unvFrame = { cycle, rails, s, ox, oy, ws, hs, free, discOf: (mass, at, hh) => discOf(mass, at / (low.k / (0, pair_map_1.lensOf)(state)), hh), grown: (k) => (0, exports.grownOf)(cycle, rails.f, k), copiesOf };
    if (darkmatter_1.DARK.look === 'goo')
        (0, web_bend_1.bendWebToHoles)(pixels, w, h, unvFrame);
    // OMEGA GRAND part 4: the far galaxies behind the web and each galaxy's companions (`deepfield.ts`), under the galaxies.
    const brightest = (i) => state.matterLut[Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1)) * BRIGHT_STEPS + BRIGHT_STEPS - 1];
    if (view.z <= deepfield_1.DEEP.from && env.still !== true)
        (0, deepfield_1.practiseWeb)({ n: cycle.matter.n, x: rails.matterX, y: rails.matterY, gone: rails.matterIn, colour: brightest });
    if (view.z > deepfield_1.DEEP.from) {
        const web = (0, deepfield_1.webOf)(cycle);
        (0, deepfield_1.readWeb)(web, `${Math.floor(rails.f * 200)}/${state.matterLut[0]}`, { n: cycle.matter.n, x: rails.matterX, y: rails.matterY, gone: rails.matterIn, colour: brightest });
        // (Seen through a ride's lens there are as many of them as ever: the sky behind is not left bare.)
        (0, deepfield_1.drawDeepField)(pixels, w, h, (0, pair_map_1.lensOf)(state) === 1 ? view : { ...view, z: view.z * (0, pair_map_1.lensOf)(state) }, web, state.ground, (0, pair_map_1.skyBehind)(state));
        // (A galaxy stands nearer or farther than the view: its companions follow its own zoom.)
        if (view.z > deepfield_1.COMPANIONS.from / 2) {
            const traits = traitsOf(cycle);
            (0, deepfield_1.placeStand)(farPlaced, cycle, rails, liftView(w, h, { x: view.cx, y: view.cy, z: view.z, lift: view.lift }, seen, view.k));
            if (pair_map_1.MEET.on)
                (0, pair_map_1.pairsInto)(farPlaced, state, liftView(w, h, { x: view.cx, y: view.cy, z: view.z, lift: view.lift }, seen, view.k), deepfield_1.COMPANIONS.margin, deepfield_1.COMPANIONS.from);
            (0, deepfield_1.drawAllCompanions)(pixels, w, h, farPlaced, (i, zoom) => smudgeRadius(zoom, traits[i]) * longOf(zoom) * (0, pair_map_1.lensFor)(state, i), (i) => dimmed(state, brightest(i), (0, exports.goingNow)(state, i)), state.ground);
        }
    }
    drawMatter(state, pixels, w, h, view, main && state.root.heated ? state.root.heat : null, -1, seen, env.still === true);
    // The dark matter, unseen: what it does to the light behind it (`darkmatter.ts`).
    if (darkmatter_1.DARK.look !== 'goo')
        (0, darkmatter_1.drawUnseen)(pixels, w, h, { ...low, seen, ...ticksOf(state), fast: speed > 100, rough: state.detail !== 'high', round: main ? state.root.round : undefined }, cycle, rails, palette, state.ground, momentOf(state) / Math.max(1, speed), calm, (i) => state.matterLut[Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1)) * BRIGHT_STEPS + BRIGHT_STEPS - 1]);
    // The far galaxies bent round the web (`darkweb.ts`), in the cells nothing has lit; DETAIL LOW leaves them out.
    if (state.detail !== 'low')
        (0, darkweb_1.drawBent)(pixels, w, h, { ...low, tick: state.tick }, cycle, rails, palette, state.ground, (0, darkmatter_1.behindLight)(cycle) * (0, soup_1.webShows)(rails.f));
    // The black holes: the biggest few bend what is behind them, then every hole is a black disc with a faint glow of light
    // round it, so that at POINT B, with the goo and the matter all taken, the holes are what is left to see (Luke: "The holes
    // take it too": "at POINT B the sky is dark, with only the holes left"). Through a moved camera, at each copy that shows.
    const born = bornBySize(cycle, rails);
    const lensed = born.slice(0, Math.min(state.lenses, born.length));
    const also = state.lensAlso ?? -1;
    if (also >= 0 && stands(cycle, rails, also) && !lensed.includes(also))
        lensed.push(also);
    // UV3a: a hole that is feeding or blazing bends the sky too (its light is the web it has pushed), at most FED_LENSES more.
    const looks = new Map();
    let fed = 0;
    for (const k of born) {
        const look = (0, hole_look_1.holeLookOf)(cycle, k, rails.t, rails.f);
        if (look.state === 0)
            continue;
        looks.set(k, look);
        if (fed < FED_LENSES && !lensed.includes(k) && holeDisc(cycle, rails, k, s / (low.k / (0, pair_map_1.lensOf)(state)), h) <= lensing_1.BIGGEST_DISC * lensUnit) {
            lensed.push(k);
            fed += 1;
        }
    }
    // A hole whose disc is past BIGGEST_DISC (a great hole, now drawn at its true size) bends through `RIM.bend`, biggest first, to
    // at most RIM.budget screens of cells a frame; the rest as they always were.
    let rimLeft = exports.RIM.budget * w * h;
    if (main && state.root.round !== undefined && state.root.round.places.length === 0)
        (0, darkmatter_1.keepBare)(state.root.round, pixels);
    for (const k of lensed) {
        const r = holeDisc(cycle, rails, k, s / (low.k / (0, pair_map_1.lensOf)(state)), h);
        const great = r > lensing_1.BIGGEST_DISC * lensUnit;
        if (great && (exports.RIM.bend === null || rimLeft <= 0))
            continue;
        const ring = r * exports.RING;
        const reach = great ? r + (0, lensing_1.lensReach)(Infinity, lensUnit) : ring;
        for (const cx of copiesOf(rails.holeX[k] * s - ox, ws, w, reach, free)) {
            for (const cy of copiesOf(rails.holeY[k] * s - oy, hs, h, reach, free)) {
                if (!great)
                    (0, lensing_1.bendSky)(pixels, w, h, cx, cy, ring, lensUnit);
                else if (exports.RIM.bend !== null && rimLeft > 0)
                    rimLeft -= exports.RIM.bend(pixels, w, h, cx, cy, r, undefined, lensUnit);
            }
        }
    }
    // GL10: a galaxy in its last three minutes, HOME too, is a dotted stream of its own colour winding into its hole (stream-look.ts), under the holes' light.
    if (darkmatter_1.DARK.look === 'goo')
        (0, stream_look_1.drawStreams)(pixels, w, h, unvFrame, (i) => state.matterLut[Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1)) * BRIGHT_STEPS + BRIGHT_STEPS - 1], (0, engine_1.pixel)(255, 250, 235), pair_map_1.MEET.on ? (i) => (0, pair_map_1.oneWith)(state, i) !== i : undefined);
    // Never from POINT B on: the universe holds truly still there (B3, B7).
    const lit = rails.f < cycle_1.STILL_FROM ? pulse * PULSE : 0;
    const bright = (0, engine_1.dye)(palette, PULSE_DYE);
    const floor = state.ground === 0 ? (0, engine_1.pixel)(0, 0, 0) : state.ground;
    for (const k of born) {
        const r = holeDisc(cycle, rails, k, s / (low.k / (0, pair_map_1.lensOf)(state)), h);
        const come = comeOf(cycle, rails.f, k);
        const reach = r + ringOf(r);
        for (const cx of copiesOf(rails.holeX[k] * s - ox, ws, w, reach, free))
            for (const cy of copiesOf(rails.holeY[k] * s - oy, hs, h, reach, free))
                drawHole(state, pixels, w, h, cx, cy, r, lit, bright, floor, rails.f < cycle_1.STILL_FROM, come);
        const look = looks.get(k);
        // UV3b: the bubbles a blazing hole has blown, fading over a few minutes once it is quiet (a faded one in the goo's own tone).
        const bubble = (0, hole_look_1.bubbleOf)(cycle, k, rails.t, rails.f);
        if (look !== undefined || bubble !== null) {
            const ink = holeInksOf(state, look ?? hole_look_1.QUIET_LOOK, bright, floor);
            for (const cx of copiesOf(rails.holeX[k] * s - ox, ws, w, r * (hole_look_1.BUBBLE_LONGEST * 1.25 + 3), free))
                for (const cy of copiesOf(rails.holeY[k] * s - oy, hs, h, r * (hole_look_1.BUBBLE_LONGEST * 1.25 + 3), free)) {
                    if (bubble !== null)
                        (0, hole_look_1.drawBubbles)(pixels, w, h, cx, cy, r, bubble, ink, state.gooLut);
                    if (look !== undefined)
                        (0, hole_look_1.drawHoleLight)(pixels, w, h, cx, cy, r, look, ink, cycle.holes[k].id, rails.f * JET_TURNS);
                }
        }
    }
    // Your black holes (POINTER's BLACK HOLE): the same disc and light, growing, then fading back.
    if (main && !dropsHidden) {
        const real = exports.CYCLICAL_CLOCK.now();
        for (const poke of state.root.pokes) {
            if (poke.kind !== 'hole')
                continue;
            const mass = pokeMass(real - poke.at);
            if (!(mass > 0))
                continue;
            const r = discOf(mass, s / (low.k / (0, pair_map_1.lensOf)(state)), h);
            const reach = r + ringOf(r);
            for (const cx of copiesOf(poke.x * s - ox, ws, w, reach, true))
                for (const cy of copiesOf(poke.y * s - oy, hs, h, reach, true))
                    drawHole(state, pixels, w, h, cx, cy, r, lit, bright, floor, rails.f < cycle_1.STILL_FROM);
        }
    }
    // (WEIGHT, before there is a web to weigh: the opening, on the map's scale.)
    if (looking_1.SEEING.layer === 'weight')
        (0, weigh_web_1.weighLight)(pixels, w, palette, state.ground);
    if (main && looking_1.SEEING.layer === 'weight' && state.root.round?.kept === true)
        (0, weigh_web_1.weighLight)(state.root.round.bare, w, palette, state.ground);
}
/** The box is the observable universe: 93 billion light-years across (the DESIGN's `UNIVERSE_LY`). */
exports.UNIVERSE_LY = 93e9;
const HOME_DOTS = new WeakMap();
/**
 * Home's own matter dot, in every cycle at every DETAIL (the cycle's dots are the web's): of the dots that hold HOME (their
 * starting place in a HOME patch, `galaxies.ts`), the one that started nearest the universe's middle. Not merely the nearest
 * dot: at HIGH the two middle columns are equally near, and that tie went one patch west of HOME (STARFIELD, 2026-12-13: a
 * dive there was an ordinary, unlit galaxy). With no dot in a HOME patch, the nearest.
 */
function homeDotOf(cycle) {
    const kept = HOME_DOTS.get(cycle);
    if (kept !== undefined)
        return kept;
    const m = cycle.matter;
    let best = -1;
    let bestD = Infinity;
    let near = 0;
    let nearD = Infinity;
    for (let i = 0; i < m.n; i += 1) {
        const d = Math.hypot(nearOn(m.qx[i] - rails_1.W / 2, rails_1.W), nearOn(m.qy[i] - rails_1.H / 2, rails_1.H));
        if (d < nearD) {
            near = i;
            nearD = d;
        }
        if (d < bestD && (0, galaxies_1.isHomePatch)(...(0, galaxies_1.patchOf)(m.qx[i], m.qy[i]))) {
            best = i;
            bestD = d;
        }
    }
    const home = best >= 0 ? best : near;
    HOME_DOTS.set(cycle, home);
    return home;
}
/** The knot a patch sits in, numbered as the hover label numbers one (its great hole's: the nearest seat's). */
function knotNumber(cycle, patch) {
    const places = (0, places_1.placesOf)(cycle);
    let best = -1;
    let bestD = Infinity;
    const c = patch % places.cols;
    const r = Math.floor(patch / places.cols);
    for (let h = 0; h < places.seatPatch.length; h += 1) {
        const sc = places.seatPatch[h] % places.cols;
        const sr = Math.floor(places.seatPatch[h] / places.cols);
        const d = Math.hypot(nearOn(sc - c, places.cols), nearOn(sr - r, places.rows));
        if (d < bestD) {
            best = h;
            bestD = d;
        }
    }
    return best + 1;
}
/**
 * The readings quiet readout reads from the cosmos (OMEGA-STRUCTURE part 5's `whereLine`; not meters of the window's): `view-ly`
 * the width of the view in light-years; `place` what the view's middle is in (0 VOID, 1 THREAD, 2 KNOT), `knot` its number
 * (knots only); and with HOME switched on `home-ly` how far home is, `home-in-view` above 0 while home is on the screen. Only for the one universe on the
 * screen at its full size, as the camera is.
 */
function whereReadings(state) {
    if (panesShown(state) !== 1 || (0, darkmatter_1.shownScale)(state.rails.f) < 1)
        return [];
    // (Aimed at another galaxy the picture is the same, so what it reads glides there: `Root.lag`.)
    const cam = { ...state.root.cam, z: (0, exports.seenZoom)(state) };
    const rails = state.rails;
    const places = (0, places_1.placesOf)(state.cycle);
    const patch = (0, places_1.patchIndexOf)(cam.x, cam.y);
    // The screen's shape is the last one counted for (2 to 1 until a picture has been made).
    const aspect = state.countW > 0 && state.countH > 0 ? state.countW / state.countH : rails_1.W / rails_1.H;
    const out = [
        // (The web fills the screen, so on one narrower than it its sides are cut off: they are not in view.)
        { id: 'view-ly', label: 'VIEW', value: (exports.UNIVERSE_LY * Math.min(1, aspect / (rails_1.W / rails_1.H))) / cam.z, most: exports.UNIVERSE_LY, quiet: true },
        { id: 'place', label: 'PLACE', value: places.place[patch], most: 2, quiet: true },
    ];
    if (places.place[patch] === 2)
        out.push({ id: 'knot', label: 'KNOT', value: knotNumber(state.cycle, patch), most: Math.max(1, state.cycle.holes.length), quiet: true });
    if (!home_switch_1.HOME.on)
        return out;
    const home = homeDotOf(state.cycle);
    const dx = nearOn(rails.matterX[home] - cam.x, rails_1.W);
    const dy = nearOn(rails.matterY[home] - cam.y, rails_1.H);
    const base = Math.max(aspect / rails_1.W, 1 / rails_1.H);
    const k = (0, exports.spreadOf)(state);
    const halfW = aspect / (2 * base * cam.z * k);
    const halfH = 1 / (2 * base * cam.z * k);
    out.push({ id: 'home-ly', label: 'HOME', value: Math.hypot(dx, dy) * exports.UNIVERSE_LY * k, most: exports.UNIVERSE_LY * k, quiet: true });
    out.push({ id: 'home-in-view', label: 'HOME IN VIEW', value: Math.abs(dx) <= halfW && Math.abs(dy) <= halfH ? 1 : 0, most: 1, quiet: true });
    return out;
}
function cyclicalMeters(state) {
    const rails = state.rails;
    return [
        { id: 'entropy', label: 'ENTROPY', value: Math.round(rails.entropy * 100), most: 100 },
        { id: 'potential', label: 'POTENTIAL', value: Math.round(rails.potentialLeft * 100), most: 100 },
        { id: 'friction', label: 'FRICTION', value: Math.round(rails.frictionNow * 100), most: 100 },
        { id: 'cycle', label: 'CYCLE', value: state.n, most: Math.max(1, state.n) },
        // What AUTO (or the reader) drew it at: HIGH 3, MEDIUM 2, LOW 1.
        { id: 'detail', label: 'DETAIL', value: LADDER.length - LADDER.indexOf(state.detail), most: LADDER.length },
        ...whereReadings(state),
    ];
}
/** POINTER's choice on the calm background. */
function pointerOf(values) {
    return values.pointer === 'hole' ? 'hole' : values.pointer === 'ignore' ? 'ignore' : 'friction';
}
/** A cell of the screen as a place in the universe, through a view. */
function cellToUniverse(view, x, y) {
    return { x: fold((x + view.ox) / view.s, rails_1.W), y: fold((y + view.oy) / view.s, rails_1.H) };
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
    while (root.pokes.length > exports.POKE.most) {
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
    if (!force && last !== null && real - last.at < 250 && Math.hypot(nearOn(at.x - last.x, rails_1.W), nearOn(at.y - last.y, rails_1.H)) < exports.POKE.gap / view.z)
        return;
    addPoke(root, { kind: 'friction', x: at.x, y: at.y, at: real });
}
/** The stirring's heat laid on its grid again (it fades as the pokes do), and the pokes that have faded let go. */
function heatUp(root, real) {
    root.pokes = root.pokes.filter((p) => real - p.at < exports.POKE.fade);
    const heat = root.heat;
    heat.fill(0);
    let any = false;
    const reach = exports.POKE.reach;
    for (const poke of root.pokes) {
        if (poke.kind !== 'friction')
            continue;
        const fade = pokeFade(real - poke.at);
        if (!(fade > 0))
            continue;
        any = true;
        const hx = (poke.x / rails_1.W) * exports.HEAT_W;
        const hy = (poke.y / rails_1.H) * exports.HEAT_H;
        const bx = Math.floor(hx);
        const by = Math.floor(hy);
        for (let dy = -reach; dy <= reach; dy += 1) {
            for (let dx = -reach; dx <= reach; dx += 1) {
                const ex = bx + dx + 0.5 - hx;
                const ey = by + dy + 0.5 - hy;
                const d2 = (ex * ex + ey * ey) / (reach * reach);
                if (d2 >= 1)
                    continue;
                const cell = fold(by + dy, exports.HEAT_H) * exports.HEAT_W + fold(bx + dx, exports.HEAT_W);
                heat[cell] += fade * (1 - d2);
            }
        }
    }
    root.heated = any;
}
/** The camera eased toward where it was sent (`camTo`): a share of the way each step, the zoom on its logarithm. */
function easeCam(root) {
    const ease = root.ease ?? exports.ZOOM.ease;
    root.lag = Math.abs(root.lag) < 1e-3 ? 0 : root.lag * (1 - ease);
    const c = root.cam;
    // (Where it is sent is read from the same galaxy it is, whoever sent it: `focusOn` changes the two together.)
    const t = (root.camTo.lift ?? 0) === (c.lift ?? 0) ? root.camTo : (root.camTo = { ...root.camTo, lift: c.lift });
    if (c.x === t.x && c.y === t.y && c.z === t.z)
        return;
    const lz = Math.log(c.z);
    const lt = Math.log(t.z);
    const dx = nearOn(t.x - c.x, rails_1.W);
    const dy = nearOn(t.y - c.y, rails_1.H);
    if (Math.abs(lt - lz) < 1e-3 && Math.abs(dx) < 1e-5 && Math.abs(dy) < 1e-5) {
        root.cam = { ...t };
        return;
    }
    // (In OMEGA, `ease` set, no faster than a galaxy at its far end: the hand-over keeps its pace.)
    const most = root.ease === undefined ? Infinity : zoomfx_1.ROLL_PACE;
    const z = Math.exp(lz + Math.max(-most, Math.min(most, (lt - lz) * ease)));
    // Zoomed about a place, that place stays on its cell all the way there, not only at the end.
    const k = Math.abs(lt - lz) < 1e-3 ? ease : (t.z * (z - c.z)) / (z * (t.z - c.z));
    root.cam = { x: fold(c.x + dx * k, rails_1.W), y: fold(c.y + dy * k, rails_1.H), z, lift: c.lift };
}
/** The zoom read from a galaxy of this lift from here on: not a cell of the picture changes (`lift.ts`). False: the view has gone by it. */
function focusOn(root, lift) {
    const now = (0, lift_1.refocus)(root.cam.z, root.cam.lift ?? 0, lift);
    const to = (0, lift_1.refocus)(root.camTo.z, root.camTo.lift ?? root.cam.lift ?? 0, lift);
    if (now === null || to === null)
        return false;
    root.lag += Math.log(now / root.cam.z);
    root.cam = { ...root.cam, z: now, lift };
    root.camTo = { ...root.camTo, z: to, lift };
    return true;
}
/** The zoom the web's picture reads at now. */
const seenZoom = (state) => state.root.cam.z * Math.exp(-state.root.lag);
exports.seenZoom = seenZoom;
/** The zoom read from dot `i`, the picture as it is. False: the view has gone by it. */
const focusDot = (state, i) => focusOn(state.root, (0, pair_map_1.pairLift)(state, i));
exports.focusDot = focusDot;
/**
 * THE DRAG (Luke, 2026-12-11: "in the most zoomed out version of the universe U need to be able to click and drag around"): how
 * much of the hand's newest move its speed takes a step, how much of that speed the web keeps each step once let go (gone in
 * about 0.6 of a second), the least it glides at, and how far (cells) a press may
 * stray and still be a plain click.
 */
exports.GRIP = { mix: 0.35, keep: 0.875, least: 0.05, click: 2 };
/**
 * THE FOLLOW BETWEEN ROLLS: the galaxy rolled on, where it is before the web steps, while the pointer stays on it; null: none.
 * Each galaxy moves along its thread, and the spread (GL6b) draws that move up to 3 times longer, so one rolled on slid out from
 * under a still pointer. It is followed only while the camera is being sent to keep it there: a drag, a glide, a click's glide, an
 * arrow, a flight or home sends it elsewhere, and any of them lets go. Followed, the aim does not run out (`AIM.hold`), so rolling
 * back out keeps it too.
 */
function followed(state, env) {
    const { root, rails } = state;
    const aim = root.aim;
    if (aim === null || aim.dot < 0)
        return null;
    aim.dot = (0, pair_map_1.oneWith)(state, aim.dot);
    const p = env.pointer;
    const now = exports.CYCLICAL_CLOCK.now();
    const still = p !== null && !p.down && Math.hypot(p.x - aim.px, p.y - aim.py) <= exports.AIM.moved && rails.matterIn[aim.dot] !== 1;
    // (Let go of, it runs out as before. Followed the step before, a tab left for a minute does not let go of it.)
    if (!still || root.glide !== null || (aim.follow !== true && now - aim.at > exports.AIM.hold)) {
        aim.follow = false;
        return null;
    }
    const sent = dotAt(state, aim.dot, env, root.camTo);
    aim.follow = Math.hypot(sent.x - aim.px - aim.dx, sent.y - aim.py - aim.dy) <= exports.AIM.moved;
    if (!aim.follow)
        return null;
    aim.at = now;
    const seen = pair_map_1.MEET.on && (0, pair_map_1.inMeeting)(state, aim.dot) ? { env, at: dotAt(state, aim.dot, env), to: sent } : undefined;
    return { dot: aim.dot, n: state.n, x: rails.matterX[aim.dot], y: rails.matterY[aim.dot], k: (0, exports.spreadOf)(state), seen };
}
/** The camera, and where it eases to, moved with the galaxy followed (its own move and the spread's): it keeps its cell. */
function follow(state, was) {
    const { root, rails } = state;
    // (A new universe: none of its galaxies is the one followed.)
    if (state.n !== was.n || rails.matterIn[was.dot] === 1)
        return;
    if (was.seen !== undefined) {
        const { env, at, to } = was.seen;
        root.cam = camForDot(state, was.dot, (0, exports.dotZoom)(state, was.dot, root.cam), at.x, at.y, env);
        root.camTo = camForDot(state, was.dot, (0, exports.dotZoom)(state, was.dot, root.camTo), to.x, to.y, env);
        return;
    }
    const by = was.k / (0, exports.spreadOf)(state);
    const moved = (cam) => ({ ...cam, x: fold(rails.matterX[was.dot] - nearOn(was.x - cam.x, rails_1.W) * by, rails_1.W), y: fold(rails.matterY[was.dot] - nearOn(was.y - cam.y, rails_1.H) * by, rails_1.H) });
    root.cam = moved(root.cam);
    root.camTo = moved(root.camTo);
}
/**
 * SAME FOR ALL: the map at rest is the whole web as it is NOW, for whoever has not moved it, however long ago they came. (Until then it kept the zoom of the
 * moment it was opened at, or 1 once a cycle had turned: two people saw one web at two sizes.) A view moved by hand keeps its place; rolled out all the way it is as wide as
 * everybody's again, wherever it was dragged to. `on` false: as it was.
 */
exports.RESTS = { on: true };
function restCam(root, k) {
    if (root.apart === -1)
        return;
    const was = root.apart ?? k;
    root.apart = k;
    const to = root.camTo;
    if (!exports.RESTS.on || home_switch_1.HOME.on || was === k || to.z !== 1 / was)
        return;
    root.camTo = { ...to, z: 1 / k };
    root.cam = root.cam.z === to.z ? { ...root.cam, z: 1 / k } : { ...root.cam, z: (root.cam.z * was) / k };
}
/** GL6b: never nearer out than the whole universe (1/k), as BACK draws it in. */
function floorCam(root, k) {
    const least = 1 / k;
    if (root.camTo.z < least)
        root.camTo = { ...root.camTo, z: least };
    if (root.cam.z < least)
        root.cam = { ...root.cam, z: least };
}
/** The web moved by this many cells under the hand, the camera and where it is easing to alike. */
function panBy(state, env, dx, dy) {
    const root = state.root;
    const per = Math.max(env.w / rails_1.W, env.h / rails_1.H) * root.cam.z * (0, darkmatter_1.shownScale)(state.rails.f) * (0, exports.spreadOf)(state);
    const ux = dx / per;
    const uy = dy / per;
    root.cam = { ...root.cam, x: fold(root.cam.x - ux, rails_1.W), y: fold(root.cam.y - uy, rails_1.H) };
    root.camTo = { ...root.camTo, x: fold(root.camTo.x - ux, rails_1.W), y: fold(root.camTo.y - uy, rails_1.H) };
    root.roamed = true;
}
/**
 * A press and drag on the bare web moves the whole cosmos under the hand, every way, with no edge (it is periodic: the far side
 * comes in), and glides on a little when let go (not with motion off). Once a step of the page (OMEGA's cosmos steps every
 * other one). In SANDBOX only LOOK drags: its other tools have the press. A poke the press made goes once it turns out a drag.
 */
function dragCyclical(state, env) {
    const root = state.root;
    const p = env.pointer;
    const was = root.drag;
    if (p !== null && p.down && panesShown(state) === 1 && (!root.sandbox.on || root.sandbox.tool === 'look')) {
        root.glide = null;
        if (was === null) {
            root.drag = { x: p.x, y: p.y, vx: 0, vy: 0, far: 0, poke: null };
            return;
        }
        const dx = p.x - was.x;
        const dy = p.y - was.y;
        was.vx += (dx - was.vx) * exports.GRIP.mix;
        was.vy += (dy - was.vy) * exports.GRIP.mix;
        if (dx === 0 && dy === 0)
            return;
        was.x = p.x;
        was.y = p.y;
        was.far += Math.hypot(dx, dy);
        // MAP INTUITIVE N2: the map moved by hand: no galaxy clicked to any more.
        if (was.far > exports.GRIP.click) {
            (0, click_go_1.forgetGo)(root);
            (0, pair_map_1.rideEnd)(root);
        }
        if (was.poke !== null && was.far > exports.GRIP.click) {
            const made = was.poke;
            root.pokes = root.pokes.filter((poke) => poke !== made);
            was.poke = null;
        }
        panBy(state, env, dx, dy);
        return;
    }
    if (was !== null) {
        root.drag = null;
        if (env.still !== true && was.far > exports.GRIP.click)
            root.glide = { vx: was.vx, vy: was.vy };
        // MAP INTUITIVE N2: a quick click on a galaxy glides to it (or, again, goes in): `click-go.ts`, `goStep`.
        // (On a meeting's mark: the view goes there and stays with the two, `pair-map.ts`.)
        if ((0, pair_map_1.rideTake)(state, (0, click_go_1.goRelease)(root, exports.CYCLICAL_CLOCK.now(), was.far) !== null, env))
            (0, click_go_1.forgetGo)(root);
    }
    const on = root.glide;
    if (on === null)
        return;
    if (Math.hypot(on.vx, on.vy) < exports.GRIP.least) {
        root.glide = null;
        return;
    }
    panBy(state, env, on.vx, on.vy);
    on.vx *= exports.GRIP.keep;
    on.vy *= exports.GRIP.keep;
}
/** The web let go of where it is (a dive, a key, a saved scene): nothing held, nothing gliding. */
function letWebGo(state) {
    state.root.drag = null;
    state.root.glide = null;
    (0, click_go_1.forgetGo)(state.root);
    (0, pair_map_1.rideEnd)(state.root);
}
/**
 * MAP INTUITIVE N2: the galaxy a click at a cell means (`click-go.ts`): the one the hover names (its drawn oval, from the smudge
 * rung), or, further out where each is a dot, one within `GO.still` cells; -1: none.
 */
function goDotAt(state, x, y, env) {
    if (panesShown(state) !== 1 || state.root.sandbox.on)
        return -1;
    const named = hoverDot(state, x, y, env);
    if (named >= 0)
        return named;
    return viewAt(env.w, env.h, state.root.cam, (0, exports.spreadOf)(state)).z < exports.ZOOM.smudgeFrom ? dotUnder(state, x, y, env, click_go_1.GO.still) : -1;
}
/**
 * MAP INTUITIVE N2, each step: the map sent after the galaxy a click chose (it moves on its thread), to the middle, at least
 * `GO.zoom` close; going in, to the deepest zoom (`dive.ts` dives once it is there). The camera's own ease is the glide.
 */
function goStep(state, env) {
    const root = state.root;
    const go = (0, click_go_1.goOf)(root);
    if (!go.gliding && !go.inward)
        return;
    if (go.to < 0 || go.to >= state.cycle.matter.n || state.rails.matterIn[go.to] === 1 || panesShown(state) !== 1) {
        (0, click_go_1.forgetGo)(root);
        return;
    }
    // (The zoom read from that galaxy's own height all the way: read from another's, the map could go by a near one on its way to it.)
    (0, exports.focusDot)(state, go.to);
    const z = go.inward ? exports.ZOOM.most : Math.min(exports.ZOOM.most, Math.max(root.camTo.z, click_go_1.GO.zoom));
    root.camTo = camForDot(state, go.to, z, env.w / 2, env.h / 2, env);
    root.roamed = true;
    if (env.still === true)
        root.cam = { ...root.camTo };
    const c = root.cam;
    const t = root.camTo;
    const per = Math.max(env.w / rails_1.W, env.h / rails_1.H) * t.z * (0, exports.spreadOf)(state);
    if (go.gliding && Math.abs(Math.log(c.z / t.z)) < 0.01 && Math.hypot(nearOn(t.x - c.x, rails_1.W), nearOn(t.y - c.y, rails_1.H)) * per < 0.5)
        go.gliding = false;
}
/**
 * Each step, before the panes move: the drag (above), FRICTION's stirring lays heat where the pointer goes (SANDBOX's tool) or
 * where it holds the web (the calm background's POINTER), the camera eases, the pokes fade.
 */
function steer(state, values, env, k) {
    const root = state.root;
    const real = exports.CYCLICAL_CLOCK.now();
    const p = env.pointer;
    const mode = root.sandbox.on ? root.sandbox.tool : pointerOf(values);
    dragCyclical(state, env);
    // MAP INTUITIVE N2: a press on a galaxy burns (or drops its hole) only once it is held past a click.
    const held = p !== null && p.down ? (0, click_go_1.goHeld)(root, real, root.drag?.far ?? 0) : null;
    if (held === 'due') {
        const pending = (0, click_go_1.goOf)(root).pending;
        if (pending !== null)
            pressNow(state, pending.x, pending.y, values, env);
    }
    goStep(state, env);
    if (pair_map_1.MEET.on)
        (0, pair_map_1.rideStep)(state, env);
    if (k === 1 && p !== null && p.down && mode === 'friction' && held !== 'wait') {
        const v = viewAt(env.w, env.h, root.cam, (0, exports.spreadOf)(state));
        // (Dragging the calm web, the way the hand came lies under it no more: only what it holds burns.)
        if (root.sandbox.on)
            for (const point of env.trail ?? [])
                stir(root, v, point.x, point.y, real);
        stir(root, v, p.x, p.y, real);
    }
    if (env.still === true)
        [root.cam, root.lag] = [{ ...root.camTo }, 0]; // (Motion off: no gliding there.)
    else
        easeCam(root);
    if (root.pokes.length > 0 || root.heated)
        heatUp(root, real);
}
/** The camera sent `by` times closer (or further) about a cell, keeping the place under it where it is. */
function zoomAbout(root, env, by, px, py, anchor = null, most = exports.ZOOM.most, k = 1) {
    // MAP INTUITIVE N2: a roll or a key takes over from a click's glide.
    (0, click_go_1.stopGo)(root);
    const base = Math.max(env.w / rails_1.W, env.h / rails_1.H);
    const t = root.camTo;
    // (Nearer already than the wheel goes, a galaxy going by, it is not sent back out by a roll in.)
    // (GL6b: the floor is 1/k, the whole universe however far it has spread.)
    const z = by > 1 ? Math.max(t.z, Math.min(most, t.z * by)) : Math.max(1 / k, t.z * by);
    // (All the way out the galaxy rolled on is let go of: where home draws it under the pointer still, the follow would take the view off home.)
    if (z * k <= 1 + 1e-9)
        root.aim = null;
    // Zoomed all the way out on the calm background, the view goes home, unless you have dragged it elsewhere.
    if (z * k <= 1 + 1e-9 && !root.sandbox.on && !root.roamed) {
        root.camTo = { ...exports.HOME_CAM, z: 1 / k, lift: t.lift };
        return;
    }
    const { x: ux, y: uy } = anchor ?? cellToUniverse(viewAt(env.w, env.h, t, k), px, py);
    // (Whole again, it is drawn by whole cells (`viewAt`): it eases to one of those, four by four as its dither is, so it doesn't twitch as it settles.)
    const whole = (u, home) => (Math.abs(z * k - 1) < 1e-9 ? home + (Math.round(((u - home) * base) / 4) * 4) / base : u);
    root.camTo = { x: fold(whole(ux - (px - env.w / 2) / (base * z * k), exports.HOME_CAM.x), rails_1.W), y: fold(whole(uy - (py - env.h / 2) / (base * z * k), exports.HOME_CAM.y), rails_1.H), z, lift: t.lift };
}
/**
 * 7c, THE AIM. Zoomed about the pointer's cell the zoom ends where the pointer's own point of the cosmos goes, and at 48 a cell
 * of offset is 40 cells on the screen: pointing at a galaxy a cell or two off and rolling all the way in missed it. So a roll that
 * starts with a galaxy within `AIM.reach` cells of the pointer keeps that galaxy's TRUE place under the pointer, through the
 * whole roll, until the pointer moves more than `AIM.moved` cells or the roll stops for `AIM.hold` ms.
 */
exports.AIM = { reach: 2, moved: 2, hold: 1000 };
/**
 * How far from the middle the + key takes a galaxy (cells): any on the screen (to its corners), the nearest the middle. At half a screen, once the
 * view had come down past the galaxies over a deep one, the few left could all be farther: the key only pointed at one (Luke,
 * 2026-12-12: "points to another nearby galaxy"; coordinator-1211: the key "never dives").
 */
const keyReach = (env) => Math.hypot(env.w, env.h) / 2;
exports.keyReach = keyReach;
function aimOf(state, env, px, py, start) {
    const root = state.root;
    const rails = state.rails;
    const now = exports.CYCLICAL_CLOCK.now();
    const aim = root.aim;
    if (aim !== null) {
        if (Math.hypot(px - aim.px, py - aim.py) <= exports.AIM.moved && now - aim.at <= exports.AIM.hold && (aim.dot < 0 || rails.matterIn[aim.dot] !== 1)) {
            aim.at = now;
            return aimedAt(state, env);
        }
        root.aim = null;
    }
    if (!start || exports.AIM.reach <= 0 || (0, darkmatter_1.shownScale)(rails.f) < 1)
        return null;
    const base = Math.max(env.w / rails_1.W, env.h / rails_1.H);
    const t = root.camTo;
    const { x: ux, y: uy } = cellToUniverse(viewAt(env.w, env.h, t, (0, exports.spreadOf)(state)), px, py);
    let best = -1;
    const hole = holeAt(state, env, px, py);
    if (hole)
        focusOn(root, lift_1.LIFT.floor);
    else if (isDeep(t)) {
        (0, lift_1.placeDots)(placed, state.cycle, rails, liftView(env.w, env.h, t, t.z, (0, exports.spreadOf)(state)), 0);
        if (pair_map_1.MEET.on)
            (0, pair_map_1.pairsInto)(placed, state, liftView(env.w, env.h, t, t.z, (0, exports.spreadOf)(state)), 0);
        best = (0, lift_1.pickDot)(placed, px, py, exports.AIM.reach);
    }
    else {
        let bestD = exports.AIM.reach;
        for (let i = 0; i < state.cycle.matter.n; i += 1) {
            if (rails.matterIn[i] === 1 || (pair_map_1.MEET.on && (0, pair_map_1.oneWith)(state, i) !== i))
                continue;
            const met = pair_map_1.MEET.on && (0, pair_map_1.inMeeting)(state, i) ? dotAt(state, i, env, t) : null;
            const d = met !== null ? Math.hypot(met.x - px, met.y - py) : Math.hypot(nearOn(rails.matterX[i] - ux, rails_1.W), nearOn(rails.matterY[i] - uy, rails_1.H)) * base * t.z * (0, exports.spreadOf)(state);
            if (d < bestD) {
                best = i;
                bestD = d;
            }
        }
    }
    // None that near, but the pointer on a galaxy the hover names (inside its drawn oval: Luke, 2026-12-12, a giant he pointed at
    // "just goes black and points to another nearby galaxy"): that one, held where it is drawn, not slid to the pointer.
    const named = best < 0 && !hole ? hoverDot(state, px, py, env) : -1;
    if (named >= 0)
        best = named;
    // (Over the flat map a height changes nothing yet.)
    if (best >= 0)
        (0, exports.focusDot)(state, best);
    else if (!hole) {
        // None there: the zoom is read from the web's own height round that place (not when that is all but gone by).
        const lift = (0, lift_1.webLiftAt)(state.cycle, rails, ux, uy);
        if (((0, lift_1.refocus)(t.z, t.lift ?? 0, lift) ?? exports.ZOOM.most) < exports.ZOOM.most)
            focusOn(root, lift);
    }
    const off = named >= 0 ? dotAt(state, named, env, root.camTo) : null;
    root.aim = { dot: best, px, py, at: now, dx: off === null ? 0 : off.x - px, dy: off === null ? 0 : off.y - py };
    return aimedAt(state, env);
}
/**
 * The galaxy the hover names at a cell (`probeCyclical`), or -1: from the smudge rung, the one whose drawn oval the cell is in
 * (on the deep web) or within a smudge's reach of it. A roll that starts there goes to that same galaxy (`aimOf`).
 */
function hoverDot(state, x, y, env) {
    const view = viewAt(env.w, env.h, state.root.cam, (0, exports.spreadOf)(state));
    if (view.z < exports.ZOOM.smudgeFrom)
        return -1;
    const deep = isDeep(state.root.cam);
    return dotUnder(state, x, y, env, deep ? 2 : Math.max(2, smudgeRadius(view.z, 1)), deep);
}
/** Whether a cell is on one of the cosmos's black holes. */
function holeAt(state, env, px, py) {
    const { rails } = state;
    const low = lowView(env.w, env.h, viewAt(env.w, env.h, state.root.camTo, (0, exports.spreadOf)(state)));
    const at = cellToUniverse(low, px, py);
    for (let k = 0; k < state.cycle.holes.length; k += 1) {
        if (!stands(state.cycle, rails, k))
            continue;
        if (Math.hypot(nearOn(rails.holeX[k] - at.x, rails_1.W), nearOn(rails.holeY[k] - at.y, rails_1.H)) * low.s <= holeDisc(state.cycle, rails, k, low.s / (low.k / (0, pair_map_1.lensOf)(state)), env.h))
            return true;
    }
    return false;
}
/** The place that the pointer's cell stands for while the aim holds: what keeps the dot aimed at where it is wanted; null: none. */
function aimedAt(state, env) {
    const { aim, camTo } = state.root;
    if (aim === null || aim.dot < 0)
        return null;
    const s = Math.max(env.w / rails_1.W, env.h / rails_1.H) * camTo.z * (0, exports.spreadOf)(state);
    return { x: state.rails.matterX[aim.dot] - aim.dx / s, y: state.rails.matterY[aim.dot] - aim.dy / s };
}
/** GALAXIES MEET: aimed at a galaxy in a meeting, the view is sent to where the pass has it at the new zoom (its rail is not where it is drawn). */
function aimMet(state, env) {
    const { aim, camTo } = state.root;
    if (!pair_map_1.MEET.on || aim === null || (0, pair_map_1.riding)(state) !== null || !(0, pair_map_1.inMeeting)(state, aim.dot) || camTo.z * (0, exports.spreadOf)(state) <= 1 + 1e-9)
        return;
    state.root.camTo = camForDot(state, aim.dot, camTo.z, aim.px + aim.dx, aim.py + aim.dy, env);
}
/** The dot the aim holds for a pointer there, or -1. */
function aimHeld(state, x, y) {
    const aim = state.root.aim;
    if (aim === null || aim.dot < 0 || Math.hypot(x - aim.px, y - aim.py) > exports.AIM.moved || exports.CYCLICAL_CLOCK.now() - aim.at > exports.AIM.hold)
        return -1;
    return state.rails.matterIn[aim.dot] === 1 ? -1 : aim.dot;
}
/** Dot `i` aimed at from here on, at the cell it is drawn at. True: it is as near as the web's zoom goes (`ZOOM.most`). */
function aimDot(state, i, env, p) {
    if (!(0, exports.focusDot)(state, i))
        return false;
    const root = state.root;
    if (aimHeld(state, p.x, p.y) !== i) {
        const at = dotAt(state, i, env, root.camTo);
        root.aim = { dot: i, px: p.x, py: p.y, at: exports.CYCLICAL_CLOCK.now(), dx: at.x - p.x, dy: at.y - p.y };
    }
    return root.camTo.z >= exports.ZOOM.most * 0.999;
}
/**
 * The window's keys and the page's: SANDBOX's state (`sandbox {...}`, from `./sandbox.ts`); the wheel over the bare desk zooms
 * where the pointer is, + and - zoom at the middle, the arrows pan a tenth of the screen, ESC (`wide`) goes home. The camera is
 * for the one universe on the screen only.
 */
function actCyclical(state, action, env) {
    const root = state.root;
    const sandbox = (0, sandbox_1.readSandboxAction)(action);
    if (sandbox !== null) {
        const was = root.sandbox;
        root.sandbox = sandbox;
        // WATCH THE CYCLE starting: the camera pulls back to see the web form. Leaving SANDBOX: back home with the moment.
        const watch = sandbox.clock.watch;
        if (watch !== null && (was.clock.watch === null || was.clock.watch.to !== watch.to))
            goHome(state);
        if (was.on && !sandbox.on)
            goHome(state);
        if (!sandbox.on || sandbox.tool !== 'look')
            letWebGo(state);
        return;
    }
    if (panesShown(state) !== 1)
        return;
    root.glide = null;
    const p = env.pointer;
    const mid = { x: env.w / 2, y: env.h / 2 };
    const base = Math.max(env.w / rails_1.W, env.h / rails_1.H);
    const step = (dx, dy) => {
        const t = root.camTo;
        const k = (0, exports.spreadOf)(state);
        root.camTo = { x: fold(t.x + (dx * env.w) / (base * t.z * k), rails_1.W), y: fold(t.y + (dy * env.h) / (base * t.z * k), rails_1.H), z: t.z, lift: t.lift };
    };
    // (Riding a meeting, the wheel goes nearer or farther about the two.)
    const roll = action === 'wheel-in' || action === 'zoom-in' ? 1 : action === 'wheel-out' || action === 'zoom-out' ? -1 : 0;
    if (pair_map_1.MEET.on && roll !== 0 && (0, pair_map_1.rideRoll)(state, roll > 0))
        return;
    if (action === 'wheel-in' || action === 'wheel-out') {
        const at = { x: p?.x ?? mid.x, y: p?.y ?? mid.y };
        zoomAbout(root, env, action === 'wheel-in' ? exports.ZOOM.step : 1 / exports.ZOOM.step, at.x, at.y, aimOf(state, env, at.x, at.y, action === 'wheel-in'), exports.ZOOM.most, (0, exports.spreadOf)(state));
        aimMet(state, env);
    }
    else if (action === 'zoom-in') {
        // The + key has nothing to aim with: from the smudge rung it goes to the galaxy its dive takes (the nearest the middle,
        // `dotFor`), its zoom read from that galaxy and the galaxy held where it is drawn (as the wheel's aim holds one), so the
        // deepest zoom it reaches is that galaxy's own and the next press dives. Zoomed about the middle from the web's height, it
        // reached 48 over a deep galaxy still at 9 of its own, the one first nearest having slid away, and that press fell back
        // there (coordinator-1211, 2026-12-12: the key "never dives").
        const middle = viewAt(env.w, env.h, root.cam, (0, exports.spreadOf)(state)).z >= exports.ZOOM.smudgeFrom ? dotUnder(state, mid.x, mid.y, env, (0, exports.keyReach)(env), true) : -1;
        if (middle >= 0 && (0, exports.focusDot)(state, middle)) {
            const at = dotAt(state, middle, env, root.camTo);
            zoomAbout(root, env, exports.ZOOM.step, at.x, at.y, { x: state.rails.matterX[middle], y: state.rails.matterY[middle] }, exports.ZOOM.most, (0, exports.spreadOf)(state));
            if ((0, pair_map_1.inMeeting)(state, middle))
                root.camTo = camForDot(state, middle, root.camTo.z, at.x, at.y, env);
        }
        else
            zoomAbout(root, env, exports.ZOOM.step, mid.x, mid.y, null, exports.ZOOM.most, (0, exports.spreadOf)(state));
    }
    else if (action === 'zoom-out')
        zoomAbout(root, env, 1 / exports.ZOOM.step, mid.x, mid.y, null, exports.ZOOM.most, (0, exports.spreadOf)(state));
    // (Riding a meeting, ESC lets go of it and the view stays; an arrow lets go too.)
    else if ((0, pair_map_1.rideEnd)(root) && action === 'wide')
        return;
    else if (action === 'left')
        step(-0.1, 0);
    else if (action === 'right')
        step(0.1, 0);
    else if (action === 'up')
        step(0, -0.1);
    else if (action === 'down')
        step(0, 0.1);
    else if (action === 'wide')
        goHome(state);
}
/** The camera sent home, wherever the web was dragged to. */
function goHome(state) {
    state.root.camTo = { ...(0, exports.openCam)((0, cosmology_1.spreadAt)(state.rails.f)), lift: state.root.cam.lift };
    state.root.aim = null;
    state.root.roamed = false;
    letWebGo(state);
}
/** A press on the bare background: POINTER's poke (calm), or SANDBOX's tool. With PARALLEL's panes it leaves them alone. */
function pressCyclical(state, x, y, values, env) {
    const root = state.root;
    if (panesShown(state) !== 1)
        return;
    // (CLICK IT AGAIN TO GO IN: on the pair your last click went to, a meeting's mark leaves the click to the galaxy. Else one went round: ride, galaxy, ride, never inside.)
    const under = pair_map_1.MEET.on ? (0, pair_map_1.markUnder)(state, x, y, env) : null;
    const to = (0, click_go_1.clickedTo)(root);
    const again = under !== null && (to === under.host || to === under.visitor);
    const mark = again ? null : under;
    const mode = root.sandbox.on ? root.sandbox.tool : pointerOf(values);
    const real = exports.CYCLICAL_CLOCK.now();
    // The hand takes hold of the web (and a gliding one stops under it).
    root.glide = null;
    root.drag = !root.sandbox.on || mode === 'look' ? { x, y, vx: 0, vy: 0, far: 0, poke: null } : null;
    // MAP INTUITIVE N2: on a galaxy, nothing yet: a quick click glides to it, a hold presses (`steer`).
    if (root.drag !== null)
        (0, pair_map_1.rideArm)(state, mark);
    if (root.drag !== null && mark !== null) {
        (0, click_go_1.goPress)(root, real, x, y, mark.host);
        return;
    }
    const on = root.drag === null ? -1 : goDotAt(state, x, y, env);
    const dot = root.drag === null ? -1 : again && on !== under.host && on !== under.visitor ? to : (0, click_go_1.pressedDot)(root, x, y, on);
    if (dot >= 0) {
        (0, click_go_1.goPress)(root, real, x, y, dot);
        return;
    }
    pressNow(state, x, y, values, env);
}
/** POINTER's press itself (or SANDBOX's tool) at a cell: BLACK HOLE drops one, FRICTION burns. */
function pressNow(state, x, y, values, env) {
    const root = state.root;
    const mode = root.sandbox.on ? root.sandbox.tool : pointerOf(values);
    const view = viewAt(env.w, env.h, root.cam, (0, exports.spreadOf)(state));
    const real = exports.CYCLICAL_CLOCK.now();
    if (mode === 'hole') {
        if (values.showing === true)
            return; // (SHOW VIEW: a press drops no hole.)
        const at = cellToUniverse(lowView(env.w, env.h, view), x, y);
        const poke = { kind: 'hole', x: at.x, y: at.y, at: real };
        addPoke(root, poke);
        if (root.drag !== null)
            root.drag.poke = poke;
    }
    else if (mode === 'friction')
        stir(root, view, x, y, real, true);
}
/** A black hole's mass in suns, in words: `3.1 MILLION SUNS`, `300,000 SUNS`. */
function sunsOf(mass) {
    const n = mass * exports.SUNS_PER_MASS;
    if (n >= 1e9)
        return `${(n / 1e9).toFixed(1)} BILLION SUNS`;
    if (n >= 1e6)
        return `${(n / 1e6).toFixed(1)} MILLION SUNS`;
    return `${(Math.round(n / 1000) * 1000).toLocaleString('en-US')} SUNS`;
}
/**
 * The hover label's words for what is under a cell (SPEC-starfield-3, "the hover label"), or null where there is nothing to
 * name: a black hole (`BLACK HOLE · 3.1 MILLION SUNS · SWALLOWING`; yours: `BLACK HOLE · YOURS · ...`), else a knot of the web
 * (`KNOT 41 · FRICTION · 12 GALAXIES ALIGHT`). A knot is the matter one primordial hole will swallow, gathered round it (B5), so it
 * is numbered by that hole. While the universe is drawn small (the zoom at the turn, the spreading after it), the act alone.
 */
exports.KNOT = { reach: 5, dense: 2, least: 3, near: 0.01 };
const PLACE_WORDS = { void: 'IN A VOID', thread: 'ON A THREAD', knot: 'IN A KNOT' };
/**
 * The dot whose life dot `dot`'s galaxy lives: its own, but HOME's. Several dots of the web lead into HOME, each with rails of its own; there is
 * one HOME, so its age, its end and its heart are its own dot's (`homeDotOf`), whichever you came in by.
 */
function lifeDotOf(state, dot) {
    return (0, galaxies_1.galaxySeed)(state.u, state.n, state.cycle.matter, dot) === galaxies_1.HOME_SEED ? homeDotOf(state.cycle) : dot;
}
/** Every black hole of the web as drawn now: its middle and its disc's radius, in cells (`light-way.ts` keeps its words off them). */
function holesShown(state, env) {
    const { rails, cycle } = state;
    const low = lowView(env.w, env.h, viewAt(env.w, env.h, state.root.cam, (0, exports.spreadOf)(state)));
    const at = cellToUniverse(low, env.w / 2, env.h / 2);
    const out = [];
    for (let k = 0; k < cycle.holes.length; k += 1) {
        if (!stands(cycle, rails, k))
            continue;
        const r = Math.max(holeDisc(cycle, rails, k, low.s / (low.k / (0, pair_map_1.lensOf)(state)), env.h), 1);
        const x = env.w / 2 + nearOn(rails.holeX[k] - at.x, rails_1.W) * low.s;
        const y = env.h / 2 + nearOn(rails.holeY[k] - at.y, rails_1.H) * low.s;
        if (x > -3 * r && x < env.w + 3 * r && y > -3 * r && y < env.h + 3 * r)
            out.push({ x, y, r });
    }
    return out;
}
/** What a galaxy's heart is, in suns, or 0 for none: home's, a seat's (its cosmos hole's own figure), a spiral's or giant's by its seed. */
function heartSunsOf(state, dot) {
    const cycle = state.cycle;
    const places = (0, places_1.placesOf)(cycle);
    const q = cycle.matter;
    const patch = (0, places_1.patchIndexOf)(q.qx[dot], q.qy[dot]);
    const kind = places_1.KIND_IDS[places.kind[patch]];
    if (kind === 'dwarf')
        return 0;
    if (places.home[patch] === 1)
        return places_1.HOME_HEART.suns;
    if (places.seat[patch] >= 0)
        return (0, places_1.seatHeart)(state.rails.holeMass[places.seat[patch]]).suns;
    return (0, places_1.heartOf)(kind, (0, galaxies_1.galaxySeed)(cycle.u, cycle.n, q, dot))?.suns ?? 0;
}
/**
 * The hover label of a galaxy: \`GALAXY · SPIRAL · ON A THREAD · BURNING · HEART 4.0 MILLION SUNS\` (a dwarf: \`NO HEART\`). Its
 * stage is the one the corner's label says inside it (`fate.ts`), HOME's too (Luke, 2026-12-22: "It goes like any other").
 */
function galaxyLine(state, dot) {
    const cycle = state.cycle;
    const places = (0, places_1.placesOf)(cycle);
    const q = cycle.matter;
    const patch = (0, places_1.patchIndexOf)(q.qx[dot], q.qy[dot]);
    const kind = places_1.KIND_IDS[places.kind[patch]].toUpperCase();
    // GALAXY-LIFE GL1: the place with its crowd now (`IN A KNOT OF 31`), and a third line for the nearest galaxy and the pull.
    const here = (0, surroundings_1.surroundingsOf)(cycle, state.rails.f, patch);
    const place = (0, readout_1.placeWords)((0, surroundings_1.placeCode)(here), here.count) ?? PLACE_WORDS[places_1.PLACE_IDS[places.place[patch]]];
    const near = (0, readout_1.nearWords)(here.nearest.length > 0 ? here.nearest[0].distance * exports.UNIVERSE_LY * (0, width_words_1.distanceShare)(state.rails.f) : null, here.pull?.strength ?? null, here.pull === null ? null : surroundings_1.PULL_FROM.indexOf(here.pull.from));
    const home = (0, galaxies_1.galaxySeed)(state.u, state.n, q, dot) === galaxies_1.HOME_SEED;
    const stage = ` · ${(0, fate_1.stageWord)((0, fate_1.stageIntoBuf)((0, fate_1.newPlace)(), (0, fate_1.fateAt)(cycle, lifeDotOf(state, dot), (0, fate_1.newFate)()), state.rails.f).stage)}`;
    // MAP INTUITIVE N1: HOME's hover says so first.
    // The second line (GALAXY MEANING M8, `words.ts`): what it has left, its anchors, how much is uncharted, whether you went there.
    const seed = (0, galaxies_1.galaxySeed)(state.u, state.n, q, dot);
    const second = (0, words_1.secondLine)((0, words_1.skeletonFor)(places_1.KIND_IDS[places.kind[patch]], seed, home), state.rails.potential[dot], (0, map_marks_1.visitedSeeds)().has(seed));
    // GL2b: its meeting and its taking (HOME's taking alone: its meeting is by decree, GALAXY-LIFE 13.1).
    const own = lifeDotOf(state, dot);
    const great = greatLine(state, (0, rails_1.lifePatchOf)((0, places_1.patchIndexOf)(q.qx[own], q.qy[own])), home);
    return `${home ? 'HOME · ' : ''}GALAXY · ${kind} · ${place}${stage} · ${heartLine(state, dot)}\n${second}${near === null ? '' : `\n${near}`}${great === null ? '' : `\n${great}`}`;
}
/**
 * GL2b: the great list of a cycle (every true meeting, and the ones the hour shows: `great.ts`), or null while it is being made.
 * In a page or the backdrop's worker (`backdrop.worker.ts` answers the hover there) it is made a slice at a time, in idle time where
 * the browser offers it and on a timer where it does not (a worker), never inside a frame (one cycle is about a second of work); in
 * node (a check), with neither, it is made at once. The hover asks again until it is there.
 * THE LAST BLUE ONES need it too, hover or no hover: `greatAhead` makes it from the first picture of the web on, in smaller bites.
 */
const GREAT_LISTS = new WeakMap();
/** THE BLOCK (`block-cut.ts`): a cycle that is one cut of it: its galaxies' looks, and no meetings (they are the map's). */
function keepCut(cycle, traits) {
    TRAITS.set(cycle, traits);
    GREAT_LISTS.set(cycle.ripples, { all: [], kept: new Set() });
}
let greatBuilding = null;
/** How long a bite of it takes in a worker (ms), 50 ms apart: made ahead of any question, and once the hover waits for it. */
const GREAT_BITE = { ahead: 3, asked: 8 };
let greatBite = GREAT_BITE.asked;
/** No page and no worker: a check, in node. */
const inNode = () => {
    const scope = globalThis;
    return scope.window === undefined && scope.WorkerGlobalScope === undefined && typeof scope.importScripts !== 'function';
};
/** The list begun before anybody asks (never in node, where it would be made at once; never while another cycle's is being made). */
function greatAhead(cycle) {
    if (greatBuilding !== null || GREAT_LISTS.has(cycle.ripples) || inNode())
        return;
    greatListOf(cycle);
    greatBite = GREAT_BITE.ahead;
}
function greatListOf(cycle) {
    const have = GREAT_LISTS.get(cycle.ripples);
    if (have)
        return have;
    const made = (all) => {
        const list = { all, kept: new Set((0, great_1.keptOf)(all, undefined, (0, great_1.thinOf)(cycle.n))) };
        GREAT_LISTS.set(cycle.ripples, list);
        (0, last_blue_1.makeLastBlue)(cycle, all);
        return list;
    };
    if (inNode()) {
        const list = made((0, great_1.meetingsOf)(cycle));
        (0, giants_1.readyGiants)(cycle);
        return list;
    }
    const scope = globalThis;
    greatBite = GREAT_BITE.asked;
    if (greatBuilding !== cycle) {
        greatBuilding = cycle;
        const later = (go) => {
            if (typeof scope.requestIdleCallback === 'function')
                scope.requestIdleCallback((d) => go(d.timeRemaining()));
            else
                setTimeout(() => go(greatBite), 50);
        };
        const go = (left) => {
            if (greatBuilding !== cycle)
                return;
            const all = (0, great_1.meetingsSoon)(cycle, Math.max(1, left - 1), () => performance.now());
            if (all === null)
                later(go);
            else {
                made(all);
                greatBuilding = null;
                later(() => (0, giants_1.readyGiants)(cycle));
            }
        };
        later(go);
    }
    return null;
}
/** GALAXIES MEET: the meetings the hour shows, or null until the list is made (it is begun, never waited for; a check, in node, has it at once). */
const keptMeetings = (cycle) => greatReady(cycle)?.kept ?? null;
exports.keptMeetings = keptMeetings;
/** DOTS AND GLOW: all of them, shown or not; or null, the same way. */
const allMeetings = (cycle) => greatReady(cycle)?.all ?? null;
exports.allMeetings = allMeetings;
function greatReady(cycle) {
    const have = GREAT_LISTS.get(cycle.ripples);
    if (have !== undefined)
        return have;
    if (inNode())
        return greatListOf(cycle);
    greatAhead(cycle);
    return null;
}
/** GL2b's hover line for a galaxy: its meeting and its taking (`MEETS A SPIRAL AT MINUTE 41 · A GREAT COLLISION · TAKEN BY ...`), or null. */
function greatLine(state, patch, home) {
    const cycle = state.cycle;
    const list = greatListOf(cycle);
    if (list === null)
        return null;
    const places = (0, places_1.placesOf)(cycle);
    const words = (0, great_1.meetingWords)(home ? [] : list.all, list.kept, patch, state.rails.f, state.minutes, (p) => places_1.KIND_IDS[places.kind[p]], (0, rails_1.patchRailsOf)(cycle).swallow[patch], (0, rails_1.patchRailsOf)(cycle).by[patch] === drawing_in_1.BY_EDGE ? null : `KNOT ${knotNumber(cycle, patch)}'S HOLE`);
    return words === '' ? null : words;
}
/** X4's web marks: whose hole a galaxy falls to (`KNOT 41'S HOLE`; nothing for one that falls to none, the edge of the dark taking it) and what kind of galaxy it is (`SPIRAL`). */
function swallowWords(state, dot) {
    const cycle = state.cycle;
    const places = (0, places_1.placesOf)(cycle);
    const q = cycle.matter;
    const patch = (0, places_1.patchIndexOf)(q.qx[dot], q.qy[dot]);
    return { knot: (0, rails_1.patchRailsOf)(cycle).by[patch] === drawing_in_1.BY_EDGE ? '' : `KNOT ${knotNumber(cycle, patch)}'S HOLE`, kind: places_1.KIND_IDS[places.kind[patch]].toUpperCase() };
}
/**
 * C6 (COSMOLOGY.md, the seeds on the rails): a galaxy's heart in words at this moment of the cycle: `NO HEART YET` before its
 * well locks, `HEAVY SEED 12,000 SUNS` through the rush, then its heart growing from that seed to its figure by f 0.30. A seat's
 * goes by its cosmos hole; any other heart, HOME's too, by a seeded lock of its own in the same window; a dwarf has none.
 * `heartSeedOf`: whose seed a galaxy's heart is and when it is complete (null for a dwarf); C8's phase layer reads it too.
 */
function heartSeedOf(state, dot) {
    const cycle = state.cycle;
    const q = cycle.matter;
    const places = (0, places_1.placesOf)(cycle);
    const patch = (0, places_1.patchIndexOf)(q.qx[dot], q.qy[dot]);
    if (places_1.KIND_IDS[places.kind[patch]] === 'dwarf')
        return null;
    const seat = places.seat[patch];
    const id = seat >= 0 ? cycle.holes[seat].id : (0, galaxies_1.galaxySeed)(state.u, state.n, q, dot);
    return { id, born: seat >= 0 ? cycle.holes[seat].born : (0, cosmology_1.heartBornOf)(id, cycle.n) };
}
function heartLine(state, dot) {
    const now = heartNow(state, dot);
    if (now.stage === 'none')
        return now.dwarf ? 'NO HEART' : 'NO HEART YET';
    return now.stage === 'rush' ? `HEAVY SEED ${(0, places_1.heartWords)(now.suns)}` : now.suns > 0 ? `HEART ${(0, places_1.heartWords)(now.suns)}` : 'NO HEART';
}
/** What a galaxy's heart holds at this moment, for the hover above and for the corner inside it (`dive.ts`): one figure in both. */
function heartNow(state, dot) {
    const own = heartSeedOf(state, dot);
    if (own === null)
        return { stage: 'none', suns: 0, dwarf: true };
    const { id, born } = own;
    const cycle = state.cycle;
    const f = state.rails.f;
    const stage = (0, cosmology_1.seedStage)(f, born, id, cycle.n);
    if (stage === 'none')
        return { stage, suns: 0, dwarf: false };
    return { stage, suns: stage === 'rush' ? (0, cosmology_1.seedSuns)(id, cycle.n) : (0, cosmology_1.shownSuns)(f, born, id, cycle.n, heartSunsOf(state, dot)), dwarf: false };
}
function probeCyclical(state, x, y, env) {
    if (panesShown(state) !== 1)
        return null;
    const rails = state.rails;
    const cycle = state.cycle;
    // The act by the corner's own name for it (`cosmology.ts`), never another.
    const act = (0, cosmology_1.actAt)(rails.f).name;
    if ((0, darkmatter_1.shownScale)(rails.f) < 1)
        return act;
    const view = viewAt(env.w, env.h, state.root.cam, (0, exports.spreadOf)(state));
    const at = cellToUniverse(view, x, y);
    const real = exports.CYCLICAL_CLOCK.now();
    // (The holes lie lowest of all: `lowView`.)
    const low = lowView(env.w, env.h, view);
    const lowAt = cellToUniverse(low, x, y);
    const cells = (ux, uy) => Math.hypot(nearOn(ux - lowAt.x, rails_1.W), nearOn(uy - lowAt.y, rails_1.H)) * low.s;
    if (!(0, rim_look_1.blackAt)(cycle, rails.f))
        for (const poke of state.root.pokes) {
            if (poke.kind !== 'hole')
                continue;
            const age = real - poke.at;
            const mass = pokeMass(age);
            if (!(mass > 0))
                continue;
            if (cells(poke.x, poke.y) <= Math.max(discOf(mass, low.s / (low.k / (0, pair_map_1.lensOf)(state)), env.h), 1) + 1.5)
                return `BLACK HOLE · YOURS · ${sunsOf(mass)} · ${pokeFade(age) < 0.5 ? 'FADING' : 'GROWING'}`;
        }
    let best = -1;
    let bestD = Infinity;
    for (let k = 0; k < cycle.holes.length; k += 1) {
        if (!stands(cycle, rails, k))
            continue;
        const d = cells(rails.holeX[k], rails.holeY[k]);
        if (d <= Math.max(holeDisc(cycle, rails, k, low.s / (low.k / (0, pair_map_1.lensOf)(state)), env.h), 1) + 1.5 && d < bestD) {
            best = k;
            bestD = d;
        }
    }
    if (best >= 0) {
        // (What falls into it: not what the edge of the dark takes.)
        const list = cycle.feeds[best];
        const t = rails.t;
        let counted = 0;
        while (counted < list.length && list[counted] <= t)
            counted += 1;
        const look = (0, hole_look_1.holeLookOf)(cycle, best, t, rails.f);
        const doing = rails.f >= cycle_1.STILL_FROM
            ? 'STILL'
            : look.state === hole_look_1.BLAZING
                ? 'BLAZING'
                : look.state !== 0
                    ? 'FEEDING'
                    : (counted < list.length && list[counted] - t < exports.KNOT.near) || (counted > 0 && t - list[counted - 1] < exports.KNOT.near)
                        ? 'SWALLOWING'
                        : 'QUIET';
        const eating = look.state !== 0 ? ` · EATING ${look.taken} ${look.galaxies === look.taken ? (look.taken === 1 ? 'GALAXY' : 'GALAXIES') : 'THINGS'}` : '';
        const next = (0, hole_look_1.nextTakeIn)(cycle, best, t);
        const nextSec = next * state.minutes * 60;
        const nextWords = look.state !== 0 && next !== Infinity ? ` · NEXT IN ${nextSec < 90 ? `${Math.max(1, Math.round(nextSec))} SEC` : `${Math.round(nextSec / 60)} MIN`}` : '';
        // C6: never its full mass in the frame it appears: its seed, growing by f 0.30 to what the rails hold.
        const hole = cycle.holes[best];
        const suns = (0, cosmology_1.shownSuns)(rails.f, hole.born, hole.id, cycle.n, rails.holeMass[best] * exports.SUNS_PER_MASS);
        const growing = doing === 'QUIET' && (0, cosmology_1.seedStage)(rails.f, hole.born, hole.id, cycle.n) === 'growing';
        return `BLACK HOLE · ${(0, places_1.heartWords)(suns)} · ${growing ? 'GROWING' : doing}${eating}${nextWords}${(0, way_out_1.holdsWords)(cycle, best)}`;
    }
    // C6: a well that has locked and is not yet a hole (the gas rushing in to its heavy seed), where the hole will be.
    for (let k = 0; k < cycle.holes.length; k += 1) {
        const hole = cycle.holes[k];
        if (rails.holeMass[k] > 0 || (0, cosmology_1.seedStage)(rails.f, hole.born, hole.id, cycle.n) !== 'rush')
            continue;
        if (cells(rails.holeX[k], rails.holeY[k]) <= 2.5)
            return `THE WELL · GAS RUSHING IN · HEAVY SEED ${(0, places_1.heartWords)((0, cosmology_1.seedSuns)(hole.id, cycle.n))}`;
    }
    // GALAXIES MEET: a great collision's mark says its words.
    const marked = pair_map_1.MEET.on ? (0, pair_map_1.markWords)(state, x, y, env) : null;
    if (marked !== null)
        return marked;
    // From the smudge rung a galaxy under the pointer is named (OMEGA-STRUCTURE part 7): its kind, its place in the web, how it
    // burns and its heart.
    if (view.z >= exports.ZOOM.smudgeFrom) {
        const dot = hoverDot(state, x, y, env);
        if (dot >= 0)
            return galaxyLine(state, dot);
        // As far in as the web goes with nothing there: the nearest, where a roll shows the way to (`dive.ts`).
        const next = view.z >= exports.ZOOM.most * 0.999 ? dotUnder(state, x, y, env, Infinity) : -1;
        if (next >= 0)
            return `NEAREST · ${galaxyLine(state, next)}`;
    }
    // (THE MAP GATHERS GENTLY: its threads stand from the first moment, where today's still had to grow; but what is on the screen till the soup has cleared is the opening and the
    // hot soup, with no web in it to point at, so no knot is named there.)
    if ((0, rails_1.gentleFrom)(cycle.n) && rails.f < soup_1.SOUP.to)
        return null;
    // A knot: enough matter round the pointer, against the even spread, to be one; numbered by the hole most of it will fall into.
    const reach = (exports.KNOT.reach / view.s) * Math.sqrt(view.z);
    const owners = new Map();
    let near = 0;
    for (let i = 0; i < cycle.matter.n; i += 1) {
        if (rails.matterIn[i] === 1)
            continue;
        if (Math.hypot(nearOn(rails.matterX[i] - at.x, rails_1.W), nearOn(rails.matterY[i] - at.y, rails_1.H)) > reach)
            continue;
        near += 1;
        owners.set(cycle.owner[i], (owners.get(cycle.owner[i]) ?? 0) + 1);
    }
    const expected = (cycle.matter.n * Math.PI * reach * reach) / (rails_1.W * rails_1.H);
    if (near < Math.max(exports.KNOT.least, expected * exports.KNOT.dense))
        return null;
    let owner = -1;
    let most = 0;
    for (const [h, count] of owners)
        if (count > most)
            [owner, most] = [h, count];
    // (Each dot is a galaxy, alight from its first light until its hole takes it: none goes dark by itself. Knots light one after
    // another, so one still dark after the first suns has not gone out.)
    let burning = 0;
    let lit = false;
    for (let i = 0; i < cycle.matter.n; i += 1) {
        if (cycle.owner[i] !== owner || !(cycle.ignite[i] <= rails.t))
            continue;
        lit = true;
        if (rails.matterIn[i] !== 1)
            burning += 1;
    }
    const alight = burning > 0 ? `${burning} ${burning === 1 ? 'GALAXY' : 'GALAXIES'} ALIGHT` : lit ? 'NO GALAXIES ALIGHT ANY MORE' : 'NO GALAXIES ALIGHT YET';
    return `KNOT ${owner + 1} · ${act} · ${alight}`;
}
/**
 * The matter dot drawn nearest a cell, within `reach` cells, or -1 (push 2a: the dot the wheel dives into at the cosmos's
 * deepest zoom). The one universe on the screen only, at its full size: with PARALLEL's panes, or once the universe is drawn
 * small at the end of its cycle, there is no dive. `ovals`: a cell inside a galaxy's oval is at no distance from it.
 */
function dotUnder(state, x, y, env, reach, ovals = false) {
    if (panesShown(state) !== 1 || (0, darkmatter_1.shownScale)(state.rails.f) < 1)
        return -1;
    const rails = state.rails;
    if (isDeep(state.root.cam)) {
        const traits = traitsOf(state.cycle);
        (0, lift_1.placeDots)(placed, state.cycle, rails, liftView(env.w, env.h, state.root.cam, state.root.cam.z, (0, exports.spreadOf)(state)), MARGIN);
        if (pair_map_1.MEET.on)
            (0, pair_map_1.pairsInto)(placed, state, liftView(env.w, env.h, state.root.cam, state.root.cam.z, (0, exports.spreadOf)(state)), MARGIN);
        return (0, lift_1.pickDot)(placed, x, y, reach, ovals ? (dot, zoom) => smudgeRadius(zoom, traits[dot]) * (0, pair_map_1.lensFor)(state, dot) : undefined);
    }
    const view = viewAt(env.w, env.h, state.root.cam, (0, exports.spreadOf)(state));
    const at = cellToUniverse(view, x, y);
    let best = -1;
    let bestD = reach;
    for (let i = 0; i < state.cycle.matter.n; i += 1) {
        if (rails.matterIn[i] === 1 || (pair_map_1.MEET.on && (0, pair_map_1.oneWith)(state, i) !== i))
            continue;
        const met = pair_map_1.MEET.on && (0, pair_map_1.inMeeting)(state, i) ? dotAt(state, i, env) : null;
        const d = met !== null ? Math.hypot(met.x - x, met.y - y) : Math.hypot(nearOn(rails.matterX[i] - at.x, rails_1.W), nearOn(rails.matterY[i] - at.y, rails_1.H)) * view.s;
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
function dotsNear(state, x, y, env, reach, idx, sx, sy) {
    if (panesShown(state) !== 1 || (0, darkmatter_1.shownScale)(state.rails.f) < 1)
        return 0;
    const rails = state.rails;
    const view = viewAt(env.w, env.h, state.root.cam, (0, exports.spreadOf)(state));
    const at = cellToUniverse(view, x, y);
    const most = Math.min(idx.length, sx.length, sy.length);
    let n = 0;
    const deep = isDeep(state.root.cam);
    if (deep)
        (0, lift_1.placeDots)(placed, state.cycle, rails, liftView(env.w, env.h, state.root.cam, state.root.cam.z, (0, exports.spreadOf)(state)), MARGIN);
    if (deep && pair_map_1.MEET.on)
        (0, pair_map_1.pairsInto)(placed, state, liftView(env.w, env.h, state.root.cam, state.root.cam.z, (0, exports.spreadOf)(state)), MARGIN);
    const count = deep ? placed.n : state.cycle.matter.n;
    for (let m = 0; m < count; m += 1) {
        const i = deep ? placed.dot[m] : m;
        if (rails.matterIn[i] === 1 || (deep && placed.zoom[m] > (lift_1.LIFT.fade + lift_1.LIFT.gone) / 2))
            continue;
        const dx = deep ? placed.x[m] - x : nearOn(rails.matterX[i] - at.x, rails_1.W) * view.s;
        const dy = deep ? placed.y[m] - y : nearOn(rails.matterY[i] - at.y, rails_1.H) * view.s;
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
function centreOnDot(state, i, z) {
    const cam = { x: state.rails.matterX[i], y: state.rails.matterY[i], z: Math.min(exports.ZOOM.most, z), lift: (0, pair_map_1.pairLift)(state, i) };
    state.root.cam = { ...cam };
    state.root.camTo = { ...cam };
    state.root.aim = null;
}
/** The dive's: the camera that draws dot `i` at the cell (x, y), at zoom `z` (past the deepest too). */
function camForDot(state, i, z, x, y, env) {
    const own = (0, pair_map_1.pairCam)(state, i, z, x, y, env);
    if (own !== null)
        return own;
    const s = Math.max(env.w / rails_1.W, env.h / rails_1.H) * z * (0, exports.spreadOf)(state);
    return { x: fold(state.rails.matterX[i] - (x - env.w / 2) / s, rails_1.W), y: fold(state.rails.matterY[i] - (y - env.h / 2) / s, rails_1.H), z, lift: (0, lift_1.liftsOf)(state.cycle).lift[i] };
}
/** A roll in at the web's deepest zoom, on past it: the dive takes over once the picture is there (`dive.ts`). */
function zoomPast(state, env, aimed) {
    if (panesShown(state) !== 1)
        return;
    state.root.glide = null;
    const at = (aimed ? env.pointer : null) ?? { x: env.w / 2, y: env.h / 2 };
    zoomAbout(state.root, env, exports.ZOOM.step, at.x, at.y, aimOf(state, env, at.x, at.y, aimed), exports.ZOOM.most * Math.pow(exports.ZOOM.step, 24), (0, exports.spreadOf)(state));
    aimMet(state, env);
}
/** The zoom dot `i` is drawn at, through the camera as drawn (`lift.ts`). */
const dotZoom = (state, i, cam = state.root.cam) => (0, lift_1.zoomOf)((0, lift_1.heightOf)(cam.z, cam.lift ?? 0), (0, pair_map_1.pairLift)(state, i)) || cam.z;
exports.dotZoom = dotZoom;
/** Dot `i`'s ink on the web now (DIVE part 4: its colour in the sky inside a galaxy). */
const webInkOf = (state, i) => inkOf(state, i, null);
exports.webInkOf = webInkOf;
/** The layer (FOUR WAYS OF SEEING) those inks are for; and the inks made for this picture's, where no web is drawn that would (inside a galaxy). */
const webSeenIn = (state) => state.seenIn ?? 'off';
exports.webSeenIn = webSeenIn;
const webColours = (state, palette, ground) => colours(state, palette, ground, state.root.cam.z);
exports.webColours = webColours;
/** Dot `i`'s oval as the web draws it at `zoom` (`shapeAt`): its long half in cells, its short half against that, its tilt. */
const webOvalOf = (state, i, zoom) => {
    const z = Math.min(zoom, exports.ZOOM.most);
    const trait = traitsOf(state.cycle)[i];
    const r = smudgeRadius(z, trait) * (zoom > exports.ZOOM.most ? zoom / exports.ZOOM.most : 1) * (0, pair_map_1.lensFor)(state, i);
    // Only a spiral is long and flat; a giant and a dwarf are round.
    const long = (trait & 3) === 1 ? longOf(z) : 1;
    return { half: r * long, flat: (trait & 3) === 1 ? exports.SMUDGE.flat / long : 1, lean: (((trait >> 3) & 31) * Math.PI) / 32 };
};
exports.webOvalOf = webOvalOf;
/** How long dot `i`'s oval is drawn at `zoom`, against the web's deepest. */
function sizeAt(state, i, zoom) {
    const trait = traitsOf(state.cycle)[i];
    const long = (z) => smudgeRadius(z, trait) * longOf(z);
    return (zoom >= exports.ZOOM.most ? zoom / exports.ZOOM.most : long(zoom) / long(exports.ZOOM.most)) * (0, pair_map_1.lensOf)(state);
}
/** The cell dot `i` is drawn at now, through the camera as drawn. */
function dotAt(state, i, env, cam = state.root.cam) {
    const own = (0, pair_map_1.pairPlace)(state, i, liftView(env.w, env.h, cam, cam.z, (0, exports.spreadOf)(state)), cam.z);
    if (own !== null)
        return own;
    const s = Math.max(env.w / rails_1.W, env.h / rails_1.H) * (0, exports.dotZoom)(state, i, cam) * (0, exports.spreadOf)(state);
    return { x: env.w / 2 + nearOn(state.rails.matterX[i] - cam.x, rails_1.W) * s, y: env.h / 2 + nearOn(state.rails.matterY[i] - cam.y, rails_1.H) * s };
}
exports.cyclicalEngine = {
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
