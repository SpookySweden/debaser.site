"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.surveyEngine = exports.shrinkZoom = exports.charted = exports.surveying = exports.STRIPS_SHOW = exports.SURVEY = exports.SURVEY_ACTION = void 0;
exports.fitBox = fitBox;
exports.edgeAt = edgeAt;
const engine_1 = require("../engine");
const looking_1 = require("../seeing/looking");
const photo_1 = require("../starfieldplus/photo");
const click_go_1 = require("./click-go");
const cosmology_1 = require("./cosmology");
const crash_log_1 = require("./crash-log");
const cycle_1 = require("./cycle");
const darkmatter_1 = require("./darkmatter");
const rim_look_1 = require("./rim-look");
const auto_near_1 = require("./auto-near");
const dive_1 = require("./dive");
const home_arrival_1 = require("./home-arrival");
const map_marks_1 = require("./map-marks");
const rails_1 = require("./rails");
const sandbox_1 = require("./sandbox");
const sim_1 = require("./sim");
/**
 * SURVEY (Luke, 2026-12-22: the whole universe in one look, whenever he wants it; on the page he named it WHOLE): one key (W), from anywhere at any minute,
 * shows the WHOLE universe fitted to the screen; the same key takes you back exactly where you were. It is OMEGA's own engine
 * with this laid over it (`surveyEngine`), so `dive.ts` knows nothing of it.
 *
 * - FITTED: the web's own furthest zoom FILLS the screen, so what doesn't fit is off its edges (a fourteenth of the width on a
 *   1.86 to 1 screen). Here the universe is drawn into the biggest box of its own shape (`fitBox`), every bit of it, and the
 *   strips left over show the map going round (it is periodic) in a dimmer light, a dotted line at the edge.
 *   The page's own bars along the top and foot cover the sky, so the chart keeps clear of them.
 * - BACK: the web is looked at through a camera of its own (`Root`), and a galaxy you were in is left as it stands, so going
 *   back is putting back what was never touched: the same place, the same zoom, the same thing picked.
 * - IT STAYS: the chart never moves by itself, however the universe spreads. A drag or an arrow slides it. ESC goes back as W
 *   does; a roll in, or a click on a galaxy, leaves it for that place. Rolling out past the furthest zoom comes here too.
 * - THE CRUNCH AND THE OPENING are drawn as they always were: while the universe shrinks, the whole of it is on the screen
 *   without a box (`shrinkZoom`), and the edge's dimming and line are away until the flight out is over (`edgeAt`).
 * - Reduced motion: no way out or back, one still picture fading into the other (the page fades them: `CanvasBackdrop`).
 */
exports.SURVEY_ACTION = 'survey';
/** `least` to `most` steps (sixtieths of a second) for the way out or back, `each` for a doubling; `there`: leaving for a place on the chart. */
exports.SURVEY = { least: 16, each: 7, most: 78, there: 8, dim: 0.36, line: 0.6, gone: 6 };
/** What the strips beside the chart show: the map going round, dimmed (Luke, 2026-12-22: "A, it goes on round"), or nothing. */
exports.STRIPS_SHOW = { is: 'round' };
const SURVEYS = new WeakMap();
/** Asked for in the three steps in which a dive makes its galaxy: done right after them. */
const ASKED = new WeakSet();
/** Whether the whole universe is what is on the screen, or on its way there. */
const surveying = (state) => {
    const mode = SURVEYS.get(state)?.mode;
    return mode === 'on' || mode === 'out';
};
exports.surveying = surveying;
/** Whether the chart is what is on the screen, at rest (not on the way out, back or there). */
const charted = (state) => SURVEYS.get(state)?.mode === 'on';
exports.charted = charted;
/** The biggest box of the universe's own shape on a grid `w` by `h`, in the middle of what the bars right across it (`solids`) leave of its height. */
function fitBox(w, height, solids = []) {
    let [top, foot] = [0, height];
    for (const each of solids) {
        if (each.x0 > 0 || each.x1 < w)
            continue;
        if (each.y0 <= 0 && each.y1 < height / 4)
            top = Math.max(top, each.y1);
        else if (each.y1 >= height && each.y0 > (height * 3) / 4)
            foot = Math.min(foot, each.y0);
    }
    const h = foot - top;
    const tall = w / rails_1.W <= h / rails_1.H;
    const bw = tall ? w : Math.max(1, Math.min(w, Math.round((h * rails_1.W) / rails_1.H)));
    const bh = tall ? Math.max(1, Math.min(h, Math.round((w * rails_1.H) / rails_1.W))) : h;
    return { x0: Math.floor((w - bw) / 2), y0: top + Math.floor((h - bh) / 2), bw, bh };
}
const boxOf = (env) => fitBox(env.w, env.h, env.solids);
/** How much smaller the fitted universe is than one that fills the screen. */
function fitShare(env) {
    const { bw, bh } = boxOf(env);
    return Math.min(1, Math.max(bw / rails_1.W, bh / rails_1.H) / Math.max(env.w / rails_1.W, env.h / rails_1.H));
}
/** While the universe shrinks (`shownScale` under 1, tiled): the zoom that keeps it fitted until it has shrunk that far by itself, then 1, as ever. */
const shrinkZoom = (share, scale) => Math.min(1, share / scale);
exports.shrinkZoom = shrinkZoom;
/** How strongly the chart's edge shows (its strips dimmed, its line): not in the flight out of the open moment, nor in the crunch. */
function edgeAt(f, share) {
    if (f < darkmatter_1.OPENING.pour)
        return (0, cycle_1.ease)((f - darkmatter_1.OPENING.flight) / (darkmatter_1.OPENING.pour - darkmatter_1.OPENING.flight));
    if (f < cycle_1.RESCALE_FROM)
        return 1;
    return share >= 1 ? 0 : 1 - (0, cycle_1.ease)((1 - (0, darkmatter_1.shownScale)(f)) / (1 - share));
}
const fold = (v, span) => v - span * Math.floor(v / span);
const nearOn = (d, span) => d - span * Math.round(d / span);
const spreadNow = (cosmos) => (0, cosmology_1.spreadAt)(cosmos.rails.f);
/** (A hair off the web's own middle: a moved camera draws what crosses an edge on both sides of it, and here both show.) */
const MIDDLE = { ...sim_1.HOME_CAM, x: sim_1.HOME_CAM.x + 1e-9 };
/** The same moment through the box: its size, and the pointer in its cells (past its edges is the map going round). */
function boxEnv(env) {
    const { x0, y0, bw, bh } = boxOf(env);
    const moved = (p) => ({ ...p, x: p.x - x0, y: p.y - y0 });
    return { ...env, w: bw, h: bh, pointer: env.pointer === null ? null : moved(env.pointer), trail: env.trail?.map(moved), solids: [] };
}
/** Whether the galaxies are the ones there were as it was left (no new cycle, no other DETAIL). */
const same = (survey, cosmos) => cosmos.n === survey.n && cosmos.detail === survey.detail;
/** Where the way's near end is on the web: the camera it was left with, or, in a galaxy, the one that draws its dot as it stands. */
function nearEnd(state, { left, picked, ...then }, env) {
    const { cosmos } = state;
    if (state.rung !== 'galaxy') {
        if (picked === null || !same(then, cosmos))
            return left.cam;
        // (With the galaxy picked, as `putBack` will.)
        const now = { ...cosmos, root: { ...left } };
        (0, sim_1.follow)(now, picked);
        return now.root.cam;
    }
    // (Its cycle over, or a hole has it: from the middle.)
    if (!same(then, cosmos) || !(state.dot >= 0 && state.dot < cosmos.cycle.matter.n) || cosmos.rails.matterIn[state.dot] === 1)
        return { ...sim_1.HOME_CAM, z: sim_1.ZOOM.most };
    return (0, sim_1.camForDot)(cosmos, state.dot, sim_1.ZOOM.most, env.w / 2, env.h / 2, env);
}
/** The steps the way takes: longer the farther in it starts. */
function stepsFor(state, from, env) {
    const doublings = Math.log2(Math.max(1, from.z * spreadNow(state.cosmos)) / fitShare(env));
    return Math.round(Math.min(exports.SURVEY.most, exports.SURVEY.least + exports.SURVEY.each * doublings));
}
function start(state, values, env) {
    const { cosmos } = state;
    if ((0, sim_1.panesShown)(cosmos) !== 1)
        return;
    if (state.rung === 'in') {
        ASKED.add(state);
        return;
    }
    const left = cosmos.root;
    // Nothing in the hand, and nothing on its way anywhere: you come back to it at rest.
    Object.assign(left, { drag: null, glide: null });
    state.due = null;
    state.stay = null;
    state.hint = null;
    state.workFrom = -1;
    const go = (0, click_go_1.goOf)(left);
    const dot = state.rung !== 'cosmos' ? -1 : go.to >= 0 ? go.to : left.aim?.follow === true ? left.aim.dot : -1;
    const { rails } = cosmos;
    const picked = dot >= 0 && rails.matterIn[dot] !== 1 ? { dot, n: cosmos.n, x: rails.matterX[dot], y: rails.matterY[dot], k: spreadNow(cosmos) } : null;
    const { n, detail } = cosmos;
    const from = { ...nearEnd(state, { left, picked: null, n, detail }, env) };
    // (The whole web already, dragged somewhere: the chart keeps its middle there.)
    const whole = from.z * spreadNow(cosmos) <= 1.001;
    const to = whole && left.roamed ? { x: from.x, y: from.y, z: 1 } : { ...MIDDLE };
    const own = { ...(0, sim_1.newRoot)(), sandbox: left.sandbox, pokes: left.pokes, heat: left.heat, heated: left.heated, ease: dive_1.WEB_EASE, roamed: true };
    const survey = { mode: 'out', at: 0, steps: stepsFor(state, from, env), left, own, from, to, picked, n, detail, about: null, shot: null, rolls: [] };
    SURVEYS.set(state, survey);
    cosmos.root = own;
    if (env.still === true) {
        // (The web as it stands in its still: only from inside a galaxy, where it is not kept up, is it brought to now.)
        settle(survey, cosmos);
        if (state.rung === 'galaxy')
            sim_1.cyclicalEngine.step(cosmos, values, { ...boxEnv(env), pointer: null });
        settle(survey, cosmos);
    }
}
/** On the chart: its camera at the whole universe, wherever it is slid to, however far space has spread. */
function settle(survey, cosmos) {
    if (survey.mode !== 'on') {
        survey.mode = 'on';
        survey.own.cam = survey.own.camTo = { ...survey.to };
    }
    settleAt(survey, cosmos);
}
function settleAt(survey, cosmos) {
    const z = 1 / spreadNow(cosmos);
    survey.own.cam = { ...survey.own.cam, z };
    survey.own.camTo = { ...survey.own.camTo, z };
    survey.own.glide = null;
}
/** Turned round: the chart left for where you were (`back`), or a way back given up for the chart (`out`). */
function turn(state, survey, mode, env) {
    if (mode === 'back' && survey.mode === 'on') {
        survey.to = { ...survey.own.cam };
        survey.from = { ...nearEnd(state, survey, env) };
        survey.steps = stepsFor(state, survey.from, env);
        survey.at = 0;
    }
    else
        survey.at = survey.steps - survey.at;
    survey.mode = mode;
}
/** Off to a place on the chart: the picture grows to fill the screen, about a cell of it or its middle. */
function leaveFor(survey, about) {
    Object.assign(survey, { mode: 'there', at: 0, steps: exports.SURVEY.there, to: { ...survey.own.cam }, about });
}
/** What SANDBOX did and what was burned while surveying belongs to the universe, not to the camera. */
function carry(from, to) {
    Object.assign(to, { sandbox: from.sandbox, pokes: from.pokes, heat: from.heat, heated: from.heated, frameFrom: -1 });
}
/** Back where you were: the web's own root put back as it was left (a picked galaxy on its cell, wherever its thread has taken it). */
function putBack(state, survey) {
    carry(survey.own, survey.left);
    state.cosmos.root = survey.left;
    SURVEYS.delete(state);
    if (same(survey, state.cosmos)) {
        if (survey.picked !== null)
            (0, sim_1.follow)(state.cosmos, survey.picked);
        return;
    }
    // The galaxies there are now are not those: none is picked, and the one you are in is kept as it is, its own cycle over (`GalaxyPhase`).
    (0, click_go_1.forgetGo)(survey.left);
    survey.left.aim = null;
    if (state.rung !== 'galaxy')
        return;
    state.dot = -1;
    if (state.phase)
        Object.assign(state.phase, { of: state.phase.life?.n ?? state.phase.of, life: null });
}
/** The galaxy you are in left while the chart is open, as rolling out of it leaves it, at once. */
function leaveNow(state, survey, values, env) {
    if (state.rung !== 'galaxy')
        return;
    const { cosmos } = state;
    carry(survey.own, survey.left);
    cosmos.root = survey.left;
    (0, dive_1.climb)(state, values, { ...env, still: true });
    carry(survey.left, survey.own);
    cosmos.root = survey.own;
}
/** OUT BEFORE THE END (`way-out.ts`): gone while the chart was open, it is not there to go back into: the way back is to the web, over its hole. */
function leaveGone(state, survey, values, env) {
    if (survey.mode !== 'out' && (0, dive_1.goneNow)(state, values) !== null)
        leaveNow(state, survey, values, env);
}
/** Off to a place on the chart: the web from here on, through the chart's own camera. */
function goThere(state, survey, values, env) {
    const { own, rolls, about } = survey;
    if (about !== null) {
        // What the screen's middle shows now that the picture has grown about the roll's cell.
        const { x0, y0, bw, bh } = boxOf(env);
        const share = fitShare(env);
        const cells = Math.max(bw / rails_1.W, bh / rails_1.H);
        const [cx, cy] = [about.x + (env.w / 2 - about.x) * share, about.y + (env.h / 2 - about.y) * share];
        own.cam = { ...own.cam, x: fold(own.cam.x + (cx - x0 - bw / 2) / cells, rails_1.W), y: fold(own.cam.y + (cy - y0 - bh / 2) / cells, rails_1.H) };
    }
    own.camTo = { ...own.cam };
    SURVEYS.delete(state);
    // (Then the chart's camera, not the one that stands at its dot.)
    leaveNow(state, survey, values, env);
    const { x0, y0 } = boxOf(env);
    const go = (0, click_go_1.goOf)(own);
    go.px += x0;
    go.py += y0;
    own.drag = null;
    if (Math.abs(own.cam.x - sim_1.HOME_CAM.x) < 1e-6 && Math.abs(own.cam.y - sim_1.HOME_CAM.y) < 1e-6) {
        own.cam = { ...sim_1.HOME_CAM, z: own.cam.z };
        own.camTo = { ...own.cam };
        own.roamed = false;
    }
    for (const roll of rolls)
        dive_1.omegaEngine.action?.(state, roll, values, env);
}
/** How large the universe is drawn on the way, against one that fills the screen, and the camera for it. */
function wayAt(survey, cosmos, env) {
    const k = spreadNow(cosmos);
    const share = fitShare(env);
    const e = (0, cycle_1.ease)(survey.at / survey.steps);
    const out = survey.mode === 'back' ? 1 - e : e;
    const near = Math.max(1, survey.from.z * k);
    // (`there`: from the chart to the web's own furthest zoom, no nearer.)
    const size = survey.mode === 'there' ? share ** (1 - e) : near * (share / near) ** out;
    const shown = Math.max(1, size);
    // The place it set off from slides straight to where it is on the chart.
    const way = near <= 1.001 ? 1 : (1 / shown - 1 / near) / (1 - 1 / near);
    const { from, to } = survey;
    const x = fold(from.x + nearOn(to.x - from.x, rails_1.W) * way, rails_1.W);
    const y = fold(from.y + nearOn(to.y - from.y, rails_1.H) * way, rails_1.H);
    return { size, cam: size > 1 ? { x, y, z: shown / k, lift: from.lift } : { ...to, z: 1 / k } };
}
/** On the way back to the web, near enough that the galaxy it is aimed at is drawn from its own sky (`Stand`, kept as it was left): OMEGA's own step and picture. Else the web alone. */
const ownWeb = (state, survey) => {
    const stand = state.stand ?? null;
    return survey.mode === 'back' && state.rung === 'cosmos' && stand !== null && (0, sim_1.dotZoom)(state.cosmos, stand.dot) > dive_1.STAND.from * 1.01;
};
function step(state, values, env) {
    if (ASKED.has(state) && state.rung !== 'in') {
        ASKED.delete(state);
        if (!SURVEYS.has(state))
            start(state, values, env);
    }
    const survey = SURVEYS.get(state);
    if (survey === undefined)
        return dive_1.omegaEngine.step(state, values, env);
    const { cosmos } = state;
    const { own } = survey;
    if ((0, sim_1.panesShown)(cosmos) !== 1) {
        // UNIVERSES turned up while surveying: each is seen whole already.
        putBack(state, survey);
        return dive_1.omegaEngine.step(state, values, env);
    }
    leaveGone(state, survey, values, env);
    if (survey.mode === 'on') {
        settle(survey, cosmos);
        const { cam } = own;
        sim_1.cyclicalEngine.step(cosmos, values, boxEnv(env));
        const go = (0, click_go_1.goOf)(own);
        if (go.gliding || go.inward) {
            // A galaxy clicked on the chart: there. (The step has set off already: from where the chart is, not a step on.)
            own.cam = { ...cam };
            own.camTo = { ...cam };
            leaveFor(survey, null);
        }
        settleAt(survey, cosmos);
        return;
    }
    // (Motion off: no way there, only the place.)
    survey.at = env.still === true ? survey.steps : survey.at + 1;
    if (survey.at >= survey.steps) {
        if (survey.mode === 'out') {
            settle(survey, cosmos);
            sim_1.cyclicalEngine.step(cosmos, values, boxEnv(env));
            settle(survey, cosmos);
            return;
        }
        if (survey.mode === 'back')
            putBack(state, survey);
        else
            goThere(state, survey, values, env);
        return dive_1.omegaEngine.step(state, values, env);
    }
    if (survey.mode === 'back')
        survey.from = { ...nearEnd(state, survey, env) };
    const { size, cam } = wayAt(survey, cosmos, env);
    own.cam = { ...cam };
    own.camTo = { ...cam };
    if (ownWeb(state, survey))
        dive_1.omegaEngine.step(state, values, { ...env, pointer: null });
    else
        sim_1.cyclicalEngine.step(cosmos, values, { ...(size > 1 ? env : boxEnv(env)), pointer: null });
    // (Whatever the step sent it after, it is on its way.)
    own.cam = { ...cam };
    own.camTo = { ...cam };
}
let box = new Uint32Array(0);
let chart = new Uint32Array(0);
/** The whole universe on the screen: in its box, and round it the map going on. */
function drawChart(state, survey, values, pixels, palette, env, shown = 1) {
    const { cosmos } = state;
    const { w, h } = env;
    const { x0, y0, bw, bh } = boxOf(env);
    // (THE BLACK ENDING: its lights come up as the crunch is laid, so they are fitted as the crunch is.)
    const { black, laid: f } = (0, sim_1.endingAt)(cosmos, env);
    const scale = (0, darkmatter_1.shownScale)(f);
    const floor = env.ground === undefined || env.ground === 0 ? (0, engine_1.pixel)(0, 0, 0) : env.ground;
    // (`shown`: on the way it comes with the fitting, so that a picture that fills the screen has none of it.)
    const edge = edgeAt(f, fitShare(env)) * shown;
    if (scale < 1) {
        // The crunch: as it always was, on the whole screen (coming to its middle from the chart's as it begins).
        const { cam } = survey.own;
        const z = (0, exports.shrinkZoom)(fitShare(env), scale);
        const off = (y0 + bh / 2 - h / 2) * edgeAt(f, fitShare(env));
        survey.own.cam = { ...cam, y: fold(cam.y - off / (Math.max(w / rails_1.W, h / rails_1.H) * scale * z), rails_1.H), z };
        sim_1.cyclicalEngine.render(cosmos, values, pixels, palette, env);
        survey.own.cam = cam;
    }
    else {
        if (box.length !== bw * bh)
            box = new Uint32Array(bw * bh);
        const inside = { ...boxEnv(env), pointer: survey.mode === 'on' ? boxEnv(env).pointer : null };
        sim_1.cyclicalEngine.render(cosmos, values, box, palette, inside);
        (0, map_marks_1.drawMapMarks)(cosmos, box, palette, inside, dive_1.omegaEngine.cell(values));
        if (survey.mode === 'on')
            (0, map_marks_1.drawGoBracket)(cosmos, box, palette, inside);
        for (let y = 0; y < h; y += 1) {
            const from = fold(y - y0, bh) * bw;
            for (let x = 0, bx = fold(-x0, bw); x < w; x += 1) {
                pixels[y * w + x] = box[from + bx];
                bx = bx + 1 === bw ? 0 : bx + 1;
            }
        }
    }
    if (edge <= 0)
        return;
    const light = 1 - edge * (1 - (exports.STRIPS_SHOW.is === 'round' ? exports.SURVEY.dim : 0));
    // (THE BLACK ENDING: its line goes with the last of what it is round.)
    const left = black ? 0 : (0, rim_look_1.leftAt)(cosmos.cycle, f);
    const line = (0, engine_1.mix)(floor, (0, engine_1.dye)(palette, 'moon-ink'), exports.SURVEY.line * edge * left);
    for (let y = 0; y < h; y += 1) {
        const off = y < y0 || y >= y0 + bh;
        for (let x = 0; x < w; x += 1) {
            if (!off && x >= x0 && x < x0 + bw) {
                x = x0 + bw - 1;
                continue;
            }
            const i = y * w + x;
            const onLine = (off && (y === y0 - 1 || y === y0 + bh) && x % 2 === 0) || (!off && (x === x0 - 1 || x === x0 + bw) && y % 2 === 0);
            if (onLine && left > 0)
                pixels[i] = line;
            else if (pixels[i] !== 0)
                pixels[i] = (0, engine_1.mix)(floor, pixels[i], light);
        }
    }
}
/** A cell's own luck, 0 to 1: which cells of the picture left behind go first as it draws away. */
function luck(i) {
    let k = Math.imul(i ^ (i >>> 16), 0x7feb352d);
    k = Math.imul(k ^ (k >>> 15), 0x846ca68b);
    return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
}
/** The picture as it was left, drawn `size` of its own size where its middle is on the web now, giving way cell by cell, its edges first (never a card with corners). */
function drawShot(shot, survey, pixels, env, size, cam, k) {
    const near = Math.max(1, survey.from.z * k);
    const q = size / near;
    const left = 1 - (0, cycle_1.ease)(Math.log(1 / q) / Math.log(Math.min(exports.SURVEY.gone, near)));
    if (left <= 0)
        return;
    const { w, h } = env;
    const round = (0, cycle_1.ease)((1 - q) / 0.2);
    const s = Math.max(w / rails_1.W, h / rails_1.H) * cam.z * k;
    const px = w / 2 + nearOn(survey.from.x - cam.x, rails_1.W) * s;
    const py = h / 2 + nearOn(survey.from.y - cam.y, rails_1.H) * s;
    for (let y = Math.max(0, Math.floor(py - (h / 2) * q)); y < Math.min(h, py + (h / 2) * q); y += 1) {
        const sy = Math.floor(h / 2 + (y + 0.5 - py) / q);
        if (sy < 0 || sy >= h)
            continue;
        for (let x = Math.max(0, Math.floor(px - (w / 2) * q)); x < Math.min(w, px + (w / 2) * q); x += 1) {
            const sx = Math.floor(w / 2 + (x + 0.5 - px) / q);
            if (sx < 0 || sx >= w)
                continue;
            const [ex, ey] = [(2 * sx) / w - 1, (2 * sy) / h - 1];
            const edge = 1 - round * (0, cycle_1.ease)((Math.sqrt(ex * ex + ey * ey) - 0.35) / 0.6);
            if (luck(y * w + x) >= left * edge)
                continue;
            pixels[y * w + x] = shot[sy * w + sx];
        }
    }
}
function render(state, values, pixels, palette, env) {
    const survey = SURVEYS.get(state);
    if (survey === undefined || ownWeb(state, survey))
        return dive_1.omegaEngine.render(state, values, pixels, palette, env);
    // (The picture as it was left is one of a way of seeing: looked at another way since, it is taken again.)
    if ((survey.mode === 'out' && survey.shot === null) || (survey.shot !== null && (survey.mode === 'out' || (survey.mode === 'back' && state.rung === 'galaxy')) && survey.shotIn !== (0, looking_1.layerOfValues)(values)))
        shoot(state, survey, values, palette, env);
    // FOUR WAYS OF SEEING: the chart is seen as the web is, and one way passes into the next on it too.
    (0, dive_1.seen)(state, values, pixels, env, () => {
        if (survey.mode === 'on')
            drawChart(state, survey, values, pixels, palette, env);
        else
            drawWay(state, survey, values, pixels, palette, env);
    }, true);
}
/** What is on the screen as it is left, once. */
function shoot(state, survey, values, palette, env) {
    survey.shot = new Uint32Array(env.w * env.h);
    survey.shotIn = (0, looking_1.layerOfValues)(values);
    // (Whole in its own way of seeing: one passing into the next is the screen's business, not this picture's.)
    const { passage } = state;
    state.passage = undefined;
    state.cosmos.root = survey.left;
    try {
        dive_1.omegaEngine.render(state, values, survey.shot, palette, env);
    }
    finally {
        state.cosmos.root = survey.own;
        state.passage = passage;
    }
}
/** A picture of the way out, back or there. */
function drawWay(state, survey, values, pixels, palette, env) {
    const { cosmos } = state;
    const { w, h } = env;
    const { size, cam } = wayAt(survey, cosmos, env);
    if (size <= 1) {
        if (chart.length !== w * h)
            chart = new Uint32Array(w * h);
        // The last of the way, from filling the screen to fitting it.
        const share = fitShare(env);
        const fitted = share >= 1 ? 1 : Math.min(1, Math.log(size) / Math.log(share));
        drawChart(state, survey, values, chart, palette, env, fitted);
        // (In the crunch it may fill the screen already, all of it: then there is nothing left to grow.)
        const { laid } = (0, sim_1.endingAt)(cosmos, env);
        const scale = (0, darkmatter_1.shownScale)(laid);
        const by = (scale < 1 ? (0, exports.shrinkZoom)(share, scale) : share) ** (1 - fitted);
        const { y0, bh } = boxOf(env);
        const { about } = survey;
        // (Its middle goes from the screen's to the chart's; rolled in at a cell, that cell stays where it is.)
        // (In the crunch the chart is drawn round the screen's own middle: `drawChart`.)
        const middle = about?.y ?? h / 2 + (y0 + bh / 2 - h / 2) * (scale < 1 ? edgeAt(laid, share) : 1);
        const from = about?.y ?? h / 2 + (middle - h / 2) * fitted;
        const across = about?.x ?? w / 2;
        for (let y = 0; y < h; y += 1) {
            const row = Math.min(h - 1, Math.max(0, Math.floor(middle + (y + 0.5 - from) * by))) * w;
            for (let x = 0; x < w; x += 1)
                pixels[y * w + x] = chart[row + Math.min(w - 1, Math.max(0, Math.floor(across + (x + 0.5 - across) * by)))];
        }
        return;
    }
    sim_1.cyclicalEngine.render(cosmos, values, pixels, palette, env);
    (0, map_marks_1.drawMapMarks)(cosmos, pixels, palette, env, dive_1.omegaEngine.cell(values));
    // (On the way back to the web the web itself comes up; into a galaxy, which stood still, its own picture.)
    const { shot } = survey;
    if (shot !== null && shot.length === w * h && (survey.mode === 'out' || state.rung === 'galaxy'))
        drawShot(shot, survey, pixels, env, size, cam, spreadNow(cosmos));
}
const ARROWS = new Set(['left', 'right', 'up', 'down']);
function action(state, name, values, env) {
    const survey = SURVEYS.get(state);
    if (survey === undefined) {
        if (name === exports.SURVEY_ACTION)
            return start(state, values, env);
        // Rolled out as far as the web goes, once more: the last of it.
        const { cosmos } = state;
        const least = 1.001 / spreadNow(cosmos);
        if ((name === 'wheel-out' || name === 'zoom-out') && state.rung === 'cosmos' && cosmos.root.cam.z <= least && cosmos.root.camTo.z <= least)
            return start(state, values, env);
        return dive_1.omegaEngine.action?.(state, name, values, env);
    }
    if (name === exports.SURVEY_ACTION || name === 'wide') {
        if (survey.mode === 'there')
            return;
        leaveGone(state, survey, values, env);
        // (A touch: the view you go back to is left where it is.)
        state.parked = state.stay = null;
        if (env.still === true)
            putBack(state, survey);
        else if (survey.mode !== 'back')
            turn(state, survey, 'back', env);
        else if (name === exports.SURVEY_ACTION)
            turn(state, survey, 'out', env);
        return;
    }
    if (name === 'wheel-in' || name === 'zoom-in') {
        if (survey.mode === 'on')
            leaveFor(survey, name === 'wheel-in' && env.pointer !== null && (0, darkmatter_1.shownScale)(state.cosmos.rails.f) >= 1 ? { x: env.pointer.x, y: env.pointer.y } : null);
        if (survey.mode === 'there')
            survey.rolls.push(name);
        return;
    }
    // (The whole of it is as far out as there is.)
    if (name === 'wheel-out' || name === 'zoom-out')
        return;
    if (ARROWS.has(name)) {
        if (survey.mode === 'on')
            sim_1.cyclicalEngine.action?.(state.cosmos, name, values, boxEnv(env));
        return;
    }
    // PHOTO: of the chart, as it is on the screen.
    if (name === 'photo')
        return photo_1.photographer.current?.();
    // SANDBOX opened: the page's own doing; its clock comes as the action below.
    if (name === sandbox_1.SANDBOX_ACTION || name === 'sandbox-open')
        return;
    const { cam, camTo, roamed } = survey.own;
    if ((0, sandbox_1.readSandboxAction)(name) === null && (0, home_arrival_1.readHomeAction)(name) === undefined && name !== crash_log_1.CRASHES_ACTION)
        putBack(state, survey);
    dive_1.omegaEngine.action?.(state, name, values, env);
    // (Leaving SANDBOX, or watching the cycle, sends the web's camera home: the chart stays where you slid it.)
    if (state.cosmos.root === survey.own)
        Object.assign(survey.own, { cam, camTo, roamed });
}
/** What OMEGA says of the web while you survey from inside a galaxy: as if you were out on it. */
function onWeb(state, ask) {
    const { rung, galaxy } = state;
    Object.assign(state, { rung: 'cosmos', galaxy: null });
    try {
        return ask();
    }
    finally {
        Object.assign(state, { rung, galaxy });
    }
}
/** CYCLICAL OMEGA as the page runs it: `dive.ts`'s engine, with SURVEY over it. */
exports.surveyEngine = {
    ...dive_1.omegaEngine,
    step,
    render,
    action,
    press: (state, x, y, values, env, move) => {
        const survey = SURVEYS.get(state);
        if (survey === undefined)
            dive_1.omegaEngine.press?.(state, x, y, values, env, move);
        else if (survey.mode === 'on') {
            const { x0, y0 } = boxOf(env);
            sim_1.cyclicalEngine.press?.(state.cosmos, x - x0, y - y0, values, boxEnv(env), move);
        }
    },
    probe: (state, x, y, values, env) => {
        const survey = SURVEYS.get(state);
        if (survey === undefined)
            return dive_1.omegaEngine.probe?.(state, x, y, values, env) ?? null;
        if (survey.mode !== 'on')
            return null;
        const { x0, y0 } = boxOf(env);
        return sim_1.cyclicalEngine.probe?.(state.cosmos, x - x0, y - y0, values, boxEnv(env)) ?? null;
    },
    meters: (state, values, env) => {
        if (!SURVEYS.has(state))
            return dive_1.omegaEngine.meters?.(state, values, env) ?? [];
        const web = onWeb(state, () => dive_1.omegaEngine.meters?.(state, values, env) ?? []);
        // (AUTO's bigger dots are the place's you left: not the chart's, and asked for again once you are back, not on the way. The way out keeps them.)
        const own = SURVEYS.get(state)?.mode === 'out' ? web : web.filter((each) => each.id !== auto_near_1.AUTO_DOTS);
        return [...own, { id: exports.SURVEY_ACTION, label: 'SURVEY', value: (0, exports.surveying)(state) ? 1 : 0, most: 1, quiet: true }];
    },
    marks: (state, values, env) => {
        const survey = SURVEYS.get(state);
        if (survey === undefined)
            return dive_1.omegaEngine.marks?.(state, values, env);
        // (None while the picture is on its way.)
        if (survey.mode !== 'on')
            return { mode: state.crashes ?? 'smart', now: 0, rate: 1, marks: [] };
        const { x0, y0 } = boxOf(env);
        const out = onWeb(state, () => dive_1.omegaEngine.marks?.(state, values, boxEnv(env)));
        return out === undefined ? undefined : { ...out, marks: out.marks.map((mark) => ({ ...mark, x: mark.x + x0, y: mark.y + y0 })) };
    },
};
