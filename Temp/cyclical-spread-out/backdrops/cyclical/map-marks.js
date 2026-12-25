"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VISITS = exports.EDGE = exports.HOME_WORD = exports.TICK = exports.BRIGHT = exports.BOLD_UNDER = exports.RING = exports.BRACKET = exports.MARK_INK = exports.MAP_MARKS = void 0;
exports.setHomeName = setHomeName;
exports.visitedSeeds = visitedSeeds;
exports.markVisited = markVisited;
exports.forgetVisited = forgetVisited;
exports.visitedDotsOf = visitedDotsOf;
exports.ringRadius = ringRadius;
exports.homeEdge = homeEdge;
exports.drawMapMarks = drawMapMarks;
exports.drawGoBracket = drawGoBracket;
exports.edged = edged;
exports.homeWordAt = homeWordAt;
const engine_1 = require("../engine");
const galaxies_1 = require("./galaxies");
const home_switch_1 = require("./home-switch");
const omega_atlas_1 = require("./omega-atlas");
const sim_1 = require("./sim");
const click_go_1 = require("./click-go");
const pair_map_1 = require("./pair-map");
const light_way_1 = require("./light-way");
const darkmatter_1 = require("./darkmatter");
const rim_look_1 = require("./rim-look");
const map_words_1 = require("./map-words");
/**
 * MAP INTUITIVE N1, HOME AND BEEN-THERE RINGS (Luke, 2026-12-12: "Build all five"; MAP-INTUITIVE.md N1), drawn over the web
 * after its own picture (`dive.ts`'s `renderOmega` calls `drawMapMarks`):
 * - HOME (the dot that started nearest the universe's middle, the one the corner's `HOME ... LY` measures to) wears two
 *   dotted rings at every zoom, round the oval the web draws it with;
 * - HOME off the screen: a short dotted line at the screen's edge points to it (its distance is the corner's words);
 * - HOME switched off (`home-switch.ts`): that line points to the nearest lit galaxy instead, while none is on the screen (`light-way.ts`);
 * - HOME's word beside its rings (the coordinator, 2026-12-12, from Luke on the live map: "why is it kinda showing me here like
 *   ive got two home galaxies"), in cells (`map-words.ts`);
 * - a galaxy you have been inside wears four short faint dotted corner ticks round its oval (a bracket, not a ring: the
 *   coordinator, the same day, so it never reads as HOME's), until the cycle turns (its seed with it) or FORGET VISITS. The
 *   seeds are kept in this browser (`OMEGA_VISITS`), read once.
 * Dotted rings, ticks and a dotted line: tile marks in the theme's moon-ink, not drawings (art.md); the word is type.
 */
/** Off: no marks over the web (for checks that hold OMEGA's web picture dot for dot against CYCLICAL's own). */
exports.MAP_MARKS = { on: true };
/**
 * How far toward moon-ink from the ground: HOME's rings, a visited galaxy's ring, HOME's edge line (the coordinator, judging the
 * strip: "full moon-ink", "at full ink"; a hair short of it, so each mark keeps a colour of its own for the checks to find).
 */
exports.MARK_INK = { home: 0.98, visited: 0.7, edge: 0.96, bracket: 0.9 };
/** MAP INTUITIVE N2's bracket: its square's half-side this many cells outside the galaxy's oval and halo; each corner's arm a share of the side (at least 8 cells, 5 dots: longer than a visited galaxy's ticks); the square at least twice that across, so each side's middle stays open. */
exports.BRACKET = { gap: 2, arm: 0.35, least: 8 };
/** HOME's rings: the inner this many cells outside its oval, the outer this many more; a visited ring's gap. */
exports.RING = { home: 2, apart: 2, visited: 2, least: 3 };
/** Under this zoom HOME's outer ring's dots are 2 cells across, so it reads in the far web's grain. */
exports.BOLD_UNDER = 8;
/** Ground this bright (0 to 255) under or beside a ring's dot gets a dark edge of the background's ink round the dot. */
exports.BRIGHT = 96;
/**
 * A visited galaxy's corner ticks: each arm this many cells, every other one lit (4 dots), at any size: shorter than N2's
 * bracket's (at least BRACKET.least, 5 dots) and dimmer (the coordinator, 2026-12-12: "I can't find the visited ticks at all
 * at 0.45 ink in that busy ground ... raise the ticks to about 0.7 ink; make the arms 4-5 dots long").
 */
exports.TICK = { arm: 6, side: 12 };
/** HOME's word: what it says, and its gap in cells from the outer ring. */
exports.HOME_WORD = { text: 'HOME', gap: 2 };
/**
 * HOME ARRIVAL (card 1b-2, LIFE-LAYER.md §15 step 9): N1's word carries the home's name, `HOME · <NAME>`, in this browser only
 * until the shared store (Luke's Q13). Told by dive.ts with the home; '' (none named) leaves the word as it was.
 */
function setHomeName(name) {
    exports.HOME_WORD.text = name === '' ? 'HOME' : `HOME · ${name}`;
}
/** HOME's edge line: cells in from the edge it starts at, and how long it is. */
exports.EDGE = { inset: 2, long: 27 };
/** The galaxies gone into (their seeds), as this browser remembers them. */
exports.VISITS = { seeds: new Set(), loaded: false, version: 0, store: null };
function loadVisits() {
    if (exports.VISITS.loaded)
        return;
    exports.VISITS.loaded = true;
    exports.VISITS.store = omega_atlas_1.OMEGA_VISITS.of();
    exports.VISITS.store?.load((list) => {
        for (const seed of list)
            exports.VISITS.seeds.add(seed);
        exports.VISITS.version += 1;
    });
}
/** The seeds gone into, loading them on the first ask (the hover's VISITED, `words.ts`). */
function visitedSeeds() {
    loadVisits();
    return exports.VISITS.seeds;
}
/** Galaxy `seed` gone into (`dive.ts`'s `dive`): it wears the visited ring from now on. HOME has its own two. */
function markVisited(seed) {
    loadVisits();
    if (seed === galaxies_1.HOME_SEED || exports.VISITS.seeds.has(seed))
        return;
    exports.VISITS.seeds.add(seed);
    exports.VISITS.version += 1;
    exports.VISITS.store?.save([seed]);
}
/** FORGET VISITS: no galaxy is ringed any more (HOME's two stay). */
function forgetVisited() {
    loadVisits();
    exports.VISITS.seeds.clear();
    exports.VISITS.version += 1;
    exports.VISITS.store?.save([], true);
}
/** The dots of a cycle that are visited galaxies, worked out again only when the cycle or the visits change. */
const visitedDots = new WeakMap();
function visitedDotsOf(state) {
    const m = state.cycle.matter;
    const kept = visitedDots.get(state.cycle);
    if (kept !== undefined && kept.version === exports.VISITS.version)
        return kept.dots;
    const dots = [];
    if (exports.VISITS.seeds.size > 0)
        for (let i = 0; i < m.n; i += 1)
            if (exports.VISITS.seeds.has((0, galaxies_1.galaxySeed)(state.u, state.n, m, i)))
                dots.push(i);
    visitedDots.set(state.cycle, { version: exports.VISITS.version, dots });
    return dots;
}
/** How bright a pixel is, 0 to 255. */
const brightness = (v) => 0.3 * (v & 255) + 0.59 * ((v >>> 8) & 255) + 0.11 * ((v >>> 16) & 255);
/**
 * A dotted ring round (cx, cy): STARFIELDPLUS's sun ring (`dottedRing`), every dot a cell (`size` 2: a 2 by 2 block). Where the
 * ground round a dot is bright, the cells beside it (not another dot) are set to `dark`, so the ring reads on a bright galaxy.
 */
function ring(pixels, w, h, cx, cy, r, colour, dark, size = 1) {
    const dots = Math.max(12, Math.min(400, Math.round(r * 3.1)));
    const cells = new Set();
    const half = (size - 1) / 2;
    for (let d = 0; d < dots; d += 1) {
        const a = (d / dots) * Math.PI * 2;
        const x0 = Math.floor(cx + Math.cos(a) * r - half);
        const y0 = Math.floor(cy + Math.sin(a) * r - half);
        for (let y = y0; y < y0 + size; y += 1)
            for (let x = x0; x < x0 + size; x += 1)
                if (x >= 0 && x < w && y >= 0 && y < h)
                    cells.add(y * w + x);
    }
    for (const at of cells) {
        const x = at % w;
        const y = (at - x) / w;
        for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
            if (nx < 0 || nx >= w || ny < 0 || ny >= h)
                continue;
            const near = ny * w + nx;
            if (!cells.has(near) && (brightness(pixels[near]) >= exports.BRIGHT || brightness(pixels[at]) >= exports.BRIGHT))
                pixels[near] = dark;
        }
    }
    for (const at of cells)
        pixels[at] = colour;
    return cells;
}
/** The radius a ring round dot `i` sits at outside its drawn oval and the halo round it (`gap` cells out), never under RING.least. */
function ringRadius(state, i, gap) {
    return Math.max(exports.RING.least, (0, sim_1.webOvalOf)(state, i, (0, sim_1.dotZoom)(state, i)).half * sim_1.SMUDGE.halo + gap);
}
/**
 * Where HOME's edge line is when HOME is off the screen (null while it is on it): the cell at the edge it starts at, and its
 * direction toward HOME (a unit step); the line runs EDGE.long cells back from there into the screen.
 */
function homeEdge(state, env) {
    const { w, h } = env;
    const p = (0, sim_1.dotAt)(state, (0, sim_1.homeDotOf)(state.cycle), env);
    if (p.x >= 0 && p.x < w && p.y >= 0 && p.y < h)
        return null;
    const cx = w / 2;
    const cy = h / 2;
    const dx = p.x - cx;
    const dy = p.y - cy;
    const d = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [dx / d, dy / d];
    // Along the line from the middle, to where it meets the screen's edge less the inset.
    const reachX = ux === 0 ? Infinity : (cx - exports.EDGE.inset) / Math.abs(ux);
    const reachY = uy === 0 ? Infinity : (cy - exports.EDGE.inset) / Math.abs(uy);
    const t = Math.min(reachX, reachY);
    return { x: cx + ux * t, y: cy + uy * t, ux, uy };
}
/** The rings and the edge line over the web as drawn: one universe on the screen at full size only, as the corner's HOME is. `cell`: GRID, how many screen pixels a cell is. */
function drawMapMarks(state, pixels, palette, env, cell = 4) {
    if (!exports.MAP_MARKS.on || (0, sim_1.panesShown)(state) !== 1 || (0, darkmatter_1.shownScale)(state.rails.f) < 1 || (0, rim_look_1.blackAt)(state.cycle, state.rails.f))
        return;
    loadVisits();
    const { w, h } = env;
    const ground = state.ground === 0 ? (0, engine_1.pixel)(0, 0, 0) : state.ground;
    const ink = (0, engine_1.dye)(palette, 'moon-ink');
    const visitedInk = (0, engine_1.mix)(ground, ink, exports.MARK_INK.visited);
    for (const i of visitedDotsOf(state)) {
        if (state.rails.matterIn[i] === 1)
            continue;
        const p = (0, sim_1.dotAt)(state, i, env);
        // (Its square at least twice an arm across the half-side, so the middle of each side stays open: a bracket, not a box.)
        const r = Math.max(exports.TICK.side, Math.round(ringRadius(state, i, exports.RING.visited)));
        if (p.x < -r || p.y < -r || p.x > w + r || p.y > h + r)
            continue;
        corners(pixels, w, h, Math.round(p.x), Math.round(p.y), r, exports.TICK.arm, visitedInk, ground);
    }
    if (!home_switch_1.HOME.on)
        return (0, light_way_1.drawLightWay)(state, pixels, palette, env, cell, ground);
    const home = (0, sim_1.homeDotOf)(state.cycle);
    const edge = homeEdge(state, env);
    if (edge === null) {
        const p = (0, sim_1.dotAt)(state, home, env);
        const homeInk = (0, engine_1.mix)(ground, ink, exports.MARK_INK.home);
        const r = ringRadius(state, home, exports.RING.home);
        // The outer ring first, bolder far out; the inner over it; then the outer's dots again (the inner's dark edge may touch them).
        const outer = ring(pixels, w, h, p.x, p.y, r + exports.RING.apart, homeInk, ground, (0, sim_1.dotZoom)(state, home) < exports.BOLD_UNDER ? 2 : 1);
        ring(pixels, w, h, p.x, p.y, r, homeInk, ground);
        for (const at of outer)
            pixels[at] = homeInk;
        const word = homeWordAt(state, env);
        if (word !== null)
            edged(pixels, w, h, (0, map_words_1.wordCells)(exports.HOME_WORD.text, word.x, word.y, w, h), homeInk, ground);
        return;
    }
    // Every other cell back from the edge, toward the middle: a dotted line pointing out at HOME, a dark edge on bright ground.
    const edgeInk = (0, engine_1.mix)(ground, ink, exports.MARK_INK.edge);
    const line = new Set();
    for (let k = 0; k < exports.EDGE.long; k += 2) {
        const x = Math.floor(edge.x - edge.ux * k);
        const y = Math.floor(edge.y - edge.uy * k);
        if (x >= 0 && x < w && y >= 0 && y < h)
            line.add(y * w + x);
    }
    for (const at of line) {
        const x = at % w;
        const y = (at - x) / w;
        for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
            if (nx >= 0 && nx < w && ny >= 0 && ny < h && !line.has(ny * w + nx) && brightness(pixels[ny * w + nx]) >= exports.BRIGHT)
                pixels[ny * w + nx] = ground;
        }
    }
    for (const at of line)
        pixels[at] = edgeInk;
}
/**
 * MAP INTUITIVE N2: a dotted bracket (four corners of a square, every other cell) round the galaxy a click would go to: the one
 * the last click chose (gliding, there, or going in), else the one under the pointer (not while pressed: the hand is busy). Its size is the galaxy's
 * drawn size (its oval and halo, as the rings'). A dark edge on bright ground, as the rings'.
 */
function drawGoBracket(state, pixels, palette, env) {
    if (!exports.MAP_MARKS.on || (0, sim_1.panesShown)(state) !== 1 || (0, darkmatter_1.shownScale)(state.rails.f) < 1)
        return;
    if ((0, pair_map_1.riding)(state) !== null)
        return; // (GALAXIES MEET: the two fill the view, nothing else is meant)
    const p = env.pointer;
    let i = (0, click_go_1.clickedTo)(state.root);
    // (On a meeting's mark a click rides it: no one galaxy is meant.)
    if (i < 0 && p !== null && !p.down && (0, pair_map_1.markUnder)(state, p.x, p.y, env) === null)
        i = (0, sim_1.goDotAt)(state, p.x, p.y, env);
    if (i < 0 || state.rails.matterIn[i] === 1)
        return;
    const { w, h } = env;
    const at = (0, sim_1.dotAt)(state, i, env);
    const r0 = Math.round(ringRadius(state, i, exports.BRACKET.gap));
    const arm = Math.max(exports.BRACKET.least, Math.round(r0 * 2 * exports.BRACKET.arm));
    const r = Math.max(r0, 2 * exports.BRACKET.least);
    const ground = state.ground === 0 ? (0, engine_1.pixel)(0, 0, 0) : state.ground;
    corners(pixels, w, h, Math.round(at.x), Math.round(at.y), r, arm, (0, engine_1.mix)(ground, (0, engine_1.dye)(palette, 'moon-ink'), exports.MARK_INK.bracket), ground);
}
/** Four dotted corners of a square of half-side `r` round (cx, cy), each arm `arm` cells, every other cell lit; a dark edge on bright ground. */
function corners(pixels, w, h, cx, cy, r, arm, ink, ground) {
    const cells = new Set();
    const put = (x, y) => {
        if (x >= 0 && x < w && y >= 0 && y < h)
            cells.add(y * w + x);
    };
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const x0 = cx + sx * r;
        const y0 = cy + sy * r;
        for (let k = 0; k <= arm; k += 2) {
            put(x0 - sx * k, y0);
            put(x0, y0 - sy * k);
        }
    }
    edged(pixels, w, h, cells, ink, ground);
}
/** `cells` set to `ink`, with the cells beside them (not one of them) set to `ground` where either is bright. */
function edged(pixels, w, h, cells, ink, ground) {
    for (const c of cells) {
        const x = c % w;
        const y = (c - x) / w;
        for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
            if (nx >= 0 && nx < w && ny >= 0 && ny < h && !cells.has(ny * w + nx) && (brightness(pixels[ny * w + nx]) >= exports.BRIGHT || brightness(pixels[c]) >= exports.BRIGHT))
                pixels[ny * w + nx] = ground;
        }
    }
    for (const c of cells)
        pixels[c] = ink;
}
/**
 * Where HOME's word starts (its top-left cell), beside its outer ring and level with its dot: on the right, or on the left
 * where the right has no room; null while HOME is off the screen.
 */
function homeWordAt(state, env) {
    if (homeEdge(state, env) !== null)
        return null;
    const home = (0, sim_1.homeDotOf)(state.cycle);
    const p = (0, sim_1.dotAt)(state, home, env);
    const out = Math.round(ringRadius(state, home, exports.RING.home) + exports.RING.apart + exports.HOME_WORD.gap + 1);
    const wide = (0, map_words_1.wordWidth)(exports.HOME_WORD.text);
    const right = Math.round(p.x) + out;
    const x = right + wide <= env.w ? right : Math.round(p.x) - out - wide;
    return { x, y: Math.round(p.y - map_words_1.LETTER.h / 2) };
}
