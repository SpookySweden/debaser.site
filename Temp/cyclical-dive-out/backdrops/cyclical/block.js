"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.blockEngine = exports.PUT = exports.halfOf = exports.turnable = exports.blockOf = exports.blockHere = exports.POINTS = exports.TURN = void 0;
exports.endBlockHere = endBlockHere;
const engine_1 = require("../engine");
const block_fields_1 = require("./block-fields");
const block_life_1 = require("./block-life");
const block_thread_1 = require("./block-thread");
const block_words_1 = require("./block-words");
const cosmology_1 = require("./cosmology");
const cycle_1 = require("./cycle");
const drawing_in_1 = require("./drawing-in");
const rails_1 = require("./rails");
const rim_look_1 = require("./rim-look");
const sim_1 = require("./sim");
const survey_1 = require("./survey");
/**
 * THE BLOCK, a rough one to turn (off unless the address asks for it, `block-words.ts`): WHOLE's chart as one cut through a block of
 * universe `W` by `H` by `D`. The cut turns about the long line across the screen, and can be made thicker until all of the block
 * is in it. Every galaxy is a plain point: the map's own from the map as it runs, the others from a helper thread
 * (`block-thread.ts`), asked again every few seconds.
 *
 * It lies over `survey.ts`'s engine as that lies over `dive.ts`'s. With the switch off every call goes straight through. On the
 * first cut, at rest, the picture is WHOLE's own; as the cut leaves it the points take its place.
 *
 * A place on the cut: `x` across, `v` along the cut (down the screen), `w` off it. Turned by `a` about a middle (y, z):
 * v = dy cos a + dz sin a, w = dz cos a - dy sin a. The block goes round on every side. A galaxy shows while its w is within its own
 * reach (`block-life.ts`), and farther by as much as the cut is thicker than one.
 */
/**
 * `turn`: degrees a second. `grow`: how fast more is let in (a second, on the logarithm). `soft`: the share of the way to its speed
 * each step. `leave`: steps from the map's own picture to the points. `back`: degrees a second on the way home.
 * `every`: how often places are asked for (ms), turned and on the map. `wait`: how long a helper is waited for before it is given up
 * (ms). `again`: at rest, one picture in so many is drawn afresh.
 */
exports.TURN = { turn: 18, grow: 0.42, soft: 0.12, leave: 24, back: 36, every: 2000, mapEvery: 8000, wait: 15000, still: 15, again: 15 };
/** How bright a square is: `first`, how many galaxies in it make it half as bright as it gets on one cut; `more`, how much that rises with each galaxy a square holds on the average; `top`, the brightest, toward the ink. */
exports.POINTS = { first: 0.35, more: 1.6, top: 0.92 };
/** What motion off steps the thickness through. */
const STILL_CUTS = [1, 2, 3, 4, 6, 8, block_words_1.CUTS];
/** The shares of the block's galaxies each DETAIL shows. */
const SHARE = { high: 1, medium: 0.5, low: 0.25 };
/** How many galaxies the map and the whole block hold at HIGH, for how bright a square is. */
const MAP_COUNT = 18050;
const BLOCKS = new WeakMap();
/** The words of the block run on this thread, for a page whose sky is one still picture. */
let said = null;
const blockHere = () => said;
exports.blockHere = blockHere;
/** The helpers this thread has started: one for each sky with its block on. */
const helping = new Set();
/** Ends them, for a page whose sky ran here and is gone. */
function endBlockHere() {
    for (const helper of helping)
        helper.end();
    helping.clear();
    said = null;
}
/** A sky's block, or nothing while its switch is off (the checks). */
const blockOf = (state) => BLOCKS.get(state);
exports.blockOf = blockOf;
const near = (d, span) => d - span * Math.round(d / span);
const fold = (v, span) => v - span * Math.floor(v / span);
/** The part of the cycle in which the cut can be turned: the web has spread, and it is not yet POINT B. */
const turnable = (f) => f >= cycle_1.SPREAD_TO && f < cycle_1.STILL_FROM;
exports.turnable = turnable;
/** On the first cut: neither turned nor thicker nor moved off it. */
const onMap = (b) => b.angle === 0 && b.cuts <= 1 && Math.abs(b.middle.z) < 1e-9;
const newBlock = () => ({
    angle: 0, spin: 0, cuts: 1, growing: 0, turn: 0, more: 0, middle: { x: rails_1.W / 2, y: rails_1.H / 2, z: 0 }, way: null, off: 0, still: 'screen', rings: true,
    kept: null, was: false, drag: null, glide: null, helper: null, failed: false, since: Infinity, places: null, askedAt: -Infinity, shot: new Uint32Array(0), shotFor: '', shotAge: 0, told: '', marks: { mode: 'smart', now: 0, rate: 1, marks: [] },
});
/** A sky's helper ended, and its block let go. */
function endHelper(b) {
    if (b.helper === null)
        return;
    b.helper.end();
    helping.delete(b.helper);
    b.helper = null;
}
/** The answer for these galaxies, or null while there is none. */
function placesOf(b, cosmos) {
    const { places } = b;
    return places !== null && places.n === cosmos.n && places.u === cosmos.u ? places : null;
}
/** Asks the helper where everything is now, if it is free and it is time. */
function ask(b, cosmos, force = false) {
    if (b.failed)
        return;
    // (Ended for a sky that came after: started again, now that this one runs.)
    if (b.helper?.ended() === true)
        b.helper = null;
    if (b.helper === null && !(0, block_thread_1.blockStarter)()) {
        const real = sim_1.CYCLICAL_CLOCK.now();
        b.since = Math.min(b.since, real);
        b.failed = real - b.since > exports.TURN.wait;
        return;
    }
    if (b.helper === null) {
        b.helper = (0, block_thread_1.startBlockHelper)((reply) => {
            if (reply.type !== 'failed')
                b.places = reply;
            else {
                b.failed = true;
                endHelper(b);
            }
        });
        if (b.helper !== null)
            helping.add(b.helper);
    }
    if (b.helper === null) {
        b.failed = true;
        return;
    }
    if (b.helper.busy())
        return;
    const real = sim_1.CYCLICAL_CLOCK.now();
    const { f } = cosmos.rails;
    const share = SHARE[cosmos.detail];
    const have = placesOf(b, cosmos);
    const due = have === null || have.share !== share || Math.abs(have.f - f) > 0.002 || Math.abs(real - b.askedAt) >= (onMap(b) ? exports.TURN.mapEvery : exports.TURN.every);
    if (!force && !due)
        return;
    b.askedAt = real;
    b.helper.ask({ u: cosmos.u, n: cosmos.n, spread: cosmos.spread, f, share });
}
/** Turned by `by` degrees: what stays where it is is the screen's middle, or the universe's. */
function turnBy(b, by) {
    b.angle += by;
    if (b.still === 'screen')
        return;
    const a = (by * Math.PI) / 180;
    const y = near(b.middle.y - rails_1.H / 2, rails_1.H);
    const z = near(b.middle.z, block_fields_1.D);
    b.middle = { x: b.middle.x, y: fold(rails_1.H / 2 + y * Math.cos(a) - z * Math.sin(a), rails_1.H), z: near(y * Math.sin(a) + z * Math.cos(a), block_fields_1.D) };
}
/** Slid by so many cells: along the cut, at whatever angle it is. */
function slide(b, dx, dy, cells) {
    const a = (b.angle * Math.PI) / 180;
    const v = dy / cells;
    b.middle = { x: fold(b.middle.x - dx / cells, rails_1.W), y: fold(b.middle.y - v * Math.cos(a), rails_1.H), z: near(b.middle.z - v * Math.sin(a), block_fields_1.D) };
}
const stepsOf = (angle, cuts) => Math.round(60 * (0.7 + Math.abs(angle) / exports.TURN.back + Math.abs(cuts) * 0.7));
/** Back to the first cut, the nearer way round. */
function goHome(b) {
    const to = b.angle > 180 ? 360 : b.angle < -180 ? -360 : 0;
    Object.assign(b, { turn: 0, more: 0, spin: 0, growing: 0, glide: null });
    b.way = { at: 0, steps: stepsOf(to - b.angle, Math.log(b.cuts)), angle: [b.angle, to], cuts: [b.cuts, 1], middle: null };
}
/** At the first cut, at once. */
function land(b) {
    Object.assign(b, { angle: 0, cuts: 1, spin: 0, growing: 0, way: null, glide: null, drag: null });
    b.middle = { ...b.middle, z: 0 };
}
/** One step along a way. */
function along(b, way) {
    const from = (0, cycle_1.ease)(way.at / way.steps);
    way.at += 1;
    const to = (0, cycle_1.ease)(way.at / way.steps);
    const angle = way.angle[0] + (way.angle[1] - way.angle[0]) * to;
    b.cuts = way.cuts[0] * (way.cuts[1] / way.cuts[0]) ** to;
    if (way.middle === null) {
        turnBy(b, angle - b.angle);
        b.middle = { ...b.middle, z: to >= 1 ? 0 : (b.middle.z * (1 - to)) / Math.max(1e-9, 1 - from) };
        if (to >= 1)
            land(b);
        return;
    }
    b.angle = angle;
    const [a, z] = way.middle;
    b.middle = { x: fold(a.x + near(z.x - a.x, rails_1.W) * to, rails_1.W), y: fold(a.y + near(z.y - a.y, rails_1.H) * to, rails_1.H), z: near(a.z + near(z.z - a.z, block_fields_1.D) * to, block_fields_1.D) };
    if (to >= 1)
        b.way = null;
}
/** What is held down, and the hand. */
function steer(b, env, dt, cells) {
    if (b.turn !== 0 || b.more !== 0)
        b.way = null;
    b.spin += (b.turn * exports.TURN.turn - b.spin) * exports.TURN.soft;
    if (b.turn === 0 && Math.abs(b.spin) < 0.05)
        b.spin = 0;
    b.growing += (b.more * exports.TURN.grow - b.growing) * exports.TURN.soft;
    if (b.more === 0 && Math.abs(b.growing) < 0.004)
        b.growing = 0;
    if (b.way !== null)
        along(b, b.way);
    else {
        if (b.spin !== 0)
            turnBy(b, b.spin * dt);
        if (Math.abs(b.angle) >= 360)
            b.angle -= 360 * Math.sign(b.angle);
        if (b.growing !== 0)
            b.cuts = Math.min(block_words_1.CUTS, Math.max(1, b.cuts * Math.exp(b.growing * dt)));
    }
    if (onMap(b)) {
        b.drag = b.glide = null;
        return;
    }
    const p = env.pointer;
    if (p !== null && p.down) {
        if (b.drag === null)
            b.drag = { x: p.x, y: p.y, vx: 0, vy: 0 };
        else {
            const [dx, dy] = [p.x - b.drag.x, p.y - b.drag.y];
            b.drag = { x: p.x, y: p.y, vx: b.drag.vx + (dx - b.drag.vx) * 0.35, vy: b.drag.vy + (dy - b.drag.vy) * 0.35 };
            if (dx !== 0 || dy !== 0)
                slide(b, dx, dy, cells);
        }
        b.glide = null;
        return;
    }
    if (b.drag !== null)
        b.glide = { vx: b.drag.vx, vy: b.drag.vy };
    b.drag = null;
    if (b.glide === null)
        return;
    slide(b, b.glide.vx, b.glide.vy, cells);
    b.glide = { vx: b.glide.vx * 0.9, vy: b.glide.vy * 0.9 };
    if (Math.hypot(b.glide.vx, b.glide.vy) < 0.05)
        b.glide = null;
}
/** Cells a unit of the universe on the chart. */
function chartOf(env) {
    const box = (0, survey_1.fitBox)(env.w, env.h, env.solids);
    return { ...box, cells: Math.max(box.bw / rails_1.W, box.bh / rails_1.H) };
}
function step(state, values, env) {
    const b = BLOCKS.get(state);
    if (b === undefined)
        return survey_1.surveyEngine.step(state, values, env);
    const { cosmos } = state;
    const chart = (0, survey_1.charted)(state);
    const { f } = cosmos.rails;
    if ((0, sim_1.panesShown)(cosmos) === 1 && (0, exports.turnable)(f))
        ask(b, cosmos);
    if (!chart) {
        // Off WHOLE: where the cut was is kept, and its picture gives way to WHOLE's own.
        if (b.was && !onMap(b))
            b.kept = { angle: b.angle, cuts: b.cuts, middle: b.middle };
        b.was = false;
        b.off = Math.max(0, b.off - 1 / exports.TURN.leave);
        if (b.off === 0)
            land(b);
        return survey_1.surveyEngine.step(state, values, env);
    }
    const { root } = cosmos;
    const ready = placesOf(b, cosmos) !== null;
    if (!b.was) {
        b.was = true;
        land(b);
        b.off = 0;
        b.middle = { x: root.cam.x, y: root.cam.y, z: 0 };
    }
    if (b.kept !== null && ready && (0, exports.turnable)(f)) {
        b.way = { at: 0, steps: stepsOf(b.kept.angle, Math.log(b.kept.cuts)), angle: [0, b.kept.angle], cuts: [1, b.kept.cuts], middle: [b.middle, b.kept.middle] };
        b.kept = null;
    }
    if (f < cycle_1.SPREAD_TO || f >= cycle_1.RESCALE_FROM) {
        // The universe is drawn small, or about to be: only the map's own picture.
        land(b);
        b.off = 0;
    }
    else if (!onMap(b) && b.way === null && (!(0, exports.turnable)(f) || !ready))
        goHome(b);
    if ((0, exports.turnable)(f) && ready)
        steer(b, env, 1 / 60, chartOf(env).cells);
    else if (b.way !== null)
        along(b, b.way);
    const away = !onMap(b);
    b.off = Math.min(1, Math.max(0, b.off + (away ? 1 : -1) / exports.TURN.leave));
    if (!away && b.off === 0) {
        survey_1.surveyEngine.step(state, values, env);
        if ((0, survey_1.charted)(state))
            b.middle = { x: state.cosmos.root.cam.x, y: state.cosmos.root.cam.y, z: 0 };
        return;
    }
    // (The map goes on under the points, at the same place, out of the hand's reach.)
    root.cam = { ...root.cam, x: b.middle.x, y: b.middle.y };
    root.camTo = { ...root.cam };
    root.roamed = true;
    survey_1.surveyEngine.step(state, values, { ...env, pointer: null, trail: undefined });
}
/** A cycle's own galaxies: each at full light at least as far off as it stands. */
const STANDS = new WeakMap();
function standsOf(cosmos) {
    const { cycle } = cosmos;
    const had = STANDS.get(cycle);
    if (had !== undefined)
        return had;
    const { n } = cycle.matter;
    const made = { depth: new Float32Array(n), reach: new Float32Array(n), full: new Float32Array(n) };
    for (let i = 0; i < n; i += 1) {
        const [depth, reach] = (0, block_life_1.standOf)(cycle.u, cycle.n, i);
        made.depth[i] = depth;
        made.reach[i] = reach;
        made.full[i] = Math.max(made.depth[i], -made.depth[i], reach * (1 - block_life_1.EDGE));
    }
    STANDS.set(cycle, made);
    return made;
}
/** How thick so many cuts are, from their middle to their face: twelve are as deep as the block. */
const halfOf = (cuts) => block_life_1.HALF_CUT * cuts;
exports.halfOf = halfOf;
let grid = new Float32Array(0);
/** The light of a galaxy so far off a cut: all of it up to `full`, none from `reach` on. */
const lightAt = (off, full, reach) => (off <= full ? 1 : (reach - off) / (reach - full));
/** How many galaxies the last picture put on the chart, and their light together (the checks). */
exports.PUT = { is: 0, light: 0 };
/** Galaxies counted into the grid's squares: every copy round the block that the cut meets, on the chart and wherever it goes on past it. */
function gather(cut, count, xs, ys, zs, reaches, own) {
    const { c, s, y: my, z: mz, thicker, cells, ox, oy, ws, hs, bw, bh, y0, h } = cut;
    const [halfH, halfD] = [rails_1.H / 2, block_fields_1.D / 2];
    // How far the screen's rows go from the chart's middle.
    const seen = Math.max(halfH, (h / 2 + Math.abs(y0 + bh / 2 - h / 2)) / cells);
    // (Where the cut's own middle is on the chart, whole cells and all as WHOLE lays them.)
    const middle = fold(my * cells - oy - bh / 2 + hs / 2, hs) - hs / 2 + bh / 2;
    // Which copies the cut can meet on the screen at all: the next one down, the next one deeper.
    const most = thicker + block_life_1.HALF_CUT * (1 + block_life_1.SOFT);
    const down = seen * Math.abs(c) + most * Math.abs(s) > halfH;
    const deeper = seen * Math.abs(s) + most * Math.abs(c) > halfD;
    for (let i = 0; i < count; i += 1) {
        if (own !== null && own.gone[i] === 1)
            continue;
        const out = reaches[i] + thicker;
        let dy = ys[i] - my;
        if (dy >= halfH)
            dy -= rails_1.H;
        else if (dy < -halfH)
            dy += rails_1.H;
        let dz = (own === null ? zs[i] : zs[i] * own.part[i]) - mz;
        if (dz >= halfD)
            dz -= block_fields_1.D;
        else if (dz < -halfD)
            dz += block_fields_1.D;
        for (let k = 0; k < 4; k += 1) {
            if ((k & 1 && !down) || (k & 2 && !deeper))
                continue;
            const py = k & 1 ? (dy >= 0 ? dy - rails_1.H : dy + rails_1.H) : dy;
            const pz = k & 2 ? (dz >= 0 ? dz - block_fields_1.D : dz + block_fields_1.D) : dz;
            const w = pz * c - py * s;
            const off = w < 0 ? -w : w;
            if (off >= out)
                continue;
            const v = py * c + pz * s;
            if (v < -seen || v > seen)
                continue;
            const on = v >= -halfH && v < halfH;
            let fy = middle + v * cells;
            if (on)
                fy = fy < 0 ? fy + hs : fy >= hs ? fy - hs : fy;
            const row = Math.floor(fy);
            // (The chart's rows hold the chart's own; the rows past it, the cut going on.)
            if (on !== (row >= 0 && row < bh) || row + y0 < 0 || row + y0 >= h)
                continue;
            let fx = xs[i] * cells - ox;
            if (fx < 0)
                fx += ws;
            const col = Math.floor(fx);
            if (col >= bw)
                continue;
            const light = lightAt(off, (own === null ? reaches[i] * (1 - block_life_1.EDGE) : own.full[i]) + thicker, out);
            grid[(row + y0) * bw + col] += light;
            if (!on)
                continue;
            exports.PUT.is += 1;
            exports.PUT.light += light;
        }
    }
}
const TONES = 48;
const tones = new Uint32Array(TONES + 1);
let onHole = new Float32Array(0);
/** The points into `pixels`, `part` of the way from what is there to them. */
function drawPoints(state, b, pixels, palette, env, part) {
    const { cosmos } = state;
    const { rails } = cosmos;
    const places = placesOf(b, cosmos);
    const { w, h } = env;
    const { x0, y0, bw, bh, cells } = chartOf(env);
    const k = (0, cosmology_1.spreadAt)(rails.f);
    const view = (0, sim_1.viewAt)(bw, bh, { x: b.middle.x, y: b.middle.y, z: 1 / k }, k);
    const a = (b.angle * Math.PI) / 180;
    const cut = { c: Math.cos(a), s: Math.sin(a), y: b.middle.y, z: b.middle.z, thicker: (0, exports.halfOf)(b.cuts) - block_life_1.HALF_CUT, cells, ox: view.ox, oy: view.oy, ws: view.ws, hs: view.hs, bw, bh, y0, h };
    if (grid.length !== bw * h)
        grid = new Float32Array(bw * h);
    else
        grid.fill(0);
    exports.PUT.is = exports.PUT.light = 0;
    // The map's own, from the map as it runs; one falling into its hole goes to its hole's depth.
    const { cycle } = cosmos;
    const { depth, reach, full } = standsOf(cosmos);
    if (onHole.length !== depth.length)
        onHole = new Float32Array(depth.length);
    for (let i = 0; i < depth.length; i += 1)
        onHole[i] = cycle.by[i] === drawing_in_1.BY_HOLE ? Math.min(1, Math.max(0, (cycle.swallow[i] - rails.t) / rails_1.FALL)) : 1;
    gather(cut, depth.length, rails.matterX, rails.matterY, depth, reach, { full, gone: rails.matterIn, part: onHole });
    if (places !== null)
        gather(cut, places.places.count, places.places.x, places.places.y, places.places.z, places.places.reach, null);
    const floor = env.ground === undefined || env.ground === 0 ? (0, engine_1.pixel)(0, 0, 0) : env.ground;
    const ink = (0, engine_1.dye)(palette, 'moon-ink');
    for (let t = 0; t <= TONES; t += 1)
        tones[t] = t === 0 ? 0 : (0, engine_1.mix)(floor, ink, exports.POINTS.top * (t / TONES) ** 1.1);
    const each = (MAP_COUNT * SHARE[cosmos.detail] * b.cuts) / (bw * bh);
    const knee = exports.POINTS.first + exports.POINTS.more * Math.max(0, each - (MAP_COUNT * SHARE[cosmos.detail]) / (bw * bh));
    const line = (0, engine_1.mix)(floor, ink, survey_1.SURVEY.line);
    // A line of dots along what stays where it is, while it turns.
    const turning = Math.min(1, Math.abs(b.spin) / 6);
    const pivot = turning > 0 ? pivotRow(b, cut) : -1;
    for (let y = 0; y < h; y += 1) {
        const off = y < y0 || y >= y0 + bh;
        const row = y * bw;
        for (let x = 0; x < w; x += 1) {
            const bx = bw === w ? x : fold(x - x0, bw);
            const q = grid[row + bx];
            const past = off || x < x0 || x >= x0 + bw;
            let colour = q === 0 ? 0 : tones[Math.max(1, Math.round((TONES * q) / (q + knee)))];
            if (past) {
                const onLine = (off && (y === y0 - 1 || y === y0 + bh) && x % 2 === 0) || (!off && (x === x0 - 1 || x === x0 + bw) && y % 2 === 0);
                colour = onLine ? line : colour === 0 ? 0 : (0, engine_1.mix)(floor, colour, survey_1.SURVEY.dim);
            }
            else if (y === pivot && x % 6 < 2)
                colour = (0, engine_1.mix)(colour === 0 ? floor : colour, ink, 0.6 * turning);
            const i = y * w + x;
            if (part >= 1)
                pixels[i] = colour;
            else if (colour !== pixels[i])
                pixels[i] = (0, engine_1.mix)(pixels[i] === 0 ? floor : pixels[i], colour === 0 ? floor : colour, part);
        }
    }
    if (part >= 0.5)
        drawHoles(state, b, places, cut, x0, k, pixels, w, floor, ink);
}
/** The row of the line it turns about. */
function pivotRow(b, cut) {
    const middle = cut.y0 + cut.bh / 2;
    if (b.still === 'screen')
        return Math.floor(middle);
    const v = near(rails_1.H / 2 - b.middle.y, rails_1.H) * cut.c + near(-b.middle.z, block_fields_1.D) * cut.s;
    return Math.abs(v) < rails_1.H / 2 ? Math.floor(middle + v * cut.cells) : -1;
}
/** The black holes: one on the cut is a black disc in a ring of dots; one near it, a fainter ring alone. Both go as more is let in. */
function drawHoles(state, b, places, cut, x0, k, pixels, w, floor, ink) {
    const { rails } = state.cosmos;
    const clear = 1 - (0, cycle_1.ease)((b.cuts - 1) / 3);
    if (clear <= 0)
        return;
    const reach = (places?.spacing ?? 0) / 2;
    const { c, s, cells, bh, bw, ox, y0, hs } = cut;
    const half = block_life_1.HALF_CUT + cut.thicker;
    const middle = fold(b.middle.y * cells - cut.oy - bh / 2 + hs / 2, hs) - hs / 2 + bh / 2;
    // (`there`: a hole the edge of the dark has reached goes, as on the map, `rim-look.ts`.)
    const hole = (x, y, z, mass, there = 1) => {
        if (!(mass > 0) || !(there > 0))
            return;
        const [dy, dz] = [near(y - b.middle.y, rails_1.H), near(z - b.middle.z, block_fields_1.D)];
        let [v, off] = [0, Infinity];
        for (const py of [dy, dy - Math.sign(dy) * rails_1.H])
            for (const pz of [dz, dz - Math.sign(dz) * block_fields_1.D]) {
                const [vv, ww] = [py * c + pz * s, Math.abs(pz * c - py * s)];
                if (Math.abs(vv) <= rails_1.H / 2 && ww < off)
                    [v, off] = [vv, ww];
            }
        const on = off <= half;
        if (!on && (!b.rings || off > half + reach))
            return;
        const r = Math.max(2.5, (0, sim_1.discOf)(mass, cells / k) * there);
        const strong = clear * there * (on ? 0.95 : 0.5 * (1 - (off - half) / reach) + 0.2);
        const cy = y0 + middle + v * cells;
        const cx = x0 + fold(x * cells - ox, cut.ws);
        const outer = r + 2.2;
        for (let py = Math.max(y0, Math.floor(cy - outer)); py <= Math.min(y0 + bh - 1, Math.ceil(cy + outer)); py += 1) {
            for (let qx = Math.floor(cx - outer); qx <= Math.ceil(cx + outer); qx += 1) {
                const d = Math.hypot(qx + 0.5 - cx, py + 0.5 - cy);
                const px = x0 + fold(qx - x0, bw);
                if (px < 0 || px >= w)
                    continue;
                const i = py * w + px;
                if (on && d <= r)
                    pixels[i] = (0, engine_1.mix)(pixels[i] === 0 ? floor : pixels[i], (0, engine_1.pixel)(0, 0, 0), clear * there);
                else if (Math.abs(d - r - 1.4) < 0.7 && (px + py) % 2 === 0)
                    pixels[i] = (0, engine_1.mix)(pixels[i] === 0 ? floor : pixels[i], ink, strong);
            }
        }
    };
    for (let n = 0; n < rails.holeX.length; n += 1)
        hole(rails.holeX[n], rails.holeY[n], 0, rails.holeMass[n], (0, rim_look_1.holeThere)(state.cosmos.cycle, rails.f, n));
    const deep = places?.places.holes;
    if (deep !== undefined)
        for (let n = 0; n < deep.length; n += 4)
            hole(deep[n], deep[n + 1], deep[n + 2], deep[n + 3]);
}
function render(state, values, pixels, palette, env) {
    const b = BLOCKS.get(state);
    if (b === undefined || b.off <= 0)
        return survey_1.surveyEngine.render(state, values, pixels, palette, env);
    const part = (0, cycle_1.ease)(b.off);
    if (part < 1)
        survey_1.surveyEngine.render(state, values, pixels, palette, env);
    // (DETAIL AUTO times WHOLE's own pictures: none was drawn.)
    else {
        state.cosmos.root.frameFrom = -1;
        // At rest the same picture stands for a few frames.
        const { x, y, z } = b.middle;
        const now = `${b.angle} ${b.cuts} ${x} ${y} ${z} ${b.spin} ${b.rings} ${b.places?.id} ${env.w} ${env.h} ${env.solids.length} ${chartOf(env).bh} ${env.ground} ${state.cosmos.n} ${palette['moon-ink']}`;
        b.shotAge += 1;
        if (now === b.shotFor && b.shotAge < exports.TURN.again && b.shot.length === pixels.length) {
            pixels.set(b.shot);
            return;
        }
        drawPoints(state, b, pixels, palette, env, part);
        if (b.shot.length !== pixels.length)
            b.shot = new Uint32Array(pixels.length);
        b.shot.set(pixels);
        b.shotFor = now;
        b.shotAge = 0;
        return;
    }
    drawPoints(state, b, pixels, palette, env, part);
}
/* ------------------------------------------------------------------ the keys and the words */
/** With motion off: one step of the turn or the thickness, at once. */
function stillStep(b, name) {
    if (name === block_words_1.BLOCK.turn || name === block_words_1.BLOCK.turnBack)
        turnBy(b, name === block_words_1.BLOCK.turn ? exports.TURN.still : -exports.TURN.still);
    else if (name === block_words_1.BLOCK.more)
        b.cuts = STILL_CUTS.find((cuts) => cuts > b.cuts) ?? block_words_1.CUTS;
    else if (name === block_words_1.BLOCK.less)
        b.cuts = [...STILL_CUTS].reverse().find((cuts) => cuts < b.cuts) ?? 1;
    if (Math.abs(b.angle) >= 360)
        b.angle = 0;
    b.off = onMap(b) ? 0 : 1;
    b.was = true;
}
function act(state, b, name, values, env) {
    const { cosmos } = state;
    const show = () => {
        if (!(0, survey_1.surveying)(state) && (0, sim_1.panesShown)(cosmos) === 1)
            survey_1.surveyEngine.action?.(state, survey_1.SURVEY_ACTION, values, env);
    };
    if (name === block_words_1.BLOCK.still)
        b.still = b.still === 'screen' ? 'universe' : 'screen';
    else if (name === block_words_1.BLOCK.rings)
        b.rings = !b.rings;
    else if (name === block_words_1.BLOCK.turnStop)
        b.turn = 0;
    else if (name === block_words_1.BLOCK.moreStop)
        b.more = 0;
    else if (name === block_words_1.BLOCK.map) {
        b.kept = null;
        if (env.still === true) {
            land(b);
            b.off = 0;
        }
        else if (!onMap(b))
            goHome(b);
    }
    else if (name === block_words_1.BLOCK.turn || name === block_words_1.BLOCK.turnBack || name === block_words_1.BLOCK.more || name === block_words_1.BLOCK.less) {
        show();
        if (env.still === true) {
            if (placesOf(b, cosmos) !== null && (0, exports.turnable)(cosmos.rails.f))
                stillStep(b, name);
        }
        else if (name === block_words_1.BLOCK.turn || name === block_words_1.BLOCK.turnBack)
            b.turn = name === block_words_1.BLOCK.turn ? 1 : -1;
        else
            b.more = name === block_words_1.BLOCK.more ? 1 : -1;
    }
    if (env.still === true) {
        // (Nothing else moves its time on while it waits to turn.)
        if (name === block_words_1.BLOCK.look)
            step(state, values, env);
        if ((0, exports.turnable)(cosmos.rails.f))
            ask(b, cosmos);
        said = saysOf(state, b);
    }
}
const OURS = new Set(Object.values(block_words_1.BLOCK));
/** What the first cut alone takes: rolled in or out while turned, nothing happens. */
const ROLLS = new Set(['wheel-in', 'wheel-out', 'zoom-in', 'zoom-out']);
const ARROWS = { left: [1, 0], right: [-1, 0], up: [0, 1], down: [0, -1] };
function action(state, name, values, env) {
    let b = BLOCKS.get(state);
    if (name === block_words_1.BLOCK.on) {
        if (b === undefined) {
            // (A sky made anew on this thread: the one before it is gone, or resting.)
            endBlockHere();
            b = newBlock();
            BLOCKS.set(state, b);
            if (!(0, survey_1.surveying)(state))
                survey_1.surveyEngine.action?.(state, survey_1.SURVEY_ACTION, values, env);
            if (env.still === true)
                act(state, b, block_words_1.BLOCK.look, values, env);
        }
        return;
    }
    if (b === undefined)
        return OURS.has(name) ? undefined : survey_1.surveyEngine.action?.(state, name, values, env);
    if (name === block_words_1.BLOCK.off) {
        endHelper(b);
        BLOCKS.delete(state);
        said = null;
        if ((0, survey_1.surveying)(state))
            survey_1.surveyEngine.action?.(state, survey_1.SURVEY_ACTION, values, env);
        return;
    }
    if (OURS.has(name))
        return act(state, b, name, values, env);
    if ((0, survey_1.charted)(state) && !onMap(b)) {
        if (ROLLS.has(name))
            return;
        if (name === 'wide')
            return act(state, b, block_words_1.BLOCK.map, values, env);
        const arrow = ARROWS[name];
        if (arrow !== undefined) {
            b.glide = { vx: arrow[0] * env.w * 0.012, vy: arrow[1] * env.w * 0.012 };
            return;
        }
    }
    survey_1.surveyEngine.action?.(state, name, values, env);
    if (env.still === true) {
        if (name === survey_1.SURVEY_ACTION)
            b.off = (0, survey_1.charted)(state) && !onMap(b) ? 1 : 0;
        said = saysOf(state, b);
    }
}
function saysOf(state, b) {
    const { cosmos } = state;
    const { f } = cosmos.rails;
    const can = (0, exports.turnable)(f);
    const view = (0, sim_1.panesShown)(cosmos) !== 1 ? 'panes' : !(0, survey_1.surveying)(state) ? 'away' : onMap(b) ? 'map' : 'cut';
    const until = f < cycle_1.SPREAD_TO ? cycle_1.SPREAD_TO - f : 1 + cycle_1.SPREAD_TO - f;
    return {
        view,
        made: b.failed ? 'failed' : placesOf(b, cosmos) === null ? 'making' : 'yes',
        angle: Math.round(b.angle),
        cuts: Math.round(b.cuts * 10) / 10,
        can,
        // (The shared clock's; in SANDBOX the time is your own.)
        wait: can || cosmos.root.sandbox.on ? 0 : Math.ceil(until * (0, sim_1.minutesOf)({ minutes: cosmos.minutes }) * 60),
        still: b.still,
        rings: b.rings,
    };
}
/** OMEGA as the page runs it: WHOLE's engine, with the block over it. */
exports.blockEngine = {
    ...survey_1.surveyEngine,
    step,
    render,
    action,
    press: (state, x, y, values, env, move) => {
        const b = BLOCKS.get(state);
        if (b !== undefined && (0, survey_1.charted)(state) && b.off > 0)
            return;
        survey_1.surveyEngine.press?.(state, x, y, values, env, move);
    },
    probe: (state, x, y, values, env) => {
        const b = BLOCKS.get(state);
        return b !== undefined && b.off > 0 ? null : (survey_1.surveyEngine.probe?.(state, x, y, values, env) ?? null);
    },
    marks: (state, values, env) => {
        const b = BLOCKS.get(state);
        if (b === undefined)
            return survey_1.surveyEngine.marks?.(state, values, env);
        const says = saysOf(state, b);
        const key = `${JSON.stringify(says)} ${b.off > 0}`;
        const marks = (b.off > 0 ? undefined : survey_1.surveyEngine.marks?.(state, values, env));
        if (marks === undefined && key === b.told)
            return undefined;
        b.told = key;
        if (marks !== undefined)
            b.marks = marks;
        return { ...b.marks, ...(b.off > 0 ? { marks: [] } : {}), block: says };
    },
};
