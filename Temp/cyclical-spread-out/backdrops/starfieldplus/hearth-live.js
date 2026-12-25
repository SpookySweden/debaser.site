"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.lensShare = exports.PRACTISED = exports.hearthSeen = exports.forgetHearth = exports.LIFTED = exports.bodyLeft = exports.BODY_GONE = exports.ARRIVES = exports.HANDS = void 0;
exports.hearthSteps = hearthSteps;
exports.hearthAhead = hearthAhead;
exports.outsideNow = outsideNow;
exports.arriving = arriving;
exports.practiseWay = practiseWay;
exports.hearthNow = hearthNow;
exports.drawLens = drawLens;
exports.nothingIn = nothingIn;
/**
 * HEARTH on the page (docs/lanes/hearth/BRIEF.md): how much of a galaxy is drawn as a galaxy from here (`hearthNow`), which maps it has by now, and the drawing itself
 * (`drawHearth`), called by `draw-behind.ts` beside today's body. The sums are in `hearth.ts`, the maps in `../cyclical/hearth-map.ts`, the gas in a helper (`hearth-helper.ts`).
 *
 * THE HAND-OVER. The disc is one flat sheet, true only from outside: whole while one looks down on it steeply enough and its nearest gas is far enough off; nearer or flatter than
 * that today's body, which has depth, comes in its place, evenly, dot by dot; and while both are there the body's grains wear the disc's own colours.
 * THE GAS ARRIVES. In the first picture the maps are the smooth ones; when the gas has run, each place of the disc goes over to its own in its own time, all within two seconds: both
 * maps are dressed for the slant, and in every picture each place wears its share of the two (its numbers mixed instead, a birth among them would leap out in three steps).
 */
const engine_1 = require("../engine");
const hearth_map_1 = require("../cyclical/hearth-map");
const hearth_helper_1 = require("./hearth-helper");
const hearth_1 = require("./hearth");
const hearth_ways_1 = require("./hearth-ways");
const looking_1 = require("../seeing/looking");
const glow_1 = require("../cyclical/glow");
const hearth_dots_1 = require("./hearth-dots");
/**
 * How steeply one looks down, in degrees, and how far off the nearest gas is, in radii (`ball`: a giant's middle): gone at the first, whole at the second. (OMEGA's own road out of a spiral looks down at 13 to 27
 * degrees, `Temp/hearth/angles.cjs`: 14 for whole, as first thought, would never have been whole on some.)
 */
exports.HANDS = { flat: [7, 12], near: [0.2, 1], ball: [0.3, 1.4] };
/** How long the gas takes to arrive (seconds), and how long each place of it. */
exports.ARRIVES = { all: 2, each: 1.4 };
/** A slant is reckoned with in steps of this share, a new dress for each; and the flattest. */
const SLANT_STEP = 1.02;
const FLATTEST = 0.14;
/** Today's body has gone when the disc has this much of the galaxy: to the end, both were drawn. */
exports.BODY_GONE = 0.7;
/** How much of today's body, its grains and what shines among them, is still there. */
const bodyLeft = (by) => Math.max(0, 1 - coming(by) / exports.BODY_GONE);
exports.bodyLeft = bodyLeft;
/** How far the disc has come, and today's body gone: from the clouds' leaving on. */
const coming = (by) => Math.max(0, (by - hearth_1.CLOUDS_GONE) / (1 - hearth_1.CLOUDS_GONE));
/**
 * The disc's own share meanwhile: a fifth of it quickly, as the light the clouds had goes with them, then slowly, then the rest; so that no roll of the wheel changes the light by much (evenly, one changed it by 6.1 in
 * 100). None while there are many clouds, all at 1.
 */
const discShare = (by, from, first) => (by >= 1 ? 1 : by <= from ? 0 : first * (1 - Math.exp((from - by) / 0.04)) + (1 - first) * coming(by) ** 2);
/** A spiral's begins as the last of its clouds go, a dwarf's when they have gone. (By the page as it is, with its nebulae: `Temp/hearth/browser-live.cjs`, 2026-12-24.) */
const DISC_FROM = 0.1;
/** How many of the clouds' dots are still there: slowly fewer at first. */
const cloudsLeft = (by) => (by >= hearth_1.CLOUDS_GONE ? 0 : 1 - (by / hearth_1.CLOUDS_GONE) ** 1.5);
/** How much brighter a spiral's own grains are as the dust before them lifts: most when it has just gone, no more once the disc is there (else that was a dip in the light, of up to 6 in 100). */
exports.LIFTED = { most: 0.2, at: 0.12, until: 0.22 };
const lifted = (by) => 1 + exports.LIFTED.most * Math.max(0, Math.min(by / exports.LIFTED.at, (exports.LIFTED.until - by) / (exports.LIFTED.until - exports.LIFTED.at)));
/** So many of its own suns are single points on a disc. */
const POINTS = 700;
/** By the galaxy: kept with it, for whoever looks at it again. */
const LOOKS = new Map();
const KEPT = 10;
function lookOf(kind, seed) {
    let look = LOOKS.get(seed);
    if (look !== undefined && look.kind === kind) {
        LOOKS.delete(seed);
        LOOKS.set(seed, look);
        return look;
    }
    look = { kind, seed, map: null, gas: null, lit: null, from: Number.NaN, was: null, comes: null, dress: null, worn: '', next: null, spare: null, heart: null, inks: null, inked: '', way: 'natural', ways: null, olds: null, lumps: null, points: null, tints: null, few: null, dots: null, suns: null, sown: new WeakMap(), turn: null, mid: null, mist: null, last: 0, readying: null, readyFor: null };
    LOOKS.set(seed, look);
    if (LOOKS.size > KEPT)
        LOOKS.delete(LOOKS.keys().next().value);
    return look;
}
/** Forgets every galaxy's look (the checks). */
const forgetHearth = () => LOOKS.clear();
exports.forgetHearth = forgetHearth;
/** What a galaxy's first picture from outside needs, made with it, a piece at a time (`galaxies.ts`): so none of it falls into one picture. */
function* hearthSteps(kind, seed, made) {
    if (!hearth_1.HEARTH.on)
        return;
    if (kind !== 'dwarf')
        (0, hearth_1.readyHeart)(kind === 'giant' ? 'giant' : 'disc');
    yield* (0, hearth_ways_1.readyWays)();
    yield;
    if (kind === 'giant')
        return;
    const { radius, grains } = made.portrait;
    const smooth = kind === 'dwarf' ? yield* (0, hearth_map_1.dwarfSteps)(seed, radius, grains) : yield* (0, hearth_map_1.coarseSteps)(kind, seed);
    yield;
    const look = lookOf(kind, seed);
    look.map ?? (look.map = (0, hearth_map_1.withSuns)(smooth, (0, hearth_map_1.unitOf)(kind, radius), made.systems));
    waitsNow();
    (0, hearth_1.leavesNow)();
    yield;
    look.points ?? (look.points = pointsOf(grains, (0, hearth_map_1.unitOf)(kind, radius)));
    if (!glow_1.GLOW.on)
        return;
    yield;
    look.dots ?? (look.dots = (0, hearth_dots_1.dotsOf)(grains, (0, hearth_map_1.unitOf)(kind, radius)));
}
/** Spiral `seed` is being made ahead: its gas may run. */
function hearthAhead(kind, seed) {
    if (!hearth_1.HEARTH.on || kind !== 'spiral')
        return;
    const look = lookOf(kind, seed);
    if (look.gas === null && !(0, hearth_helper_1.gasAsked)(seed))
        (0, hearth_helper_1.askGas)(seed, (map) => void (look.gas = map));
}
const over = ([a, b], v) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
/** (By how many times as far: each roll of the wheel is as great a step.) */
const LOG_NEAR = [Math.log(exports.HANDS.near[0]), Math.log(exports.HANDS.near[1])];
const LOG_BALL = [Math.log(exports.HANDS.ball[0]), Math.log(exports.HANDS.ball[1])];
const evenly = ([a, b], v) => Math.max(0, Math.min(1, (v - a) / (b - a)));
/** How much of the galaxy is drawn as a galaxy, from where `camera` stands (0 to 1): by how steeply one looks down on it, and how far off its nearest gas is. */
function outsideNow(kind, camera, unit) {
    const [rho, high] = [Math.hypot(camera.x, camera.z) / unit, Math.abs(camera.y) / unit];
    const far = Math.hypot(rho, high);
    if (kind === 'giant')
        return evenly(LOG_BALL, Math.log(Math.max(1e-6, far)));
    const near = Math.hypot(Math.max(0, rho - 1), high);
    return evenly(LOG_NEAR, Math.log(Math.max(1e-6, near))) * over(exports.HANDS.flat, (Math.asin(high / Math.max(1e-6, far)) * 180) / Math.PI);
}
/** How long each place of the maps waits before its gas arrives, 0 to 1: by lumps some ten places wide, so that it comes in patches and not as a curtain. */
let waits = null;
function waitsNow() {
    if (waits !== null)
        return waits;
    waits = new Float32Array(hearth_1.SIDE * hearth_1.SIDE);
    const at = (x, y) => ((Math.imul(Math.imul(x + 37, 374761393) ^ Math.imul(y + 91, 668265263), 1274126177) >>> 8) & 0xffff) / 65535;
    for (let y = 0; y < hearth_1.SIDE; y += 1)
        for (let x = 0; x < hearth_1.SIDE; x += 1) {
            const [u, v] = [x / 10, y / 10];
            const [X, Y] = [Math.floor(u), Math.floor(v)];
            const [p, q] = [u - X, v - Y].map((t) => t * t * (3 - 2 * t));
            waits[y * hearth_1.SIDE + x] = (at(X, Y) * (1 - p) + at(X + 1, Y) * p) * (1 - q) + (at(X, Y + 1) * (1 - p) + at(X + 1, Y + 1) * p) * q;
        }
    return waits;
}
/** The dress `since` seconds after the gas began to arrive, place by place, into `out`. */
function arriving(was, comes, since, out) {
    const wait = waitsNow();
    const [a, b, c] = [was.cells, comes.cells, out.cells];
    const late = (exports.ARRIVES.all - exports.ARRIVES.each) / Math.max(1e-6, exports.ARRIVES.each);
    const now = since / Math.max(1e-6, exports.ARRIVES.each);
    for (let i = 0; i < c.length; i += 1) {
        const t = now - wait[i] * late;
        const k = t <= 0 ? 0 : t >= 1 ? 256 : (t * 256) | 0;
        const [p, q] = [a[i], b[i]];
        c[i] = ((((p & 0xff00ff) * (256 - k) + (q & 0xff00ff) * k) >>> 8) & 0xff00ff) | ((((p >>> 8) & 0xff00ff) * (256 - k) + ((q >>> 8) & 0xff00ff) * k) & 0xff00ff00);
    }
}
/** What the last picture had of a galaxy seen whole: how much, and whether the way asked for is still being made (then the picture before it stands: `../seeing/passage.ts`). */
exports.hearthSeen = { by: 0, waits: false };
/** So many rows of a new dress a picture: a quarter of it, a millisecond. */
const ROWS = hearth_1.SIDE / 4;
/** Goes on with a dress; whether it is done. */
function sewn(job, rows) {
    const { map, slant, inks, left } = job.of;
    const to = Math.min(hearth_1.SIDE, job.rows + rows);
    if (job.of.in === null)
        (0, hearth_1.dress)(map, hearth_1.SIDE, slant, inks, left, job.dress, job.rows, to);
    else
        (0, hearth_ways_1.dressIn)(job.of.in.way, map, hearth_1.SIDE, slant, job.of.in.inks, left, job.of.in.middle, job.dress, job.rows, to);
    // (DOTS AND GLOW: its dots are sown in the picture after its last rows, so that no picture has both to make.)
    const done = to === hearth_1.SIDE && (left.glow === undefined || job.rows === hearth_1.SIDE || rows === hearth_1.SIDE);
    job.rows = to;
    return done;
}
/** DOTS AND GLOW: its suns are dots where one sees them, in NATURAL and in what is left of them. */
const dotted = (way) => way === 'natural' || way === 'left';
/** How far a galaxy's gas, dust and glow may go in a picture: they are slow (minutes), but the meetings may come to be known while one looks, and then it goes there evenly, in seconds. */
const MIST_STEP = 0.0015;
/** The law's gas, as the cold gas shows it: whole while over five parts in eight are left. */
const COLD = 1.6;
/** Its gas, dust and glow brought on by a picture; (`at once`: there is no picture before this one). */
function misted(look, law, atOnce) {
    if (law === null) {
        look.mist = null;
        return;
    }
    const { mist } = look;
    const on = (was, to) => (atOnce ? to : was + Math.max(-MIST_STEP, Math.min(MIST_STEP, to - was)));
    if (mist === null)
        look.mist = { gas: law.gas, dust: law.dust, glow: law.glow };
    else
        [mist.gas, mist.dust, mist.glow] = [on(mist.gas, law.gas), on(mist.dust, law.dust), on(mist.glow, law.glow)];
}
const fiftieth = (v) => Math.round(v * 50) / 50;
/** So many pictures: fewer than the next dress takes to make, for it is made in the last one's place. (At once, a dot behind thick dust leapt by a seventh.) */
const TURNS = 4;
/** How much of everything a dress is made with, in steps of a fiftieth. (With a glow the young suns go by half steps: it takes from them too, and where both fell at once a birth leapt by a tenth.) */
function leftNow({ mist }, ask) {
    const young = fiftieth(ask.young);
    return mist === null ? { gas: fiftieth(ask.gas), young } : { gas: fiftieth(Math.min(1, COLD * mist.gas)), young: Math.round(ask.young * 100) / 100, dust: fiftieth(mist.dust), glow: fiftieth(mist.glow) };
}
/** A galaxy's maps by every fourth place, and a dress for them. */
const FEW = hearth_1.SIDE / 4;
const FULL = [(0, hearth_1.newDress)(FEW), (0, hearth_1.newDress)(FEW)];
function fewer(map) {
    const out = new Float32Array(FEW * FEW * hearth_1.MAPS);
    for (let y = 0; y < FEW; y += 1)
        for (let x = 0; x < FEW; x += 1)
            for (let q = 0; q < hearth_1.MAPS; q += 1)
                out[(y * FEW + x) * hearth_1.MAPS + q] = map[((y * 4 + 2) * hearth_1.SIDE + x * 4 + 2) * hearth_1.MAPS + q];
    return out;
}
/** How much light a heart sends, seen from a slant, as `lightOf` counts a disc's. */
function heartOn({ a, reach, flat }, slant) {
    const many = a.length / 3;
    let s = 0;
    // (Its place in the table is the root of how near a line of sight passes.)
    for (let i = 0; i < many; i += 1)
        s += (0.3 * a[i * 3] + 0.5 * a[i * 3 + 1] + 0.2 * a[i * 3 + 2]) * ((i + 1) ** 4 - i ** 4);
    const down = 1 / (slant * slant);
    return s * Math.PI * (reach / many ** 2) ** 2 * Math.sqrt(down + (1 - down) / (flat * flat));
}
/** What its dots wear with a dress (made with it, before it is worn). */
function sown(look, d, of, age, portrait, unit, palette) {
    if (of.left.glow === undefined || !(of.in === null || dotted(of.in.way)))
        return;
    look.dots ?? (look.dots = (0, hearth_dots_1.dotsOf)(portrait.grains, unit));
    look.suns ?? (look.suns = of.in === null ? (0, hearth_dots_1.sunInks)(palette) : (0, hearth_dots_1.leftInks)(of.in.inks.left));
    let own = look.sown.get(d);
    if (own === undefined)
        look.sown.set(d, (own = (0, hearth_dots_1.newSown)(look.dots.n)));
    (0, hearth_dots_1.sow)(look.dots, d, hearth_1.BOX, look.suns, age, of.left.glow, look.kind === 'dwarf', own);
    // (What the glow loses as it goes, by every fourth place of the maps: the same dress with all of it, and with less; and the heart's. By a dress's own step of the glow it would jump with each new dress.)
    if (look.few?.of !== of.map)
        look.few = { of: of.map, map: fewer(of.map) };
    const less = Math.min(0.8, of.left.glow);
    const [whole, dim] = [1, less].map((glow, k) => {
        const left = { ...of.left, glow };
        const small = look.few.map;
        return (0, hearth_dots_1.lightOf)(of.in === null ? (0, hearth_1.dress)(small, FEW, of.slant, of.inks, left, FULL[k]) : (0, hearth_ways_1.dressIn)(of.in.way, small, FEW, of.slant, of.in.inks, left, of.in.middle, FULL[k]), hearth_1.BOX, of.slant);
    });
    own.lost = Math.max(0, whole - dim) / (1 - less);
    if (of.in !== null || look.kind !== 'spiral')
        return;
    const [all, some] = [1, HEART_KEEPS].map((much) => heartOn((0, hearth_1.heartTable)(of.inks, 'disc', much), of.slant));
    own.lost += Math.max(0, all - some);
}
/** DOTS AND GLOW: a spiral's heart keeps so much of its light whatever it has lost: it is a crowd of suns. */
const HEART_KEEPS = 0.35;
/** Its inks and the light in its middle, for its age and the way it is seen in. */
function inked(look, wants, age, gas, much, ask, glow = 1) {
    if (look.inks !== null && look.inked === wants)
        return;
    look.inked = wants;
    look.inks = (0, hearth_1.inksAt)((name) => (0, engine_1.dye)(ask.palette, name), age, look.kind === 'dwarf');
    if (look.way === 'natural') {
        look.ways = null;
        look.heart = look.kind === 'dwarf' ? null : (0, hearth_1.heartTable)(look.inks, look.kind === 'giant' ? 'giant' : 'disc', look.kind === 'giant' ? 1 : HEART_KEEPS + (1 - HEART_KEEPS) * glow);
    }
    else {
        look.ways = (0, hearth_ways_1.wayInks)((name) => (0, engine_1.dye)(ask.palette, name));
        look.heart = (0, hearth_ways_1.heartIn)(look.way, look.kind, look.ways, much, gas);
    }
}
/** The maps, the dress and the heart brought up to this picture. */
function readied(look, camera, clock, unit, state, portrait, ask) {
    misted(look, ask.mist ?? null, ask.still || look.last === 0);
    if (look.turn !== null && (ask.still || look.last === 0 || (look.turn.gone += 1) >= TURNS))
        look.turn = null;
    const left = leftNow(look, ask);
    const { gas, young, dust, glow } = left;
    const age = fiftieth(ask.age);
    const way = ask.way ?? 'natural';
    if (look.way !== way) {
        look.way = way;
        look.spare ?? (look.spare = look.next?.dress ?? null);
        look.next = look.tints = look.suns = null;
        // (Gas on its way in is simply there: the picture goes over to another light just then.)
        if (look.was !== null)
            look.map = look.lit;
        look.was = look.comes = null;
        look.from = Number.NaN;
    }
    // (`gas` counts for the light at the great hole, in the ways that show it.)
    const wants = way === 'natural' ? (glow === undefined ? `${age}` : `${age}|${glow}`) : `${age}|${way}|${gas}`;
    if (look.kind === 'giant')
        inked(look, wants, age, gas, 1, ask, glow);
    if (look.kind === 'giant')
        return;
    if (look.kind === 'spiral' && look.gas === null)
        hearthAhead(look.kind, look.seed);
    // (The gas's maps, with the suns' light in them; as they came they are not needed any more.)
    if (look.gas !== null && look.lit === null)
        look.gas = look.lit = (0, hearth_map_1.withSuns)(look.gas, unit, state.systems);
    look.map ?? (look.map = look.lit ?? (0, hearth_map_1.withSuns)(look.kind === 'dwarf' ? (0, hearth_map_1.dwarfMap)(look.seed, portrait.radius, portrait.grains) : (0, hearth_map_1.coarseMap)(look.kind, look.seed), unit, state.systems));
    if (way !== 'natural' && look.olds?.of !== look.map) {
        const much = (0, hearth_ways_1.heartOf)(look.map);
        look.olds = { of: look.map, much, middle: (0, hearth_ways_1.middleOf)(look.kind === 'dwarf' ? 0 : much) };
    }
    inked(look, wants, age, gas, look.olds?.much ?? 1, ask, glow);
    // (Ready before anybody looked, or while they looked away, the gas is simply there; motion off, only so.)
    if (look.lit !== null && look.map !== look.lit && (look.last === 0 || (ask.still && look.comes !== null))) {
        look.map = look.lit;
        look.was = look.comes = null;
        look.from = Number.NaN;
    }
    // (In steps, the same whichever way one came: so rolled out and in again every dot is what it was.)
    const step = Math.round(-Math.log(Math.max(FLATTEST, Math.abs(camera.y) / Math.max(1e-6, Math.hypot(camera.x, camera.y, camera.z)))) / Math.log(SLANT_STEP));
    const fit = (map) => ({ name: `${step}|${age}|${gas}|${young}${glow === undefined ? '' : `|${dust}|${glow}`}|${map === look.lit}|${way}`, map, slant: SLANT_STEP ** step, inks: look.inks, left, in: way === 'natural' ? null : { way, inks: look.ways, middle: look.olds?.middle ?? null } });
    const wears = look.worn.endsWith(`|${way}`);
    // The gas arrives: its own dress is made, then each place goes over to it. (The slant stands meanwhile, two seconds at most.)
    if (look.lit !== null && look.map !== look.lit && !ask.still && look.dress !== null && wears) {
        look.comes ?? (look.comes = { dress: (0, hearth_1.newDress)(hearth_1.SIDE), of: fit(look.lit), rows: 0 });
        if (Number.isNaN(look.from)) {
            if (!sewn(look.comes, ROWS))
                return;
            sown(look, look.comes.dress, look.comes.of, age, portrait, unit, ask.palette);
            look.next = null;
            look.was = look.dress;
            look.dress = look.spare ?? (0, hearth_1.newDress)(hearth_1.SIDE);
            if (look.dots !== null && look.sown.get(look.was) !== undefined && look.sown.get(look.dress) === undefined)
                look.sown.set(look.dress, (0, hearth_dots_1.newSown)(look.dots.n));
            look.spare = null;
            look.from = clock;
        }
        const since = clock - look.from;
        if (since >= 0 && since < exports.ARRIVES.all) {
            arriving(look.was, look.comes.dress, since, look.dress);
            const [a, b, mid] = [look.was, look.comes.dress, look.dress].map((d) => look.sown.get(d));
            if (a !== undefined && b !== undefined && mid !== undefined)
                (0, hearth_dots_1.sownBetween)(a, b, since / exports.ARRIVES.all, mid);
            return;
        }
        look.map = look.lit;
        [look.spare, look.dress, look.worn] = [look.was, look.comes.dress, look.comes.of.name];
        look.was = look.comes = look.tints = null;
        look.from = Number.NaN;
    }
    const now = fit(look.map);
    if (look.dress === null || ask.still || (look.last === 0 && !wears)) {
        if (look.dress !== null && look.worn === now.name)
            return;
        const job = { dress: look.dress ?? (0, hearth_1.newDress)(hearth_1.SIDE), of: now, rows: 0 };
        sewn(job, hearth_1.SIDE);
        sown(look, job.dress, now, age, portrait, unit, ask.palette);
        look.dress = job.dress;
        look.worn = now.name;
        look.next = null;
        return;
    }
    // Another slant, or older: the next dress is made over some pictures, and worn when it is whole.
    if (look.next === null) {
        if (look.worn === now.name)
            return;
        look.next = { dress: look.spare ?? (0, hearth_1.newDress)(hearth_1.SIDE), of: now, rows: 0 };
        look.spare = null;
    }
    if (!sewn(look.next, ROWS)) {
        exports.hearthSeen.waits = !wears;
        return;
    }
    sown(look, look.next.dress, look.next.of, age, portrait, unit, ask.palette);
    const from = wears ? look.sown.get(look.dress) : undefined;
    look.turn = from === undefined ? null : { from, gone: 1 };
    [look.spare, look.dress, look.worn, look.next] = [look.dress, look.next.dress, look.next.of.name, null];
}
/** A sun's ink by its heat, from the coolest. */
const HEATS = ['light-red', 'tangerine', 'vellum', 'white', 'light-blue'];
/** The brightest of its grains that show from far outside, spread as they lie: the single suns on top. */
function pointsOf(grains, unit) {
    const { far, light, heat } = grains;
    const by = [];
    for (let n = 0; n < grains.n; n += 1)
        if (far === undefined || far[n] > 0)
            by.push(n);
    // (Their own order among equals is a seeded shuffle.)
    const first = [];
    for (let l = 255; l >= 0 && first.length < POINTS; l -= 1)
        for (const n of by)
            if (light[n] === l && first.length < POINTS)
                first.push(n);
    return first.map((n) => {
        const luck = ((Math.imul(n + 5, 0x9e3779b1) >>> 16) & 255) / 255;
        return { x: grains.x[n] / unit, y: grains.y[n] / unit, z: grains.z[n] / unit, heat: heat[n] / 255, much: 0.32 + 0.6 * luck ** 3 };
    });
}
/** A place of the dress (its four bytes), or nothing outside it. */
const placeOf = (d, x, z) => {
    const [u, v] = [Math.round((x / hearth_1.BOX + 0.5) * d.n - 0.5), Math.round((z / hearth_1.BOX + 0.5) * d.n - 0.5)];
    return u < 0 || v < 0 || u >= d.n || v >= d.n ? 0xff000000 : d.cells[v * d.n + u];
};
/** How bright a place of the dress is. */
function lightAt(d, x, z) {
    const c = d === null ? 0 : placeOf(d, x, z);
    return Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255);
}
function drawPoints(pixels, w, h, camera, unit, look, by, ground, palette) {
    const [ox, oy, oz] = [camera.x / unit, camera.y / unit, camera.z / unit];
    const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
    // (From very far they would cover it: as many as its size on the screen has room for.)
    const wide = focal / Math.max(1e-6, Math.hypot(ox, oy, oz));
    const points = look.points;
    const dwarf = look.kind === 'dwarf';
    // (GASES' filters let little of a sun by; in HEAT the old ones are one light, and the single suns stand back in it.)
    const { way } = look;
    const other = way === 'gases' || way === 'heat' ? (0, looking_1.starInks)(way, palette, new Uint32Array(HEATS.length)) : null;
    const scale = other === null ? HEATS.map((name) => (0, engine_1.dye)(palette, name)) : [...other].reverse();
    const share = way === 'natural' ? 1 : 0.5;
    const many = Math.min(points.length, Math.round(wide * wide * 0.06));
    for (let n = 0; n < many; n += 1) {
        const p = points[n];
        const [x, y, z] = [p.x - ox, p.y - oy, p.z - oz];
        const depth = x * fx + y * fy + z * fz;
        if (depth < 0.01)
            continue;
        const X = Math.floor(w / 2 + ((x * rx + y * ry + z * rz) * focal) / depth);
        const Y = Math.floor(h / 2 - ((x * ux + y * uy + z * uz) * focal) / depth);
        if (X < 0 || Y < 0 || X >= w || Y >= h)
            continue;
        // (Behind the gas it is dimmed by it; before it, hardly.)
        const comes = look.dress === null ? 1 : Math.max(0, ((placeOf(look.dress, p.x, p.z) >>> 24) / 255 - 0.5) * 2);
        // (A dwarf thins out: so do its suns.)
        const lit = dwarf ? Math.min(1, lightAt(look.dress, p.x, p.z) / 40) : 1;
        const much = share * lit * by * p.much * (p.y * oy > 0 ? 0.5 + 0.5 * comes : comes);
        const i = Y * w + X;
        const under = pixels[i] === 0 ? ground : pixels[i];
        const hot = p.heat * (scale.length - 1);
        const c = Math.min(scale.length - 2, Math.floor(hot));
        const laid = (0, engine_1.mix)(under, (0, engine_1.mix)(scale[c], scale[c + 1], hot - c), much);
        // (The brighter of the two in each channel: a sun never darkens the light it stands before.)
        pixels[i] = (0, engine_1.pixel)(Math.max(under & 255, laid & 255), Math.max((under >>> 8) & 255, (laid >>> 8) & 255), Math.max((under >>> 16) & 255, (laid >>> 16) & 255));
    }
}
/** Its single suns: as many as its glow leaves (DOTS AND GLOW), or the few of them HEARTH had. */
function drawSuns(pixels, w, h, camera, unit, look, by, ground, palette) {
    const own = look.dress === null || look.mist === null || look.dots === null || !dotted(look.way) ? undefined : look.sown.get(look.dress);
    if (own === undefined)
        drawPoints(pixels, w, h, camera, unit, look, by, ground, palette);
    else {
        let now = own;
        if (look.turn !== null)
            (0, hearth_dots_1.sownBetween)(look.turn.from, own, look.turn.gone / TURNS, (now = look.mid ?? (look.mid = (0, hearth_dots_1.newSown)(own.ink.length))));
        (0, hearth_dots_1.drawDots)(pixels, w, h, camera, unit, look.dots, now, look.mist.glow, by, ground);
    }
}
/** The grains' inks while both are there: the disc's own where each stands (their colours hardly go by the slant: once for the maps it has). */
function tintsOf(look, grains, unit) {
    const d = look.dress;
    if (d === null)
        return null;
    if (look.tints !== null && look.tints.length === grains.n)
        return look.tints;
    return (look.tints = tinted(look, d, grains, unit, new Uint32Array(grains.n), 0, grains.n));
}
/** Those of the grains `from` to `to`, into `out`. */
function tinted(look, d, grains, unit, out, from, to) {
    const middle = look.way === 'heat' ? look.ways?.suns : look.way === 'gases' ? look.ways?.grey : undefined;
    const heart = middle !== undefined ? (0, engine_1.pixel)(255 * middle[0], 255 * middle[1], 255 * middle[2]) : look.inks === null ? 0 : (0, engine_1.pixel)(255 * look.inks.amber[0], 255 * look.inks.amber[1], 255 * look.inks.amber[2]);
    for (let n = from; n < to; n += 1) {
        const c = placeOf(d, grains.x[n] / unit, grains.z[n] / unit);
        const [r, g, b] = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
        const top = Math.max(r, g, b);
        const near = look.kind === 'spiral' ? Math.max(0, 1 - Math.hypot(grains.x[n], grains.z[n]) / (0.3 * unit)) : 0;
        const own = top < 6 ? (0, engine_1.pixel)(120, 90, 150) : (0, engine_1.pixel)((r * 255) / top, (g * 255) / top, (b * 255) / top);
        out[n] = near > 0 ? (0, engine_1.mix)(own, heart, Math.min(1, near * 1.6)) : own;
    }
    return out;
}
/** A sheet to practise on, and a look at a disc from outside it; and for how many pictures. */
const PRACTICE = { w: 96, h: 54, times: 24, done: 0 };
/**
 * WHAT ITS FIRST PICTURE NEEDS, a piece a picture while one is still among its arms: the suns' light in its maps, its inks, its grains' colours; and once for the page the drawing itself, practised on a small sheet
 * nobody sees, for code is slow the first time it is gone through. (Without it that picture took 50 ms on the gaming PC: a hitch one saw, on the way out of every first galaxy.) Its own first dress is
 * still made in it, for the slant it has there: so whatever was ready, the same is drawn.
 */
function* readying(look, state, portrait, unit, ask) {
    if (look.gas !== null && look.lit === null) {
        look.gas = look.lit = (0, hearth_map_1.withSuns)(look.gas, unit, state.systems);
        yield;
    }
    const map = look.lit ?? look.map;
    if (map === null)
        return;
    const age = fiftieth(ask.age);
    misted(look, ask.mist ?? null, true);
    const left = leftNow(look, ask);
    inked(look, left.glow === undefined ? `${age}` : `${age}|${left.glow}`, age, ask.gas, 1, ask, left.glow);
    const inks = look.inks;
    yield;
    look.points ?? (look.points = pointsOf(portrait.grains, unit));
    yield;
    if (look.mist !== null) {
        look.dots ?? (look.dots = (0, hearth_dots_1.dotsOf)(portrait.grains, unit));
        yield;
    }
    // (Seen at ten degrees, as it will be: a grain's colour hardly goes by the slant.)
    const like = look.spare ?? (0, hearth_1.newDress)(hearth_1.SIDE);
    look.spare = null;
    for (let row = 0; row < hearth_1.SIDE; row += ROWS / 2) {
        (0, hearth_1.dress)(map, hearth_1.SIDE, 5.76, inks, look.mist === null ? { gas: ask.gas, young: ask.young } : left, like, row, row + ROWS / 2);
        yield;
    }
    sown(look, like, { map, slant: 5.76, inks, left, in: null }, age, portrait, unit, ask.palette);
    const { grains } = portrait;
    const tints = new Uint32Array(grains.n);
    for (let from = 0; from < grains.n; from += 3000) {
        tinted(look, like, grains, unit, tints, from, Math.min(grains.n, from + 3000));
        yield;
    }
    look.tints = tints;
    const { w, h, times } = PRACTICE;
    const [sheet, bare] = [new Uint32Array(w * h), new Uint32Array(w * h)];
    const [down, level] = [Math.sin(0.35), Math.cos(0.35)];
    const from = { x: 0, y: 2 * down, z: -2 * level, yaw: 0, pitch: -0.35, focal: w * 0.7, fx: 0, fy: -down, fz: level, rx: 1, ry: 0, rz: 0, ux: 0, uy: level, uz: down };
    for (; PRACTICE.done < times; PRACTICE.done += 1) {
        const part = (PRACTICE.done + 1) / (times - 4);
        sheet.fill(0);
        (0, hearth_1.drawDisc)(sheet, w, h, from, 1, like, look.heart, Math.min(1, part), ask.ground);
        drawSuns(sheet, w, h, from, 1, { ...look, dress: like }, Math.min(1, part), ask.ground, ask.palette);
        (0, hearth_1.putBack)(sheet, bare, w, 1 - Math.min(1, part));
        yield;
    }
    look.spare = like;
}
/** The ways of seeing a galaxy whole that are practised, and a made-up galaxy for it: something of all there is in the maps at every place, so that every branch is gone through. */
exports.PRACTISED = ['gases', 'heat', 'left', 'happening', 'goo', 'sealed', 'hot'];
let madeUp = null;
/**
 * ONE WAY OF SEEING, PRACTISED on a small sheet nobody sees, a piece at a time (`ways-ahead.ts` says why, and when). `round`: which time it is.
 */
function* practiseWay(way, palette, round) {
    if (madeUp === null) {
        yield* (0, hearth_ways_1.readyWays)();
        const map = new Float32Array(hearth_1.SIDE * hearth_1.SIDE * hearth_1.MAPS);
        for (let i = 0; i < map.length; i += 1)
            map[i] = ((Math.imul(i + 1, 0x9e3779b1) >>> 20) / 4096) * 3;
        yield;
        madeUp = { map, dress: (0, hearth_1.newDress)(hearth_1.SIDE), middle: (0, hearth_ways_1.middleOf)(1), lumps: (0, hearth_ways_1.lumpsOf)(1) };
        yield;
    }
    const { map, dress: like, middle, lumps } = madeUp;
    const inks = (0, hearth_ways_1.wayInks)((name) => (0, engine_1.dye)(palette, name));
    const own = (0, hearth_1.inksAt)((name) => (0, engine_1.dye)(palette, name), 0.3, false);
    yield;
    // (With as many numbers in `left` as the page hands over, or the browser would learn it anew.)
    const left = glow_1.GLOW.on ? { gas: 1, young: 1, dust: 0.5, glow: 0.5 } : { gas: 1, young: 1 };
    const job = { dress: like, of: { name: '', map, slant: 1.5, inks: own, left, in: { way, inks, middle } }, rows: 0 };
    for (let k = 0; k < 6; k += 1) {
        sewn(job, hearth_1.SIDE / 32);
        yield;
    }
    const heart = (0, hearth_ways_1.heartIn)(way, round % 2 === 0 ? 'spiral' : 'giant', inks, 1, 1);
    yield;
    const { w, h } = PRACTICE;
    const sheet = new Uint32Array(w * h);
    const [down, level] = [Math.sin(0.35), Math.cos(0.35)];
    const from = { x: 0, y: 2 * down, z: -2 * level, yaw: 0, pitch: -0.35, focal: w * 0.7, fx: 0, fy: -down, fz: level, rx: 1, ry: 0, rz: 0, ux: 0, uy: level, uz: down };
    if (way === 'goo' || way === 'hot') {
        const round1 = (0, hearth_ways_1.roundIn)(way, inks, 0);
        yield;
        for (let k = 0; k < 4; k += 1)
            (0, hearth_ways_1.drawRound)(sheet, w, h, from, 1, round1, way === 'goo' ? lumps : []);
        yield;
    }
    (0, hearth_1.drawDisc)(sheet, w, h, from, 1, like, heart, 1, 0);
    if (way === 'sealed')
        (0, hearth_ways_1.drawSealed)(sheet, w, h, from, 1, [{ x: 0, y: 0, z: 0, weight: 1, great: true }, { x: 0.3, y: 0, z: 0.2, weight: 0.3, great: false }], [{ x: 0.1, y: 0, z: 0.4, weight: 0, great: false }], inks, 0);
    yield;
}
const NONE = { by: 0, body: 1, shines: 1, clouds: 1, tints: null, draw: () => undefined, last: () => undefined };
/** This picture's: asked before today's body is drawn, `draw` after it, `last` after its jets. */
function hearthNow(state, portrait, camera, pixels, w, h, ask) {
    const field = portrait.field;
    if (!hearth_1.HEARTH.on || field?.kind === undefined)
        return NONE;
    const unit = (0, hearth_map_1.unitOf)(field.kind, portrait.radius);
    // (Never beside a sun one is at, however far out of the disc it stands.)
    const by = over([0, 0.3], ask.wave) * outsideNow(field.kind, camera, unit);
    const kept = LOOKS.get(field.seed);
    if (by <= 0) {
        if (kept !== undefined)
            kept.last = 0;
        else
            hearthAhead(field.kind, field.seed);
        // (Motion off, there is no picture after this one to be ready for. And only NATURAL is made ready: another way of seeing has inks and a middle of its own, and would be left with these.)
        if (kept !== undefined && kept.kind !== 'giant' && !ask.still && (ask.way ?? 'natural') === 'natural' && kept.way === 'natural') {
            const needs = kept.lit ?? kept.gas ?? kept.map;
            if (kept.readying === null && needs !== null && kept.readyFor !== needs)
                kept.readying = readying(kept, state, portrait, unit, ask);
            if (kept.readying?.next().done === true)
                Object.assign(kept, { readying: null, readyFor: kept.lit ?? kept.map });
        }
        return NONE;
    }
    const look = lookOf(field.kind, field.seed);
    readied(look, camera, state.clock, unit, state, portrait, ask);
    look.last = by;
    exports.hearthSeen.by = by;
    if (look.kind === 'giant')
        return { by, body: 1, shines: 1, clouds: cloudsLeft(by), tints: null, draw: () => undefined, last: () => (0, hearth_1.drawDisc)(pixels, w, h, camera, unit, null, look.heart, by, ask.ground) };
    look.points ?? (look.points = pointsOf(portrait.grains, unit));
    const dwarf = look.kind === 'dwarf';
    const share = dwarf ? discShare(by, hearth_1.CLOUDS_GONE, 0.22) : discShare(by, DISC_FROM, 0.17);
    return {
        by,
        body: (0, exports.bodyLeft)(by),
        clouds: cloudsLeft(by),
        shines: dwarf ? 1 : lifted(by),
        tints: by < 1 ? tintsOf(look, portrait.grains, unit) : null,
        last: () => undefined,
        draw() {
            (0, hearth_1.drawDisc)(pixels, w, h, camera, unit, look.dress, look.heart, share, ask.ground);
            if (share > 0)
                drawSuns(pixels, w, h, camera, unit, look, share, ask.ground, ask.palette);
        },
    };
}
/** How much of the galaxy one of the five ways (the key I) draws, from here: as `hearthNow` has it. */
const lensShare = (kind, camera, radius, wave) => over([0, 0.3], wave) * outsideNow(kind, camera, (0, hearth_map_1.unitOf)(kind, radius));
exports.lensShare = lensShare;
const rounds = {};
function roundOf(way, inks, ground, much) {
    const of = `${ground} ${much} ${inks.thin.join()} ${inks.dark[0]}`;
    const kept = rounds[way];
    if (kept?.of === of)
        return kept.round;
    const round = (0, hearth_ways_1.roundIn)(way, inks, ground, much);
    rounds[way] = { of, round };
    return round;
}
/**
 * The galaxy in one of the five ways, whole, on an empty picture (0 where nothing is). `holes`, `shut`: what WHAT IS SEALED marks, in the galaxy's own units. (`by`: how much of it
 * the picture will have: the mixing is `hearth-lens.ts`'s.)
 */
function drawLens(state, portrait, camera, pixels, w, h, ask, by, holes, shut) {
    const field = portrait.field;
    if (field?.kind === undefined)
        return;
    const unit = (0, hearth_map_1.unitOf)(field.kind, portrait.radius);
    const look = lookOf(field.kind, field.seed);
    readied(look, camera, state.clock, unit, state, portrait, ask);
    look.last = by;
    exports.hearthSeen.by = by;
    const inks = look.ways;
    pixels.fill(0);
    // (What is round and wide goes by the galaxy's radius: a dwarf's is a dwarf's.)
    if (ask.way === 'goo')
        (0, hearth_ways_1.drawRound)(pixels, w, h, camera, unit, roundOf('goo', inks, ask.ground, 1), (look.lumps ?? (look.lumps = (0, hearth_ways_1.lumpsOf)(field.seed))));
    // (A round one holds the most of the thin hot gas, a dwarf hardly any.)
    if (ask.way === 'hot')
        (0, hearth_ways_1.drawRound)(pixels, w, h, camera, unit, roundOf('hot', inks, ask.ground, field.kind === 'giant' ? 1.8 : field.kind === 'dwarf' ? 0.35 : 1), []);
    if (look.kind === 'giant') {
        if (look.heart !== null)
            (0, hearth_1.drawDisc)(pixels, w, h, camera, unit, null, look.heart, 1, ask.ground);
    }
    else {
        (0, hearth_1.drawDisc)(pixels, w, h, camera, unit, look.dress, look.heart, 1, ask.ground);
        // (DOTS AND GLOW: what is left of a galaxy is in its suns, so they are dots here too.)
        if (ask.way === 'left' && look.mist !== null)
            drawSuns(pixels, w, h, camera, unit, look, 1, ask.ground, ask.palette);
    }
    if (ask.way === 'sealed')
        (0, hearth_ways_1.drawSealed)(pixels, w, h, camera, unit, holes, shut, inks, ask.ground);
}
/** Whether a way has nothing to show of a galaxy (the words say so). */
function nothingIn(way, kind, gas, young, holes) {
    if (way === 'happening' || way === 'gases')
        return kind === 'giant' || gas * young < 0.03;
    return way === 'sealed' && holes === 0;
}
