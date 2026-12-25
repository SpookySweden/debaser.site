"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REDEALT = exports.homeWord = exports.ORBIT_DOTS = exports.BREATH_RING = exports.LABEL_FROM_SCALE = exports.LABEL = exports.SWATCH_START = exports.SWATCHES = exports.NAME_MOST = exports.greenAtAge = exports.GROUNDLESS_LINE = exports.warmLight = exports.LIVING = exports.driftIn = exports.driftWant = exports.DRIFT = exports.BREATH = exports.fOfScale = exports.AT_NOW = exports.KIND_ORDER = exports.actWord = exports.inHome = exports.COMING = exports.SEED_LINE = exports.HOME_READINGS = void 0;
exports.visitedWorld = visitedWorld;
exports.momentWords = momentWords;
exports.homeLines = homeLines;
exports.timelineMarks = timelineMarks;
exports.previewLine = previewLine;
exports.breathes = breathes;
exports.breathList = breathList;
exports.breathAt = breathAt;
exports.driftTarget = driftTarget;
exports.driftTurn = driftTurn;
exports.homeWorldFacts = homeWorldFacts;
exports.worldLine = worldLine;
exports.cleanName = cleanName;
exports.labelBox = labelBox;
exports.drawHomeLabel = drawHomeLabel;
exports.drawBreath = drawBreath;
exports.drawOrbitDots = drawOrbitDots;
exports.homeAction = homeAction;
exports.readHomeAction = readHomeAction;
exports.homeNow = homeNow;
const where_1 = require("../../life/where");
const universe_1 = require("../starfieldplus/universe");
const cosmology_1 = require("./cosmology");
const engine_1 = require("../engine");
const map_words_1 = require("./map-words");
const places_1 = require("./places");
/**
 * The quiet readings the sky publishes inside HOME (dive.ts), beside `kind` and `heart-suns` (readout.ts's):
 *   home        1 while the galaxy in view is HOME
 *   home-arms   its spiral's arms (`layout.ts`'s armsOf); 0 for a galaxy with none
 *   home-suns   the suns charted (its systems that show)
 *   heart-grown its heart's share of what it will be, 0 to 1 (`cosmology.ts`'s heartShareAt; not sent yet: no GROWING/GROWN)
 *   visit-system, visit-planet  the world flown to (PLANET scale), -1 for none: the one MAKE THIS HOME? offers
 */
exports.HOME_READINGS = { home: 'home', arms: 'home-arms', suns: 'home-suns', grown: 'heart-grown', system: 'visit-system', planet: 'visit-planet' };
/** HOME's seed, shown and never slid (Q16, Luke 2026-12-12: "the slider moves the timeline only, and the seed is shown"). */
exports.SEED_LINE = `SEED ${universe_1.UNIVERSE_SEED} · THE SAME HOME EVERY UNIVERSE`;
/** What the description says while a part it would read is not built yet (LIFE-LAYER.md §15.2: "never inventing a figure"). */
exports.COMING = { lines: 'THE LINES THAT CAME THROUGH: COMING' };
const KIND_WORDS = ['DWARF', 'SPIRAL', 'GIANT'];
function reading(meters, id) {
    const value = meters.find((meter) => meter.id === id)?.value;
    return value === undefined || !Number.isFinite(value) ? null : value;
}
/** The world flown to (a planet at PLANET scale), or null. */
function visitedWorld(meters) {
    const system = reading(meters, exports.HOME_READINGS.system);
    const planet = reading(meters, exports.HOME_READINGS.planet);
    return system === null || planet === null || system < 0 || planet < 0 ? null : { system: Math.round(system), planet: Math.round(planet) };
}
/** Whether the galaxy in view is HOME (its reading). */
const inHome = (meters) => (reading(meters, exports.HOME_READINGS.home) ?? 0) > 0;
exports.inHome = inHome;
/** How far in moment `f` is: `300.2 MILLION YEARS IN`; `AGE —` while there is no age to give, `NO SCALE` where the corner says it. */
function inWords(f) {
    const { age, noScale } = (0, cosmology_1.measuresAt)(f);
    return noScale ? cosmology_1.NO_SCALE : age ? `${(0, cosmology_1.ageAt)(f)} IN` : `AGE ${cosmology_1.NO_MEASURE}`;
}
/** The words for a moment of the cycle: its act and its age, `COSMIC DAWN · 300.2 MILLION YEARS IN`. */
function momentWords(f) {
    return `${(0, cosmology_1.actAt)(f).name} · ${inWords(f)}`;
}
/** The act at moment `f`, for the scale's line under it (`NOW · COSMIC DAWN`, `PREVIEW · ... IN · EVENT HORIZON`). */
const actWord = (f) => (0, cosmology_1.actAt)(f).name;
exports.actWord = actWord;
/**
 * The description, bottom left, in the readout's voice (LIFE-LAYER.md §15.1 step 1), at moment `f` of the cycle. Only lines
 * whose readings have come.
 */
function homeLines(meters, f) {
    const lines = [];
    const kind = reading(meters, 'kind');
    const arms = reading(meters, exports.HOME_READINGS.arms);
    const suns = reading(meters, exports.HOME_READINGS.suns);
    const kindWord = kind === null ? null : (KIND_WORDS[kind] ?? null);
    if (kindWord !== null && suns !== null) {
        const shape = arms !== null && arms > 0 ? `A ${kindWord} OF ${Math.round(arms)} ${Math.round(arms) === 1 ? 'ARM' : 'ARMS'}` : `A ${kindWord}`;
        lines.push({ text: `HOME · ${shape} · ${Math.round(suns).toLocaleString('en-US')} SUNS CHARTED`, from: 'armsOf, systems' });
    }
    const heart = reading(meters, 'heart-suns');
    const grown = reading(meters, exports.HOME_READINGS.grown);
    if (heart !== null && heart > 0) {
        lines.push({ text: `ITS HEART: ${(0, places_1.heartWords)(heart)}${grown === null ? '' : grown < 1 ? ', GROWING' : ', GROWN'}`, from: 'heartWords, heartShareAt' });
    }
    lines.push({ text: `NOW: ${momentWords(f)}`, from: 'actAt, ageAt' });
    lines.push({ text: exports.COMING.lines, from: 'coming' });
    return lines;
}
/** Kinds by name, for the checks (`KIND_IDS`, places.ts, in the order of `kind`'s reading). */
exports.KIND_ORDER = places_1.KIND_IDS;
/**
 * The scale's marks (LIFE-LAYER.md §15.1 step 2): the cycle's acts (`cosmology.ts`) and the life layer's ages (`life/where.ts`):
 * PROTO-LIFE, THE IGNITION and THE GREENING, at the moments their years fall in. In order.
 */
function timelineMarks() {
    const marks = cosmology_1.ACTS.map((act) => ({ f: act.from, word: act.name }));
    marks.push({ f: (0, cosmology_1.fOfYears)(where_1.LIFE_YEARS.protoFrom), word: 'PROTO-LIFE' });
    marks.push({ f: (0, cosmology_1.fOfYears)(where_1.LIFE_YEARS.igniteFrom), word: 'THE IGNITION' });
    marks.push({ f: (0, cosmology_1.fOfYears)(where_1.LIFE_YEARS.greenFrom), word: 'THE GREENING' });
    return marks.sort((a, b) => a.f - b.f);
}
/** Closer than this (a share of the cycle) to the live moment, the scale is at NOW. */
exports.AT_NOW = 0.0005;
/** The words over the sky while the scale shows another moment (`PREVIEW · 41.0 BILLION YEARS IN`); null at the live one. */
function previewLine(f, liveF) {
    return Math.abs(f - liveF) < exports.AT_NOW ? null : `PREVIEW · ${inWords(f)}`;
}
/** The scale's place (0 to 1, left to right) as the cycle's `f`, kept inside it. */
const fOfScale = (u) => Math.min(1, Math.max(0, u));
exports.fOfScale = fOfScale;
/* ------------------------------------------------------------------ the guide: which worlds breathe */
/** The guide's breath (LIFE-LAYER.md §15.1 step 7): one every this many ms; its faintest and fullest light. */
exports.BREATH = { ms: 4000, least: 0.15, most: 0.6 };
/**
 * A world breathes when, somewhere on HOME's timeline, it reaches GREEN under its own sun (§15.3): it is kept through the
 * winnowing (not small), its sun lights, it is habitable enough, and it is old enough before its sun goes. Q15 (Luke,
 * 2026-12-12: "any world can be picked; the guide only leans"): breathing is a lean, never a rule.
 */
function breathes(w) {
    if (w.small)
        return false;
    const at = (0, where_1.greenAt)(w);
    if (at === null || (w.outAt != null && at >= w.outAt))
        return false;
    return (0, where_1.habitability)(w, at) >= where_1.HABIT.line;
}
/** The world's keys that breathe, earliest to green first (the brightest few lead); the same on every machine for the seed. */
function breathList(worlds) {
    return worlds
        .filter((world) => breathes(world.facts))
        .map((world) => ({ key: world.key, at: (0, where_1.greenAt)(world.facts) ?? Infinity }))
        .sort((a, b) => a.at - b.at || a.key - b.key)
        .map((world) => world.key);
}
/** A breathing world's light at `ms` (`BREATH`), or null with motion reduced (no breathing; only the lines on hover). */
function breathAt(ms, reduced) {
    if (reduced)
        return null;
    const u = 0.5 - 0.5 * Math.cos((2 * Math.PI * (((ms % exports.BREATH.ms) + exports.BREATH.ms) % exports.BREATH.ms)) / exports.BREATH.ms);
    return exports.BREATH.least + (exports.BREATH.most - exports.BREATH.least) * u;
}
/* ------------------------------------------------------------------ the drift: left alone, the view turns to the breathing */
/**
 * THE DRIFT (LIFE-LAYER.md §15.1: "Left alone for a while, the view drifts slowly toward the brightest-breathing system and
 * stops there. It never pulls, and any touch ends it."; the coordinator's choice (b): a pan at GALAXY scale, no flight, no
 * zoom). Only the orbit's turn round the sun visited changes: from the view's own slow turn to one toward the brightest
 * breathing system, at that same pace, slowing as it nears and stopping with that system straight behind the sun.
 * `after`: frames untouched before it begins (30 s at 60 a second); `ease`: the frames it takes to come in (2 s);
 * `least`, `most`: its pace in degrees a second (the view's own, kept between them); `settle`: how much of the gap it closes a
 * second once near; `hold`: within this many degrees it stops.
 */
exports.DRIFT = { after: 30 * 60, ease: 2 * 60, least: 0.5, most: 6, settle: 0.5, hold: 1 };
const DEGREE = Math.PI / 180;
/** The system the drift turns to: the brightest breathing world's (`breathList` leads with them), not the one visited; -1, none. */
function driftTarget(breathing, visiting) {
    for (const key of breathing) {
        const k = Math.floor(key / 256);
        if (k !== visiting)
            return k;
    }
    return -1;
}
/** The orbit's yaw that puts `to` straight behind `sun` (the orbit's camera looks along sin yaw, cos yaw: sim.ts `visitStep`). */
const driftWant = (sun, to) => Math.atan2(to.x - sun.x, to.z - sun.z);
exports.driftWant = driftWant;
/** How far the drift has come in after `alone` frames untouched: 0 until DRIFT.after, 1 from DRIFT.ease frames later. */
const driftIn = (alone) => Math.min(1, Math.max(0, (alone - exports.DRIFT.after) / exports.DRIFT.ease));
exports.driftIn = driftIn;
/**
 * This frame's turn of the orbit, in radians: the view's own turn (`self`, a frame's) eased, `u` of the way (`driftIn`), into
 * one toward `want` the short way round (never a jump of a whole turn), at the view's own pace kept between DRIFT.least and
 * DRIFT.most degrees a second, slowing as it nears and none within DRIFT.hold degrees.
 */
function driftTurn(yaw, want, self, u) {
    const gap = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
    const pace = Math.min(exports.DRIFT.most, Math.max(exports.DRIFT.least, (Math.abs(self) * 60) / DEGREE)) * DEGREE;
    const toward = Math.abs(gap) < exports.DRIFT.hold * DEGREE ? 0 : (Math.sign(gap) * Math.min(pace, Math.abs(gap) * exports.DRIFT.settle)) / 60;
    const k = Math.min(1, Math.max(0, u));
    return self + (toward - self) * k * k * (3 - 2 * k);
}
/**
 * The share of a world's ground in living biomes, by its kind (§15.3's fallback until card 6: "rocky worlds with air and water,
 * in living biomes"): seas and shelves count, so an ocean world is the most; a desert, an ice world or a volcanic one barely.
 * A lean, never a rule.
 */
exports.LIVING = { temperate: 0.7, ocean: 0.9, ice: 0.15, desert: 0.1, volcanic: 0.05, eye: 0.3, drowned: 0.9, salt: 0.1, shattered: 0.1 };
/**
 * A planet of HOME as the life layer reads it (`WorldFacts`), before card 6 gives the real one: its sun lit with the first
 * suns (seeded between Luke's 10 and 50 Myr: `LIFE_YEARS.protoFrom` to `igniteFrom`), never swallowed yet, its sea as the
 * world has it, and thick air for any air at all (STARFIELDPLUS gives every world with air the same 0.47 of the fullest).
 */
function homeWorldFacts(p) {
    const lit = where_1.LIFE_YEARS.protoFrom + seededShare(p.seed) * (where_1.LIFE_YEARS.igniteFrom - where_1.LIFE_YEARS.protoFrom);
    return { seed: p.seed, litAt: lit, outAt: null, water: p.water, living: exports.LIVING[p.kind] ?? 0, thick: p.thick > 0, ...(p.kind === 'eye' ? { eye: true } : {}) };
}
/** A share in [0, 1) from a seed (integer mixing only, alike in every engine). */
function seededShare(seed) {
    let h = Math.imul((seed ^ 0x5bd1e995) >>> 0, 0x85ebca6b) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/**
 * Whether a world is warm (its sunlight, as STARFIELDPLUS's climate has it: about 1 for a middling planet). The line sits
 * between its ice worlds (nine in ten under 0.29) and its temperate ones (nine in ten over 0.44), so a greening world reads warm.
 */
const warmLight = (light) => light >= 0.35;
exports.warmLight = warmLight;
/** The one line about a world, at the bottom while the pointer is near it: `A WARM ONE. WATER UNDER ITS CLOUD. IT WILL GREEN BY 160.0 MILLION YEARS.` */
function worldLine(w, warm) {
    const parts = [w.eye === true ? 'AN EYE WORLD: ONE FACE ALWAYS TO ITS SUN.' : warm ? 'A WARM ONE.' : 'A COLD ONE.'];
    if (w.water > 0)
        parts.push(w.thick ? 'WATER UNDER ITS CLOUD.' : 'WATER, AND THIN AIR.');
    else
        parts.push(w.thick ? 'DRY, UNDER CLOUD.' : 'DRY AND BARE.');
    const at = (0, where_1.greenAt)(w);
    if (breathes(w) && at !== null)
        parts.push(`IT WILL GREEN BY ${(0, cosmology_1.ageWords)(at)}.`);
    else if (w.litAt === null)
        parts.push('ITS SUN IS NOT LIT.');
    else
        parts.push('ITS STORY IS QUIETER.');
    return parts.join(' ');
}
/** The line for a world with no ground (a gas giant, an anomaly): it can still be picked (Q15), its story is only quieter. */
exports.GROUNDLESS_LINE = 'NO GROUND TO STAND ON. ITS STORY IS QUIETER.';
/** Whether a world is GREEN at an age (life/where.ts's `lifeAt`): the checks hold a breathing world to it. */
const greenAtAge = (w, years) => (0, where_1.lifeAt)(w, years).stage === 'GREEN';
exports.greenAtAge = greenAtAge;
/* ------------------------------------------------------------------ the name and its label */
/** The name: at most this many letters (§15.1 step 9), in the map's face. */
exports.NAME_MOST = 24;
/** A typed name as it is kept: capitals, only letters the map's face has (`FACE`), single spaces, at most NAME_MOST. */
function cleanName(raw) {
    const kept = [...raw.toUpperCase()].filter((ch) => ch === ' ' || map_words_1.FACE[ch] !== undefined).join('');
    return kept.replace(/\s+/g, ' ').trim().slice(0, exports.NAME_MOST).trim();
}
/**
 * The name's colours (§15.1 step 9: "the seven Ink hues and the theme's moon-ink, all theme tokens, nothing hand-picked"):
 * each Ink hue (SURVIVAL red ... DEVOTION violet, the game's) as the site's nearest dye, by the sky palette's name for it
 * (engine.ts's DYES, `--dye-<name>`), and moon-ink. The 8th, moon-ink, is the one a name starts in.
 */
exports.SWATCHES = [
    { id: 'survival', dye: 'rose' },
    { id: 'bonds', dye: 'tangerine' },
    { id: 'will', dye: 'daffodil' },
    { id: 'care', dye: 'emerald' },
    { id: 'voice', dye: 'light-blue' },
    { id: 'insight', dye: 'royal-blue' },
    { id: 'devotion', dye: 'orchid' },
    { id: 'moon', dye: 'moon-ink' },
];
exports.SWATCH_START = exports.SWATCHES.length - 1;
/** The label's look: its backing's opacity (half: Luke's "a half opacity backround to the text"), its padding and gap in cells. */
exports.LABEL = { backing: 0.5, pad: 1, gap: 2 };
/** Under this scale (`readout.ts`'s SCALES: 1 GALAXY, 2 SYSTEM, 3 PLANET) the name is a dot of its colour, its words on hover. */
exports.LABEL_FROM_SCALE = 2;
/**
 * Where the label sits, in cells: centred above the planet drawn at (`sx`, `sy`) with radius `r`, on its backing, kept on the
 * screen (`w` by `h`). Null when there is no name.
 */
function labelBox(name, sx, sy, r, w, h) {
    if (name === '')
        return null;
    const boxW = (0, map_words_1.wordWidth)(name) + 2 * exports.LABEL.pad;
    const boxH = map_words_1.LETTER.h + 2 * exports.LABEL.pad;
    const x = Math.round(Math.min(Math.max(0, sx - boxW / 2), Math.max(0, w - boxW)));
    const y = Math.round(Math.min(Math.max(0, sy - r - exports.LABEL.gap - boxH), Math.max(0, h - boxH)));
    return { x, y, w: boxW, h: boxH, textX: x + exports.LABEL.pad, textY: y + exports.LABEL.pad };
}
/**
 * The label drawn into the sky's cells (the sky is drawn on its own thread, so a page label could not follow the planet):
 * at SYSTEM and PLANET scale the name on its backing, half the panel colour over what is there, in the chosen dye; at GALAXY
 * scale one cell of its colour on the planet. `at`: the planet on the screen (null: not on it). Type and a backing only
 * (art.md: letters are type).
 */
function drawHomeLabel(pixels, palette, w, h, at, name, colour, scale) {
    if (at === null)
        return;
    const ink = (0, engine_1.dye)(palette, (exports.SWATCHES[colour] ?? exports.SWATCHES[exports.SWATCH_START]).dye);
    if (scale < exports.LABEL_FROM_SCALE) {
        const [x, y] = [Math.round(at.sx), Math.round(at.sy)];
        if (x >= 0 && x < w && y >= 0 && y < h)
            pixels[y * w + x] = ink;
        return;
    }
    const box = labelBox(name, at.sx, at.sy, at.r, w, h);
    if (box === null)
        return;
    const panel = (0, engine_1.dye)(palette, 'black');
    for (let y = box.y; y < Math.min(h, box.y + box.h); y += 1)
        for (let x = box.x; x < Math.min(w, box.x + box.w); x += 1)
            pixels[y * w + x] = (0, engine_1.mix)(pixels[y * w + x], panel, exports.LABEL.backing);
    for (const cell of (0, map_words_1.wordCells)(name, box.textX, box.textY, w, h))
        pixels[cell] = ink;
}
/** The breath's ring: this many cells outside the world, a dot every this many cells round it, in the hue of life. */
exports.BREATH_RING = { out: 2, every: 2, dye: 'emerald' };
/**
 * A breathing world's light (§15.1 step 7, "a slow pulse of faint light"): a dotted ring just outside it, mixed in at `light`
 * (`breathAt`). Dots only, no shape: inside the art rule.
 */
function drawBreath(pixels, palette, w, h, at, light) {
    const ink = (0, engine_1.dye)(palette, exports.BREATH_RING.dye);
    const r = at.r + exports.BREATH_RING.out;
    const dots = Math.max(8, Math.round((2 * Math.PI * r) / exports.BREATH_RING.every));
    for (let n = 0; n < dots; n += 1) {
        const a = (2 * Math.PI * n) / dots;
        const [x, y] = [Math.round(at.sx + r * Math.cos(a)), Math.round(at.sy + r * Math.sin(a))];
        if (x >= 0 && x < w && y >= 0 && y < h)
            pixels[y * w + x] = (0, engine_1.mix)(pixels[y * w + x], ink, light);
    }
}
/** A hovered world's orbit, drawn itself in dotted ink (§15.1 step 7): every other point of it, faint. */
exports.ORBIT_DOTS = { points: 160, light: 0.55, dye: 'moon-ink' };
/** The orbit's points as cells on the screen (every other one drawn), mixed in at `ORBIT_DOTS.light`. */
function drawOrbitDots(pixels, palette, w, h, cells) {
    const ink = (0, engine_1.dye)(palette, exports.ORBIT_DOTS.dye);
    for (let n = 0; n < cells.length; n += 2) {
        const [x, y] = [Math.round(cells[n].x), Math.round(cells[n].y)];
        if (x >= 0 && x < w && y >= 0 && y < h)
            pixels[y * w + x] = (0, engine_1.mix)(pixels[y * w + x], ink, exports.ORBIT_DOTS.light);
    }
}
const HOME_ACTION = 'home-pick ';
/** The action that tells the sky the home (null: none picked). */
function homeAction(home) {
    return `${HOME_ACTION}${home === null ? 'none' : JSON.stringify({ system: home.system, planet: home.planet, name: home.name, colour: home.colour })}`;
}
/** The home an action tells (null: none), or undefined when the action is not one. A broken one reads as none. */
function readHomeAction(action) {
    if (!action.startsWith(HOME_ACTION))
        return undefined;
    const rest = action.slice(HOME_ACTION.length);
    if (rest === 'none')
        return null;
    try {
        const raw = JSON.parse(rest);
        const whole = (v) => typeof v === 'number' && Number.isInteger(v) && v >= 0;
        if (!whole(raw.system) || !whole(raw.planet) || !whole(raw.colour) || typeof raw.name !== 'string')
            return null;
        return { system: raw.system, planet: raw.planet, name: cleanName(raw.name), colour: Math.min(raw.colour, exports.SWATCHES.length - 1) };
    }
    catch {
        return null;
    }
}
/** N1 HOME's word on the map once a home is named (map-marks.ts): `HOME · <NAME>`. */
const homeWord = (name) => (name === '' ? 'HOME' : `HOME · ${name}`);
exports.homeWord = homeWord;
/** The message when HOME's sky was dealt again since the pick (§15.2): the pick is offered back, the name kept. */
exports.REDEALT = "HOME'S SKY WAS RE-DEALT. PICK AGAIN; YOUR NAME IS KEPT.";
/**
 * A kept home against the sky's layout version now: `none` (nothing kept), `kept`, or `redealt` (the pick is dropped and the
 * name and colour kept: a name is never pinned to a different world without the reader).
 */
function homeNow(saved, layout) {
    if (saved === null)
        return { state: 'none', home: null, name: '', colour: exports.SWATCH_START };
    if (saved.layout === layout)
        return { state: 'kept', home: saved, name: saved.name, colour: saved.colour };
    return { state: 'redealt', home: null, name: saved.name, colour: saved.colour };
}
