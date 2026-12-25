"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.restsNow = exports.mapNow = exports.NAMED = exports.MARKED = exports.BACK = exports.COMES = void 0;
exports.postRoll = postRoll;
exports.postBefore = postBefore;
exports.postAfter = postAfter;
exports.greatSuns = greatSuns;
exports.drawPostMap = drawPostMap;
exports.postSunAt = postSunAt;
exports.postSays = postSays;
/**
 * THE GALAXY'S MAP (docs/lanes/galaxy-map/BRIEF.md): rest at a galaxy, where all of it is in the picture, and its map comes by itself; the first roll puts it out. No key, no mode.
 * What `skeleton.ts` and `chart.ts` have worked out for every galaxy: the heart, its great suns by name, the roads between them along the arms, two arms' names, the part nobody has charted and why, a ruler. What is there and shines, no more.
 * While one rests the view's own slow turn stops, so the map lies on a picture that stands. Its dots are laid into the picture here, worked out once a stand, a little a picture, while one waits; its words go to the page
 * (`../post-names.ts`, `PostNames.tsx`), each at its own thing. A great sun is ringed only if its name has room.
 */
const engine_1 = require("../engine");
const post_names_1 = require("../post-names");
const looking_1 = require("../seeing/looking");
const loose_1 = require("../starfieldplus/loose");
const hearth_1 = require("../starfieldplus/hearth");
const posts_1 = require("../starfieldplus/posts");
const sun_now_1 = require("../starfieldplus/sun-now");
const whereabouts_1 = require("../starfieldplus/whereabouts");
const chart_1 = require("./chart");
const chart_lines_1 = require("./chart-lines");
const hearth_map_1 = require("./hearth-map");
const layout_1 = require("./layout");
const skeleton_1 = require("./skeleton");
/** When it comes (seconds): so long after the view stands still; the great suns and the heart in so long, the rest in so much more; and out. */
exports.COMES = { after: 0.8, suns: 0.4, rest: 0.8, out: 0.15 };
/**
 * How much of the light steps back: of all, in the part nobody has charted (never more than a third), and right beside a road or a great sun, where nothing else is a dot as large and as bright as theirs. (Tried beside it, on a
 * galaxy that is all single suns: roads of brighter, denser dots with nothing stepping back. Those had to outshine the suns to be followed, and were the loudest thing there; this is the calmer.)
 */
exports.BACK = { all: 0.22, dark: 1 / 3, beside: 0.55, edge: 0.25 };
/** A great sun's one ring of dots (cells, in a picture 384 wide; as much larger as the picture is wider), the road's place in its arm (in the dark lane, a little inside the line the suns stand on), a road's dots so far apart, and how far beside it the light steps back. */
exports.MARKED = { ring: 5, wide: 384, lane: 0.075, every: 3, beside: 1.6 };
/** No road is drawn nearer the heart than this (radii): there they all run together, and its name stands there. */
const ROADS_FROM = 0.27;
/** So many great suns are named at most, out of so many asked; and none so near another, or the heart, that its ring would touch theirs (cells, beside the rings). */
exports.NAMED = { most: 5, asked: 16, apart: 7 };
/** The part nobody has charted says so by its dimness first: a few dots round it, and thin hatching. */
const HATCHED = { every: 12, ink: 0.13, edge: 4, edgeInk: 0.6 };
/** Where the ruler lies: the first of these places (shares of the picture) that is bare. */
const RULED = [[0.71, 0.88], [0.74, 0.88], [0.8, 0.88], [0.74, 0.16], [0.08, 0.16]];
/** The foot of the page (pixels) that is the player's: no word there. */
const FOOT = 90;
/** Under this many cells a picture between two steps, the view stands still. */
const STILL = 0.01;
/** While one rests here the view's own slow turn softly stops, from so long on (seconds), and stands from so long: a map is read on a still picture. */
const HOLDS = { from: 0.05, whole: 0.45 };
/** So long (ms) a picture may work at the map while one waits for it. */
const WORK_MS = 1;
const AT = new WeakMap();
const postOf = (galaxy) => {
    let post = AT.get(galaxy);
    if (post === undefined)
        AT.set(galaxy, (post = { last: new Float64Array(6), still: 0, rests: 0, stands: 0, held: false, suns: 0, more: 0, sheet: null }));
    return post;
};
/** What shows of the map now (the checks). */
const mapNow = (galaxy) => {
    const post = AT.get(galaxy);
    return { suns: post?.suns ?? 0, rest: post?.more ?? 0, says: post?.sheet?.done === true ? post.sheet.says : null };
};
exports.mapNow = mapNow;
/** Whether one rests where it comes (the checks). */
const restsNow = (galaxy) => (AT.get(galaxy)?.rests ?? 0) > 0;
exports.restsNow = restsNow;
/** How far off its middle one stands at the post, in the galaxy's own one: one that is round, or no shape at all, is as high as it is wide, and seen whole from farther. */
const middleOf = (kind) => (kind === 'spiral' ? posts_1.POST.at : posts_1.POST.round);
/** How many rolls from the post's middle, outward over nothing. */
function rollsOff(galaxy, kind) {
    const c = (0, whereabouts_1.galaxyCameraOf)(galaxy);
    return Math.log(Math.max(1e-9, Math.hypot(c.x, c.y, c.z)) / (0, hearth_map_1.unitOf)(kind, galaxy.portrait?.radius ?? 1) / middleOf(kind)) / Math.log(posts_1.POST.step);
}
/** Whether there is a post here at all: natural light, a lit galaxy seen from outside, nothing else holding the view. */
function onPost({ galaxy, lit }) {
    const { visit } = galaxy;
    return posts_1.GALAXY_MAP.on && hearth_1.HEARTH.on && lit && looking_1.SEEING.lens === null && (looking_1.SEEING.layer === 'natural' || looking_1.SEEING.layer === 'off') && galaxy.portrait !== null && !galaxy.rushing && visit !== null && visit.planet < 0 && visit.arrive >= 1;
}
/**
 * The galaxy is in the picture: its heart, and so much of its rim. (All of it, as the brief has it, left one spiral in some with no map at any distance: a sun near the rim is kept where it was pointed at, and the far side
 * of its galaxy hangs over the picture's edge however far one rolls out. No word is ever put outside the picture.)
 */
const RIM = 2 / 3;
/** Flatter than this a disc is a line, and nothing on it can be read: the sine of 5 degrees. */
const FLATTEST = 0.087;
function inPicture(galaxy, kind, camera) {
    const r = (0, hearth_map_1.unitOf)(kind, galaxy.portrait?.radius ?? 1);
    // (By how steeply one looks down on it, not by which hand draws it: from beside its heart many a spiral is seen at 5 to 12 degrees, whole and with its arms, where HEARTH's disc is not yet there.)
    const far = Math.hypot(camera.x, camera.y, camera.z);
    if (kind === 'spiral' && (far < posts_1.POST.least * r || Math.abs(camera.y) < FLATTEST * far))
        return false;
    const { w, h } = galaxy;
    const shows = (x, z) => {
        const p = onScreen(camera, x, 0, z, w, h);
        return p !== null && p.x >= 1 && p.y >= 1 && p.x <= w - 1 && p.y <= h - 1;
    };
    let many = 0;
    for (let n = 0; n < 24; n += 1)
        if (shows(0.92 * r * Math.cos((n * Math.PI) / 12), 0.92 * r * Math.sin((n * Math.PI) / 12)))
            many += 1;
    return many >= 24 * RIM && shows(0, 0);
}
function onScreen(c, X, Y, Z, w, h) {
    const [x, y, z] = [X - c.x, Y - c.y, Z - c.z];
    const d = x * c.fx + y * c.fy + z * c.fz;
    return d <= 1e-6 ? null : { x: w / 2 + ((x * c.rx + y * c.ry + z * c.rz) * c.focal) / d, y: h / 2 - ((x * c.ux + y * c.uy + z * c.uz) * c.focal) / d, d };
}
/** Whether one stands where it can be read. */
const here = (asked) => onPost(asked) && Math.abs(rollsOff(asked.galaxy, asked.kind)) <= posts_1.POST.rolls + 0.05 && inPicture(asked.galaxy, asked.kind, (0, whereabouts_1.galaxyCameraOf)(asked.galaxy));
/** A roll of the wheel or a key, before it is acted on: the map goes. */
function postRoll(asked) {
    const post = AT.get(asked.galaxy);
    if (post !== undefined)
        post.rests = post.stands = 0;
}
/** Before the galaxy's step: how long one has rested here, and the view's own turn stopped for it. (`waits` is also the waiting's for a first light, `dive.ts` `waitStep`: there is no map there.) */
function postBefore(asked, env) {
    if (!posts_1.GALAXY_MAP.on)
        return;
    const { galaxy } = asked;
    const { visit } = galaxy;
    const post = postOf(galaxy);
    const rests = env.pointer?.down !== true && visit !== null && Math.abs(Math.log(visit.zoom / visit.shown)) < 0.02 && here(asked);
    post.rests = rests ? post.rests + 1 / 60 : 0;
    const hold = post.rests >= HOLDS.from;
    if (hold || post.held)
        galaxy.waits = hold;
    post.held = hold;
    // (By then it is a hundredth of a cell a picture: nobody sees the last of it go.)
    if (post.rests >= HOLDS.whole && galaxy.turns !== undefined)
        galaxy.turns = 0;
}
/** After it: whether the picture stands still, and how much of the map is there. */
function postAfter(asked, env) {
    if (!posts_1.GALAXY_MAP.on)
        return;
    const { galaxy } = asked;
    const post = postOf(galaxy);
    const c = (0, whereabouts_1.galaxyCameraOf)(galaxy);
    const far = Math.max(1e-6, Math.hypot(c.x, c.y, c.z));
    const now = [c.x / far, c.y / far, c.z / far, c.fx, c.fy, c.fz];
    const size = far / c.focal;
    let moved = Math.abs(size / post.still - 1) * galaxy.w * 0.5;
    for (let n = 0; n < 6; n += 1)
        moved = Math.max(moved, Math.abs(now[n] - post.last[n]) * c.focal);
    post.last.set(now);
    post.still = size;
    if (env.still === true) {
        // (Motion off it is there or it is not.)
        post.suns = post.more = here(asked) ? 1 : 0;
        post.sheet = null;
        return;
    }
    const stands = moved < STILL && post.rests >= HOLDS.whole;
    post.stands = stands ? post.rests : 0;
    if (!stands && post.suns === 0)
        post.sheet = null;
    if (stands) {
        post.sheet ?? (post.sheet = newSheet(galaxy.w * galaxy.h));
        const on = post.sheet.done ? Math.max(0, post.stands - exports.COMES.after) : 0;
        if (on > 0) {
            post.suns = Math.min(1, post.suns + 1 / 60 / exports.COMES.suns);
            if (post.suns >= 1)
                post.more = Math.min(1, post.more + 1 / 60 / exports.COMES.rest);
        }
    }
    else {
        post.suns = Math.max(0, post.suns - 1 / 60 / exports.COMES.out);
        post.more = Math.max(0, Math.min(post.more, post.suns) - 1 / 60 / exports.COMES.out);
    }
}
const newSheet = (cells) => ({ suns: { at: [], ink: [], much: [] }, rest: { at: [], ink: [], much: [] }, keep: new Uint8Array(cells).fill(255), says: { names: [], heart: null }, done: false, work: null });
/** Two great suns are no nearer each other than this (the galaxy's own units). */
const APART = 600;
/**
 * The great suns there are to read, first those one would name first: the chart's own that shine now and are not in the part nobody has charted, the nearest first; then the living suns of its roads, the farthest from the
 * others first (in an old galaxy, or a very young one, many of the chart's are burnt out or not born; and one whose name has no room steps aside for another). `most`: as many as the chart has.
 */
function greatSuns(asked) {
    const { galaxy, chart } = asked;
    const c = (0, whereabouts_1.galaxyCameraOf)(galaxy);
    const place = (k) => galaxy.systems[k];
    const near = (k) => Math.hypot(place(k).x - c.x, place(k).y - c.y, place(k).z - c.z);
    const shines = (k) => !chart.hidden.includes(k) && galaxy.systems[k] !== undefined && !(0, loose_1.gone)(galaxy.sb, k) && (0, sun_now_1.sunHere)(galaxy, k)?.light !== 0;
    const out = chart.anchors.filter(shines).sort((a, b) => near(a) - near(b));
    const others = [];
    const far = (k, o) => Math.hypot(place(o).x - place(k).x, place(o).y - place(k).y, place(o).z - place(k).z);
    for (let k = 0; k < chart.tier.length; k += 1)
        if (chart.tier[k] === chart_1.TIER.hub && shines(k))
            others.push({ k, gap: Math.min(Infinity, ...out.map((o) => far(k, o))) });
    while (chart.anchors.length > 0 && out.length < exports.NAMED.asked) {
        let best = others[0];
        for (const each of others)
            if (each.gap > best.gap)
                best = each;
        if (best === undefined || best.gap <= APART)
            break;
        out.push(best.k);
        for (const each of others)
            each.gap = Math.min(each.gap, far(each.k, best.k));
    }
    return { suns: out, most: Math.min(exports.NAMED.most, chart.anchors.length) };
}
function* drawn(asked, sheet, palette) {
    const { galaxy, kind } = asked;
    const { w, h } = galaxy;
    const c = { ...(0, whereabouts_1.galaxyCameraOf)(galaxy) };
    const sk = asked.skeleton();
    const r = galaxy.portrait?.radius ?? 1;
    const [gold, red, cream, blue] = [(0, engine_1.dye)(palette, 'daffodil'), (0, engine_1.dye)(palette, 'light-red'), (0, engine_1.dye)(palette, 'vellum'), (0, engine_1.dye)(palette, 'light-blue')];
    const see = (x, y, z) => {
        const p = onScreen(c, x, y, z, w, h);
        return p === null || p.x < 0 || p.y < 0 || p.x >= w || p.y >= h ? null : p;
    };
    const put = (to, x, y, ink, much) => {
        const [X, Y] = [Math.floor(x), Math.floor(y)];
        if (X < 0 || Y < 0 || X >= w || Y >= h)
            return;
        to.at.push(Y * w + X);
        to.ink.push(ink);
        to.much.push(much);
    };
    // (What steps back, and how much of it is left: 255 all.)
    const { keep } = sheet;
    const back = (x, y, reach) => {
        for (let j = Math.max(0, Math.ceil(y - reach)); j <= Math.min(h - 1, y + reach); j += 1)
            for (let i = Math.max(0, Math.ceil(x - reach)); i <= Math.min(w - 1, x + reach); i += 1) {
                const d = Math.hypot(i - x, j - y) / reach;
                if (d <= 1)
                    keep[j * w + i] = Math.min(keep[j * w + i], Math.round(255 * (1 - exports.BACK.beside + (exports.BACK.beside - exports.BACK.edge) * d * d)));
            }
    };
    const by = Math.max(1, w / exports.MARKED.wide);
    const ring = exports.MARKED.ring * by;
    const letters = (0, post_names_1.lettersOf)(w, asked.cell);
    const names = [];
    const lines = [];
    const middle = see(0, 0, 0);
    const heart = middle === null || kind === 'dwarf' ? null : { x: middle.x, y: middle.y, r: Math.max(5 * by, (0.07 * r * c.focal) / middle.d) };
    // (The heart's name always stands right under it, and roads and borders leave room for it, as a printed map's do.)
    let bare = [0, 0, 0, 0];
    if (heart !== null) {
        const name = { id: 'heart', text: 'THE HEART', kind: 'heart', x: heart.x, y: heart.y, room: heart.r + 1 };
        names.push(name);
        const { w: a, h: b } = (0, post_names_1.sizeOf)(name, letters);
        // (A little more than it asks, for a page whose letters are a hair larger.)
        bare = [heart.x - a * 0.53 - letters * 0.6, heart.y, heart.x + a * 0.53 + letters * 0.6, heart.y + name.room + b * 1.06 + letters * 0.6];
    }
    const forHeart = (x, y) => x >= bare[0] && x <= bare[2] && y >= bare[1] && y <= bare[3];
    // The part nobody has charted: hatched, a dotted border, less of its light. (Asked at every fourth cell; evenly between.)
    const rough = new Float32Array((Math.floor(w / 4) + 2) * (Math.floor(h / 4) + 2));
    const wide = Math.floor(w / 4) + 2;
    const [reach, inner] = [1.02 * (0, hearth_map_1.unitOf)(kind, r), kind === 'dwarf' ? 0 : 0.2 * r];
    let [sx, sz, many] = [0, 0, 0];
    // (Places in it for its name: any that has room will do.)
    const inIt = [];
    const said = sk.cause === null ? 'UNCHARTED' : `UNCHARTED\n${skeleton_1.CAUSE_WORD[sk.cause]}`;
    if (sk.uncharted?.shape === 'all') {
        // (All of it: there is no part to mark off. It is said under it.)
        const foot = middle;
        if (foot !== null)
            names.push({ id: 'uncharted', text: said, kind: 'dark', x: foot.x, y: Math.min(h * 0.8, foot.y + (0.62 * (0, hearth_map_1.unitOf)(kind, r) * c.focal) / foot.d), room: 0 });
    }
    else if (sk.uncharted !== null) {
        // (In a galaxy with no disc it is a ball, and round from every side; in a spiral a stretch of its disc.)
        const part = sk.uncharted;
        const ball = part.shape === 'band' ? null : onScreen(c, part.x, part.shape === 'clump' ? part.y : 0, part.z, w, h);
        const round = ball === null || part.shape === 'band' ? 0 : (part.r * c.focal) / ball.d;
        if (ball !== null)
            inIt.push({ x: ball.x, y: ball.y });
        for (let j = 0; j < rough.length / wide; j += 1) {
            if (j % 4 === 3)
                yield;
            for (let i = 0; i < wide; i += 1) {
                if (ball !== null) {
                    const inside = 0.5 + (round - Math.hypot(i * 4 - ball.x, j * 4 - ball.y)) / 8;
                    rough[j * wide + i] = Math.max(0, Math.min(1, inside));
                    continue;
                }
                const [a, b] = [(i * 4 - w / 2) / c.focal, (h / 2 - j * 4) / c.focal];
                const [dx, dy, dz] = [c.fx + a * c.rx + b * c.ux, c.fy + a * c.ry + b * c.uy, c.fz + a * c.rz + b * c.uz];
                const t = -c.y / dy;
                if (!(t > 0))
                    continue;
                const [x, z] = [c.x + dx * t, c.z + dz * t];
                const out = Math.hypot(x, z);
                // (Its outer and inner ends fall evenly too, or the border there would go in steps.)
                const ends = Math.min(1, 0.5 + (reach - out) / (0.1 * reach), 0.5 + (out - inner) / (0.1 * reach) + (inner > 0 ? 0 : 1));
                if (ends <= 0)
                    continue;
                const u = sk.roughAt(x, 0, z) * ends;
                rough[j * wide + i] = u;
                if (u > 0.6) {
                    [sx, sz, many] = [sx + x, sz + z, many + 1];
                    if (many % 3 === 1)
                        inIt.push({ x: i * 4, y: j * 4 });
                }
            }
        }
        const at = (x, y) => {
            const [i, j] = [x >> 2, y >> 2];
            const [p, q] = [(x & 3) / 4, (y & 3) / 4];
            const n = j * wide + i;
            return (rough[n] * (1 - p) + rough[n + 1] * p) * (1 - q) + (rough[n + wide] * (1 - p) + rough[n + wide + 1] * p) * q;
        };
        const dim = Math.round((255 * (1 - exports.BACK.dark)) / (1 - exports.BACK.all));
        for (let y = 0; y < h - 1; y += 1) {
            if (y % 40 === 39)
                yield;
            for (let x = 0; x < w - 1; x += 1) {
                const here = at(x, y) > 0.5;
                if (here)
                    keep[y * w + x] = Math.min(keep[y * w + x], dim);
                if (forHeart(x, y))
                    continue;
                if (here !== at(x + 1, y) > 0.5 || here !== at(x, y + 1) > 0.5) {
                    lines.push(x, y);
                    if ((x + 2 * y) % HATCHED.edge === 0)
                        put(sheet.rest, x, y, red, ball === null ? HATCHED.edgeInk : 0.9);
                }
                else if (here && (x + y) % HATCHED.every === 0)
                    put(sheet.rest, x, y, red, HATCHED.ink);
            }
        }
        yield;
        if (many > 0 || ball !== null) {
            const p = ball ?? see(sx / many, 0, sz / many);
            if (p !== null)
                names.push({ id: 'uncharted', text: said, kind: 'dark', x: p.x, y: p.y, room: 0, places: [{ x: p.x, y: p.y }, ...inIt] });
        }
    }
    // The roads: from seat to seat along the arm, in its dark lane; none through what nobody has charted. And the arms' names.
    let roads = 0;
    if (kind === 'spiral') {
        let gap = 0;
        const road = (0, engine_1.mix)(gold, cream, 0.35);
        for (const trunk of sk.trunks)
            for (const run of trunk.runs)
                for (let i = 0; i + 1 < run.length; i += 1) {
                    const [a, b] = [sk.seats[run[i]], sk.seats[run[i + 1]]];
                    const [ra, rb] = [Math.hypot(a.x, a.z), Math.hypot(b.x, b.z)];
                    let was = null;
                    for (let n = 0; n <= 24; n += 1) {
                        const out = ra + ((rb - ra) * n) / 24;
                        const th = (0, layout_1.armAngle)(sk.arms, trunk.arm, Math.max(1, out), 1) + exports.MARKED.lane;
                        const [x, z] = [out * Math.cos(th), out * Math.sin(th)];
                        const p = out < ROADS_FROM * r || sk.roughAt(x, 0, z) > 0.5 ? null : see(x, 0, z);
                        if (p !== null && was !== null) {
                            const long = Math.hypot(p.x - was.x, p.y - was.y);
                            for (; gap < long; gap += exports.MARKED.every) {
                                const [X, Y] = [was.x + ((p.x - was.x) * gap) / long, was.y + ((p.y - was.y) * gap) / long];
                                if (forHeart(X, Y))
                                    continue;
                                roads += 1;
                                put(sheet.rest, X, Y, road, 1);
                                back(X, Y, exports.MARKED.beside * by + 0.5);
                                lines.push(Math.round(X), Math.round(Y));
                            }
                            gap -= long;
                        }
                        else
                            gap = 0;
                        was = p;
                    }
                }
        yield;
        const words = ['SECOND ARM', 'THIRD ARM', 'FOURTH ARM', 'FIFTH ARM'];
        let next = 0;
        sk.arms.each.forEach((each, k) => {
            const text = k === sk.lead ? 'LEAD ARM' : (words[next++] ?? 'OUTER ARM');
            // (Anywhere along it does: the first place there is room.)
            const places = [0.8, 0.7, 0.9, 0.6, 0.5].flatMap((part) => {
                const out = part * each.reach * r;
                const th = (0, layout_1.armAngle)(sk.arms, k, out, 1);
                if (sk.roughAt(out * Math.cos(th), 0, out * Math.sin(th)) > 0.5)
                    return [];
                const p = see(out * Math.cos(th), 0, out * Math.sin(th));
                return p === null ? [] : [{ x: p.x, y: p.y }];
            });
            if (places.length > 0)
                names.push({ id: `arm-${k}`, text, kind: 'arm', x: places[0].x, y: places[0].y, room: 1, places });
        });
    }
    // The ruler: a round number of light-years at the heart's distance, a tenth of the picture or a little more.
    const cell = Math.hypot(c.x, c.y, c.z) / c.focal * layout_1.LY_PER_UNIT;
    const about = cell * w * 0.09;
    const ten = 10 ** Math.floor(Math.log10(about));
    const ly = [1, 2, 5, 10].map((n) => n * ten).find((n) => n >= about) ?? 10 * ten;
    const long = Math.round(ly / cell);
    // (Down on the right, or where no road and no border runs through it.)
    const tall = 3 + letters * 1.8;
    const spots = RULED.map(([x, y]) => [Math.round(w * x), Math.round(h * y)]);
    const clear = ([x, y]) => {
        for (let n = 0; n < lines.length; n += 2)
            if (lines[n] > x - 4 && lines[n] < x + Math.max(long, letters * 6) + 4 && lines[n + 1] > y - tall && lines[n + 1] < y + 4)
                return false;
        return true;
    };
    const [x0, y0] = spots.find(clear) ?? spots[0];
    for (let x = 0; x < long; x += 1) {
        put(sheet.rest, x0 + x, y0, cream, 1);
        if (x === 0 || x === long - 1)
            put(sheet.rest, x0 + x, y0 - 1, cream, 1);
        lines.push(x0 + x, y0);
    }
    names.push({ id: 'ruler', text: (0, chart_lines_1.lyText)(ly), kind: 'ruler', x: x0, y: y0, room: 2 + letters * 0.45 });
    yield;
    // The great suns, the nearest first: each a ring of dots, itself a little brighter. One that would stand on another or on the heart, or whose name has no room, steps aside for the next.
    const taken = [];
    const first = names.filter((n) => n.kind === 'heart' || n.kind === 'ruler');
    let fits = (0, post_names_1.placeNames)({ names: first, heart, lines }, (n) => (0, post_names_1.sizeOf)(n, letters), w, h, FOOT / asked.cell).length;
    const { suns, most } = greatSuns(asked);
    for (const k of suns) {
        if (taken.length >= most)
            break;
        const s = galaxy.systems[k];
        const p = see(s.x, s.y, s.z);
        if (p === null || p.x < ring + 1 || p.y < ring + 1 || p.x > w - ring - 1 || p.y > h - ring - 1)
            continue;
        if (heart !== null && Math.hypot(p.x - heart.x, p.y - heart.y) < heart.r + ring + 1)
            continue;
        if (taken.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 2 * ring + exports.NAMED.apart * by))
            continue;
        const next = { id: `sun-${k}`, text: s.name, kind: 'sun', star: k, x: p.x, y: p.y, room: ring + 2 };
        const fit = (0, post_names_1.placeNames)({ names: [...first, ...taken, next], heart, lines }, (n) => (0, post_names_1.sizeOf)(n, letters), w, h, FOOT / asked.cell).length;
        yield;
        if (fit <= fits)
            continue;
        fits = fit;
        taken.push(next);
        back(p.x, p.y, ring + 1);
        const ink = (0, engine_1.mix)(cream, s.heat > 0.6 ? blue : gold, 0.35);
        const glow = 3 * by;
        for (let j = -Math.ceil(glow); j <= glow; j += 1)
            for (let i = -Math.ceil(glow); i <= glow; i += 1) {
                const d = Math.hypot(i, j) / by;
                if (d < 3.3)
                    put(sheet.suns, p.x + i, p.y + j, ink, d === 0 ? 1 : (i === 0 || j === 0 ? 0.85 : 0.5) * Math.exp(-d * 0.62));
            }
        const many = Math.round((2 * Math.PI * ring) / 2.6);
        for (let q = 0; q < many; q += 1)
            put(sheet.suns, p.x + ring * Math.cos((q / many) * 2 * Math.PI), p.y + ring * Math.sin((q / many) * 2 * Math.PI), gold, 0.95);
    }
    sheet.says = { names: [...taken, ...names], heart, lines, roads };
}
/** By how much of its light a dot keeps, what is left of it in this picture (of 256). */
const LEFT = new Uint16Array(256);
/** Lays the map's dots into the picture (after everything else of the galaxy), and works at them while one waits. */
function drawPostMap(asked, pixels, palette, ground, still) {
    if (!posts_1.GALAXY_MAP.on)
        return;
    const post = AT.get(asked.galaxy);
    if (post === undefined)
        return;
    if (still && post.suns > 0)
        post.sheet ?? (post.sheet = newSheet(pixels.length));
    const { sheet } = post;
    if (sheet === null)
        return;
    if (!sheet.done) {
        sheet.work ?? (sheet.work = drawn(asked, sheet, palette));
        const until = performance.now() + WORK_MS;
        do
            sheet.done = sheet.work.next().done === true;
        while (!sheet.done && (still || performance.now() < until));
        if (!sheet.done)
            return;
    }
    if (post.suns <= 0)
        return;
    // The light steps back: toward the page, never darker than it.
    const [grb, gg] = [ground & 0xff00ff, ground & 0xff00];
    const { keep } = sheet;
    for (let n = 0; n < 256; n += 1)
        LEFT[n] = Math.round(256 * (1 - exports.BACK.all * post.suns) * (1 - (1 - n / 255) * post.more));
    // (The same dots read as whole numbers with a sign: a fifth quicker.)
    const whole = new Int32Array(pixels.buffer, pixels.byteOffset, pixels.length);
    const page = ground | 0;
    for (let i = 0; i < whole.length; i += 1) {
        const p = whole[i];
        if (p === 0 || p === page)
            continue;
        const k = LEFT[keep[i]];
        whole[i] = -16777216 | (((Math.imul(p & 0xff00ff, k) + Math.imul(grb, 256 - k)) >>> 8) & 0xff00ff) | (((Math.imul(p & 0xff00, k) + Math.imul(gg, 256 - k)) >>> 8) & 0xff00);
    }
    for (const [dots, share] of [[sheet.rest, post.more], [sheet.suns, post.suns]]) {
        if (share <= 0)
            continue;
        for (let n = 0; n < dots.at.length; n += 1) {
            const i = dots.at[n];
            pixels[i] = (0, engine_1.mix)(pixels[i] === 0 ? ground : pixels[i], dots.ink[n], dots.much[n] * share);
        }
    }
}
/** The great sun a press is on: itself or its rings. -1: none, or no map. */
function postSunAt(galaxy, x, y) {
    const post = AT.get(galaxy);
    if (!posts_1.GALAXY_MAP.on || post === undefined || post.suns <= 0 || post.sheet?.done !== true)
        return -1;
    let [best, gap] = [-1, Math.max(1, galaxy.w / exports.MARKED.wide) * exports.MARKED.ring + 2];
    for (const name of post.sheet.says.names)
        if (name.star !== undefined) {
            const d = Math.hypot(name.x - x, name.y - y);
            if (d < gap)
                [best, gap] = [name.star, d];
        }
    return best;
}
/** What the page is told: only when it changes. Undefined: nothing new. */
function postSays(galaxy, shown, memory) {
    const post = galaxy === null ? undefined : AT.get(galaxy);
    const there = posts_1.GALAXY_MAP.on && shown && post !== undefined && post.sheet?.done === true && post.suns > 0 && (post.stands > 0 || post.more >= 1);
    const says = !there || post?.sheet == null ? null : { ...post.sheet.says, all: post.more > 0 };
    const told = says === null ? '' : `${says.all ? 2 : 1}|${says.names.map((n) => `${n.id}${Math.round(n.x)},${Math.round(n.y)}`).join()}`;
    if (told === memory.told)
        return undefined;
    memory.told = told;
    return says ?? { names: [], heart: null };
}
