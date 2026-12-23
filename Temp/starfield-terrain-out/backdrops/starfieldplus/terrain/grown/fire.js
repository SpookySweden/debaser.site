"use strict";
/**
 * FIRE AND TIME (docs/lanes/fire-and-time/BRIEF.md, 2026-12-23): the law of ONE fire, whoever lit it: the sky, a hand, a person, lava. No picture and no
 * clock in here: land in, a record in, the moment each place catches out. THINK PLANET HAND's land runs by this same file, a step at a time (`Stepper`).
 *
 * A FIRE IS A RECORD (`Fire`): its places, its moment, who lit it, a number of its own. A place that catches judges each of its eight neighbours ONCE,
 * against a number fixed to the two places and the fire: by the neighbour's fuel (its kind, and how long since it last burnt), its damp and how dry the
 * time is. If it goes over, it arrives after a wait in whole steps, shorter down the wind and uphill, longer aslant. So the step each place catches is the
 * least sum of waits along any way to it: worked out all at once (`atOnce`) or a step at a time (`Stepper`), the same. What a fire reads of the ground
 * is the ground as it was when it STARTED; only water is asked for on arrival.
 *
 * WHOLE NUMBERS ONLY, no sine and no fractions: one leap that tips over in another browser would change a whole fire.
 * A STEP is 4/90 of a world second (four of the hand's land's). Moments are whole steps too (`ticks`).
 * A CELL is 4 x 4 places of a level 11 tile: CELLS to a cube face's side. A COUNTRY is 128 x 128 cells, the ground's unit of keeping.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.Stepper = exports.BLACK = exports.BURNING = exports.cellAt = exports.placeAt = exports.countryAt = exports.countryOf = exports.cellOf = exports.DY = exports.DX = exports.takeOf = exports.HEIGHT = exports.WHO_WORDS = exports.NEVER = exports.REACH = exports.LONGEST = exports.BURNS = exports.BACK = exports.TAKES = exports.KIND = exports.BLOCKS = exports.BLOCK = exports.COUNTRIES = exports.SIDE = exports.CELLS = exports.STEP = exports.ticks = exports.GROWN_FIRE = void 0;
exports.beside = beside;
exports.about = about;
exports.mix = mix;
exports.swell = swell;
exports.fuelOf = fuelOf;
exports.standsAs = standsAs;
exports.waitOf = waitOf;
exports.lay = lay;
exports.atOnce = atOnce;
exports.lightFire = lightFire;
/** The one switch (it works only on a world made with `life.ts` GROWN on). OFF until the picture is there. */
exports.GROWN_FIRE = { on: false };
/** World seconds in whole steps. */
const ticks = (seconds) => Math.floor((seconds * 45) / 2);
exports.ticks = ticks;
exports.STEP = 2 / 45;
/** Cells to a face's side, a country's and a block's side, countries to a face's side, all as powers of two. */
const FACE_BITS = 13;
const SIDE_BITS = 7;
exports.CELLS = 1 << FACE_BITS;
exports.SIDE = 1 << SIDE_BITS;
exports.COUNTRIES = exports.CELLS / exports.SIDE;
const PLACES = exports.SIDE * exports.SIDE;
/** A block of ground, read at once: 16 x 16 cells (a level 9 tile). */
exports.BLOCK = 16;
exports.BLOCKS = exports.SIDE / exports.BLOCK;
exports.KIND = { WATER: 0, BARE: 1, GRASS: 2, NEEDLE: 3, BROAD: 4, REED: 5 };
/** How readily each kind takes fire when it is dry and full grown (of 1024). THE NUMBER TO TUNE: a little more, and fires cross whole provinces. */
exports.TAKES = [0, 0, 455, 470, 415, 215];
/** How much of that the wettest ground takes away (of 1024). */
const DAMP = 563;
/** When each cover is back after a fire (steps): black to 45 world seconds, grass to 200, light young wood to 620. */
exports.BACK = { ash: (0, exports.ticks)(45), grass: (0, exports.ticks)(200), young: (0, exports.ticks)(620) };
/** How long a place glows (steps). */
exports.BURNS = 50;
/** The soonest and the latest a fire gets from a cell to the next; from which step it tires, when it is spent, and its very last step (34 world seconds). */
const NEAR = 4;
const FAR = 34;
const TIRES = 440;
const SPENT = 720;
exports.LONGEST = 760;
/** From how many cells off its beginning a fire of the sky tires, and where it ends: a country's width. A hand's: 12 tiles. */
exports.REACH = { sky: [84, 126], hand: [32, 48] };
/** No specks: a place with fuel whose neighbours have burnt, this many of the eight, goes too, a moment after the last of them. */
const ROUND = 5;
const ROUND_FUEL = 51;
/** Never burnt, or so long ago that it doesn't tell. */
exports.NEVER = -0x40000000;
/** The words that say who. */
exports.WHO_WORDS = { SKY: 'LIGHTNING', HAND: 'A HAND', PERSON: 'SOMEBODY', LAVA: 'LAVA' };
/** A height of 1 (planet.ts) in whole units: the hand's own. */
exports.HEIGHT = 10240;
/** The one door for fuel: a kind and its damp (0 to 1024). */
const takeOf = (kind, damp) => (exports.TAKES[kind] * (1048576 - DAMP * damp)) >> 20;
exports.takeOf = takeOf;
/* ------------------------------------------------------------------ the cells of the cube */
/** Each face's outward axis and its two across, as tiles.ts has them (written out: that file imports this folder's). */
const AXES = [
    [1, 0, 0, 0, 0, -1, 0, 1, 0],
    [-1, 0, 0, 0, 0, 1, 0, 1, 0],
    [0, 1, 0, 1, 0, 0, 0, 0, -1],
    [0, -1, 0, 1, 0, 0, 0, 0, 1],
    [0, 0, 1, 1, 0, 0, 0, 1, 0],
    [0, 0, -1, -1, 0, 0, 0, 1, 0],
];
/** The eight ways to a neighbour: straight ones even, slanting ones odd. */
exports.DX = [1, 1, 0, -1, -1, -1, 0, 1];
exports.DY = [0, 1, 1, 1, 0, -1, -1, -1];
/** Square (x, y) of `n` x `n` on a face, one step over its edge at most, as [face, x, y] of the face it lies on; null past a corner of the cube, where there is none. */
function fold(face, x, y, n) {
    const outX = x < 0 || x >= n;
    const outY = y < 0 || y >= n;
    if (!outX && !outY)
        return [face, x, y];
    if (outX && outY)
        return null;
    const f = AXES[face];
    const a = outX ? (x < 0 ? -n : n) : 2 * x + 1 - n;
    const b = outY ? (y < 0 ? -n : n) : 2 * y + 1 - n;
    const v = [0, 1, 2].map((k) => f[k] * (n - 1) + f[3 + k] * a + f[6 + k] * b);
    const axis = v[0] === n || v[0] === -n ? 0 : v[1] === n || v[1] === -n ? 1 : 2;
    const to = axis * 2 + (v[axis] < 0 ? 1 : 0);
    const g = AXES[to];
    return [to, (v[0] * g[3] + v[1] * g[4] + v[2] * g[5] + n - 1) / 2, (v[0] * g[6] + v[1] * g[7] + v[2] * g[8] + n - 1) / 2];
}
const cellOf = (face, x, y) => (face << (2 * FACE_BITS)) | (y << FACE_BITS) | x;
exports.cellOf = cellOf;
const countryOf = (face, i, j) => (face << 12) | (j << 6) | i;
exports.countryOf = countryOf;
/** The country a cell is in, and its place there. */
const countryAt = (cell) => ((cell >> 26) << 12) | (((cell >> 20) & 63) << 6) | ((cell >> 7) & 63);
exports.countryAt = countryAt;
const placeAt = (cell) => (((cell >> 13) & 127) << 7) | (cell & 127);
exports.placeAt = placeAt;
const cellAt = (country, place) => ((country >> 12) << 26) | ((((country >> 6) & 63) * exports.SIDE + (place >> 7)) << 13) | ((country & 63) * exports.SIDE + (place & 127));
exports.cellAt = cellAt;
/** The neighbour of a cell, over a face's edge too; -1 past a corner of the cube. */
function beside(cell, d) {
    const to = fold(cell >> 26, (cell & 8191) + exports.DX[d], ((cell >> 13) & 8191) + exports.DY[d], exports.CELLS);
    return to === null ? -1 : (0, exports.cellOf)(to[0], to[1], to[2]);
}
const nines = new Map();
/** A country and those about it (nine; eight at a corner of the cube), itself first. */
function about(country) {
    let had = nines.get(country);
    if (had === undefined) {
        const all = [country];
        for (let d = 0; d < 8; d += 1) {
            const to = fold(country >> 12, (country & 63) + exports.DX[d], ((country >> 6) & 63) + exports.DY[d], exports.COUNTRIES);
            if (to !== null)
                all.push((0, exports.countryOf)(to[0], to[1], to[2]));
        }
        had = all;
        nines.set(country, had);
    }
    return had;
}
/** Where a cell lies as seen from a face: on it, or on a face beside it, that one folded flat. */
function flat(face, cell) {
    const on = cell >> 26;
    const x = cell & 8191;
    const y = (cell >> 13) & 8191;
    if (on === face)
        return [x, y];
    const f = AXES[face];
    const g = AXES[on];
    const v = [0, 1, 2].map((k) => g[k] * exports.CELLS + g[3 + k] * (2 * x + 1 - exports.CELLS) + g[6 + k] * (2 * y + 1 - exports.CELLS));
    const of = (k) => v[0] * f[k] + v[1] * f[k + 1] + v[2] * f[k + 2];
    const over = 2 * exports.CELLS - of(0);
    const a = of(3);
    const b = of(6);
    return [((a === exports.CELLS ? over : a === -exports.CELLS ? -over : a) + exports.CELLS - 1) / 2, ((b === exports.CELLS ? over : b === -exports.CELLS ? -over : b) + exports.CELLS - 1) / 2];
}
/* ------------------------------------------------------------------ the numbers */
/** A whole number of 32 bits from three. */
function mix(a, b, c) {
    let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13) ^ b, 0xc2b2ae35);
    h = Math.imul(h ^ (h >>> 16) ^ Math.imul(c, 0x27d4eb2f), 0x165667b1);
    return (h ^ (h >>> 15)) >>> 0;
}
/** 0 to 1024 as `x` goes from `a` to `b`, soft at both ends; every product here is a whole number a double holds. */
function swell(a, b, x) {
    if (x <= a)
        return 0;
    if (x >= b)
        return 1024;
    const n = x - a;
    const d = b - a;
    return Math.floor((1024 * n * n * (3 * d - 2 * n)) / (d * d * d));
}
/** How much fuel stands again so long after a fire (of 1024), a number for each 64 steps: grass, and wood. */
const AGES = (exports.BACK.young >> 6) + 2;
const GRASSES = new Uint16Array(AGES);
const WOODS = new Uint16Array(AGES);
for (let n = 0; n < AGES; n += 1) {
    const grass = swell(exports.BACK.ash, exports.BACK.grass, n * 64);
    GRASSES[n] = grass;
    WOODS[n] = (3 * swell(exports.BACK.ash * 2, exports.BACK.young, n * 64) + grass) >> 2;
}
function fuelOf(kind, age) {
    if (kind < exports.KIND.GRASS || age <= 0)
        return 0;
    const n = age >> 6;
    return n >= AGES ? 1024 : kind === exports.KIND.GRASS ? GRASSES[n] : WOODS[n];
}
/** What a place burnt so long ago stands as: BURNING, BLACK ground, or a KIND. Never more than its ground feeds: grass stays grass, and needle wood comes back as light broadleaf first. */
exports.BURNING = 6;
exports.BLACK = 7;
function standsAs(kind, age) {
    if (kind < exports.KIND.GRASS || age < 0 || age >= exports.BACK.young)
        return kind;
    if (age < exports.BURNS)
        return exports.BURNING;
    if (age < exports.BACK.ash)
        return exports.BLACK;
    if (age < exports.BACK.grass)
        return exports.KIND.GRASS;
    return kind === exports.KIND.NEEDLE ? exports.KIND.BROAD : kind;
}
/** How much the wind helps along each sixteenth of a turn off its own way (256 to a step). */
const WIND = [1664, 1537, 1177, 637, 0, -637, -1177, -1537, -1664, -1537, -1177, -637, 0, 637, 1177, 1537];
/** The steps from a cell to the next: `way` how the neighbour lies to the wind (sixteenths), `rise` how much higher it lies, `own` a number of its own (0 to 127). */
function waitOf(way, slant, rise, own) {
    const up = rise > 128 ? 768 : rise < -128 ? -768 : rise * 6;
    const wait = ((3328 - WIND[way & 15] - up) * (slant ? 362 : 256) * (192 + own) + 8388608) >> 24;
    return wait < NEAR ? NEAR : wait > FAR ? FAR : wait;
}
/* ------------------------------------------------------------------ a fire's field */
const DELTA = exports.DX.map((x, d) => x + exports.DY[d] * exports.SIDE);
const UNREACHED = -1;
const DROWNED = -2;
/** The most countries one fire may come to (a sky's: nine). */
const MOST = 25;
/** The countries a fire is in, one after another in a few flat arrays, and how to get from any cell to the next. A place here: (which country << 14) | its place there. */
class Field {
    constructor() {
        this.at = new Int16Array(PLACES * 9);
        this.round = new Uint8Array(PLACES * 9);
        this.last = new Int32Array(PLACES * 9);
        this.n = 0;
        this.countries = [];
        this.pages = [];
        /** For each: how its frame lies to the first cell's face (quarter turns), and where its first cell and its two ways lie there, from the first start. */
        this.turn = [];
        this.lies = [];
        this.may = new Set();
        this.starts = [];
        this.scars = [];
    }
    open(land, fire, scars) {
        this.land = land;
        this.fire = fire;
        this.scars = scars;
        this.n = 0;
        this.countries.length = 0;
        this.pages.length = 0;
        this.turn.length = 0;
        this.lies.length = 0;
        this.may = new Set(fire.starts.flatMap(([cell]) => about((0, exports.countryAt)(cell))));
        const face = fire.starts[0][0] >> 26;
        this.starts = fire.starts.map(([cell]) => flat(face, cell));
    }
    /** The place of a cell here (its country laid out if it is new), or -1 where this fire cannot come. */
    placeOf(cell) {
        const country = (0, exports.countryAt)(cell);
        for (let s = 0; s < this.n; s += 1)
            if (this.countries[s] === country)
                return (s << 14) | (0, exports.placeAt)(cell);
        if (!this.may.has(country) || this.n >= MOST)
            return -1;
        const s = this.n;
        this.n += 1;
        if (this.at.length < this.n * PLACES) {
            const more = (to, from) => (to.set(from), to);
            this.at = more(new Int16Array(MOST * PLACES), this.at);
            this.round = more(new Uint8Array(MOST * PLACES), this.round);
            this.last = more(new Int32Array(MOST * PLACES), this.last);
        }
        this.countries.push(country);
        this.pages.push(this.land.page(country, this.fire.at));
        const face = this.fire.starts[0][0] >> 26;
        const [x0, y0] = flat(face, (0, exports.cellAt)(country, 0));
        const [x1, y1] = flat(face, (0, exports.cellAt)(country, 1));
        const [x2, y2] = flat(face, (0, exports.cellAt)(country, exports.SIDE));
        this.lies.push([x0, y0, x1 - x0, y1 - y0, x2 - x0, y2 - y0]);
        this.turn.push(x1 > x0 ? 0 : y1 > y0 ? 1 : x1 < x0 ? 2 : 3);
        const from = s * PLACES;
        this.at.fill(UNREACHED, from, from + PLACES);
        this.round.fill(0, from, from + PLACES);
        this.last.fill(exports.NEVER, from, from + PLACES);
        for (const scar of this.scars)
            for (const p of scar.burnt.pages)
                if (p.country === country)
                    lay(this.last, from, p, scar.at);
        return (s << 14) | (0, exports.placeAt)(cell);
    }
    /** The neighbour of a place, its ground read; -1 where there is none for this fire. */
    next(k, d) {
        const x = k & 127;
        const y = (k >> 7) & 127;
        const to = x > 0 && x < 127 && y > 0 && y < 127 ? k + DELTA[d] : this.over(k, d);
        if (to >= 0)
            this.read(to);
        return to;
    }
    over(k, d) {
        const x = (k & 127) + exports.DX[d];
        const y = ((k >> 7) & 127) + exports.DY[d];
        if (x >= 0 && x < exports.SIDE && y >= 0 && y < exports.SIDE)
            return k + DELTA[d];
        const cell = beside(this.cell(k), d);
        return cell < 0 ? -1 : this.placeOf(cell);
    }
    read(k) {
        const page = this.pages[k >> 14];
        const block = (((k >> 11) & 7) << 3) | ((k >> 4) & 7);
        if (page.have[block] === 0)
            page.read(block);
    }
    cell(k) {
        return (0, exports.cellAt)(this.countries[k >> 14], k & 16383);
    }
    /** How much is left of a fire this far from where it was lit (of 1024). */
    left(k) {
        const [near, end] = this.fire.who === 'SKY' ? exports.REACH.sky : exports.REACH.hand;
        const l = this.lies[k >> 14];
        const u = k & 127;
        const v = (k >> 7) & 127;
        const x = l[0] + u * l[2] + v * l[4];
        const y = l[1] + u * l[3] + v * l[5];
        let least = end * end;
        for (const s of this.starts) {
            const dx = x - s[0];
            const dy = y - s[1];
            const far = dx * dx + dy * dy;
            if (far <= near * near)
                return 1024;
            if (far < least)
                least = far;
        }
        return Math.floor((1024 * (end * end - least)) / (end * end - near * near));
    }
    /** THE LEAP, judged once, when `k` catches at `step`: the wait until its neighbour `j` does, or 0. */
    leap(k, j, d, step, quench) {
        const page = this.pages[j >> 14];
        const p = j & 16383;
        if (page.take[p] === 0)
            return 0;
        const was = this.last[j];
        const { at, dry, id, wind } = this.fire;
        let c = (((was === exports.NEVER ? page.take[p] : (page.take[p] * fuelOf(page.kind[p], at - was)) >> 10) * dry) >> 10);
        if (step > TIRES)
            c = step >= SPENT ? 0 : Math.floor((c * (SPENT - step)) / (SPENT - TIRES));
        if (c <= 0)
            return 0;
        const a = this.cell(k);
        const b = this.cell(j);
        const r = mix(a < b ? a : b, a < b ? b : a, id) >>> 22;
        // (`left` only takes away, so it is asked for last.)
        if (r >= c || r >= (c * this.left(j)) >> 10)
            return 0;
        // No leap between two waters that meet at a corner.
        if ((d & 1) === 1 && this.water(this.next(k, (d + 7) & 7), step, quench) && this.water(this.next(k, (d + 1) & 7), step, quench))
            return 0;
        const way = wind - 2 * d - 4 * this.turn[k >> 14];
        return waitOf(way, (d & 1) === 1, page.height[p] - this.pages[k >> 14].height[k & 16383], mix(b, 17, 3) >>> 25);
    }
    water(k, step, quench) {
        return k >= 0 && (this.pages[k >> 14].wet[k & 16383] === 1 || (quench !== null && quench(this.cell(k), step)));
    }
    /** Whether a place all but closed in by the fire goes too. */
    alsoGoes(j) {
        const page = this.pages[j >> 14];
        const p = j & 16383;
        if (page.take[p] === 0)
            return false;
        const was = this.last[j];
        return was === exports.NEVER || fuelOf(page.kind[p], this.fire.at - was) > ROUND_FUEL;
    }
}
/** What a fire burnt laid on a country's ground: the last step each of its cells caught (`upTo`: none that caught after it). */
function lay(last, from, p, at, upTo = Infinity) {
    const { cells, steps } = p;
    for (let n = 0; n < cells.length; n += 1) {
        const caught = at + steps[n];
        if (caught > upTo)
            return;
        if (caught > last[from + cells[n]])
            last[from + cells[n]] = caught;
    }
}
/* ------------------------------------------------------------------ all at once */
const field = new Field();
const rows = Array.from({ length: FAR + 1 }, () => []);
let order = new Int32Array(4096);
/** THE WHOLE FIRE AT ONCE. `scars`: the earlier fires it finds. Waits are small whole numbers, so a ring of rows does for a queue. */
function atOnce(land, fire, scars = [], quench = null) {
    const F = field;
    F.open(land, fire, scars);
    for (const row of rows)
        row.length = 0;
    const lit = [...fire.starts].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    let next = 0;
    let waiting = 0;
    let size = 0;
    for (let t = 0; t <= exports.LONGEST && (waiting > 0 || next < lit.length); t += 1) {
        const row = rows[t % (FAR + 1)];
        for (; next < lit.length && lit[next][1] <= t; next += 1) {
            const k = F.placeOf(lit[next][0]);
            if (k < 0)
                continue;
            F.read(k);
            if (!F.alsoGoes(k))
                continue;
            row.push(k);
            waiting += 1;
        }
        waiting -= row.length;
        // (What arrives in this step goes before anything it lights: every wait is a step at least.)
        for (let n = 0; n < row.length; n += 1) {
            const k = row[n];
            if (F.at[k] !== UNREACHED)
                continue;
            if (quench !== null && quench(F.cell(k), t)) {
                F.at[k] = DROWNED;
                continue;
            }
            F.at[k] = t;
            if (size === order.length) {
                const more = new Int32Array(size * 2);
                more.set(order);
                order = more;
            }
            order[size] = k;
            size += 1;
            for (let d = 0; d < 8; d += 1) {
                const j = F.next(k, d);
                if (j < 0 || F.at[j] !== UNREACHED)
                    continue;
                F.round[j] += 1;
                const w = F.leap(k, j, d, t, quench);
                if (w > 0) {
                    rows[(t + w) % (FAR + 1)].push(j);
                    waiting += 1;
                }
                if (F.round[j] === ROUND && F.alsoGoes(j)) {
                    rows[(t + NEAR) % (FAR + 1)].push(j);
                    waiting += 1;
                }
            }
        }
        row.length = 0;
    }
    return gather(F, order, size);
}
/** The places caught, by country, the soonest first. */
function gather(F, caught, size) {
    const count = new Int32Array(F.n);
    for (let n = 0; n < size; n += 1)
        count[caught[n] >> 14] += 1;
    const pages = F.countries.map((country, s) => ({ country, cells: new Uint16Array(count[s]), steps: new Uint16Array(count[s]) }));
    count.fill(0);
    for (let n = 0; n < size; n += 1) {
        const s = caught[n] >> 14;
        pages[s].cells[count[s]] = caught[n] & 16383;
        pages[s].steps[count[s]] = F.at[caught[n]];
        count[s] += 1;
    }
    return { size, pages: pages.filter((p) => p.cells.length > 0) };
}
/* ------------------------------------------------------------------ a step at a time */
/**
 * THE SAME FIRE A STEP AT A TIME, as the hand's land goes: each step looks at every place that fire is on its way to, and keeps for each the soonest step
 * it arrives. `quench` may answer by what has been poured until now.
 */
class Stepper {
    constructor(land, fire, scars = [], quench = null) {
        this.quench = quench;
        /** The step it stands at (-1: not begun). */
        this.step = -1;
        this.F = new Field();
        this.due = new Int16Array(0);
        this.waiting = [];
        this.caught = [];
        this.F.open(land, fire, scars);
    }
    arrives(k, at) {
        if (this.due.length < this.F.at.length) {
            const more = new Int16Array(this.F.at.length);
            more.set(this.due);
            this.due = more;
        }
        // (A country laid out for this fire has no places due yet: nothing of it was ever reached.)
        if (this.due[k] === 0)
            this.waiting.push(k);
        if (this.due[k] === 0 || at + 1 < this.due[k])
            this.due[k] = at + 1;
    }
    /** One step on; how many places caught in it. */
    go() {
        this.step += 1;
        const { F, step, quench } = this;
        if (step > exports.LONGEST)
            return 0;
        for (const [cell, at] of F.fire.starts) {
            if (at !== step)
                continue;
            const k = F.placeOf(cell);
            if (k < 0)
                continue;
            F.read(k);
            if (F.at[k] === UNREACHED && F.alsoGoes(k))
                this.arrives(k, step);
        }
        const now = [];
        let kept = 0;
        for (const k of this.waiting) {
            if (this.due[k] !== step + 1) {
                this.waiting[kept] = k;
                kept += 1;
                continue;
            }
            const drowned = quench !== null && quench(F.cell(k), step);
            F.at[k] = drowned ? DROWNED : step;
            if (!drowned)
                now.push(k);
        }
        this.waiting.length = kept;
        for (const k of now) {
            this.caught.push(k);
            for (let d = 0; d < 8; d += 1) {
                const j = F.next(k, d);
                if (j < 0 || F.at[j] !== UNREACHED)
                    continue;
                F.round[j] += 1;
                const w = F.leap(k, j, d, step, quench);
                if (w > 0)
                    this.arrives(j, step + w);
                if (F.round[j] === ROUND && F.alsoGoes(j))
                    this.arrives(j, step + NEAR);
            }
        }
        return now.length;
    }
    /** Whether it may still go anywhere. */
    get alive() {
        return this.step < exports.LONGEST && (this.waiting.length > 0 || this.F.fire.starts.some(([, at]) => at > this.step));
    }
    /** What has burnt until now. */
    burnt() {
        return gather(this.F, Int32Array.from(this.caught), this.caught.length);
    }
}
exports.Stepper = Stepper;
/* ------------------------------------------------------------------ the record */
/** How dry the time is for a fire that isn't the sky's: the same for everybody, whatever cycle each has set (their clocks differ). */
const DRY_BY_HAND = 870;
/**
 * THE ONE DOOR: a fire at a place, at a moment, by somebody. The sky hands in its own dryness and wind (its fires go by the cycle's time, as days and
 * weather do); for anybody else both follow from the record alone. `why` tells two fires of one moment apart, and is what its number comes from.
 */
function lightFire(place, moment, who, why, sky) {
    const starts = typeof place === 'number' ? [[place, 0]] : place;
    const id = mix(mix(starts[0][0], moment, why), who.length * 256 + who.charCodeAt(0), 0x5f17e) >>> 1;
    return { starts, at: moment, who, id, dry: sky?.dry ?? DRY_BY_HAND, wind: sky?.wind ?? id & 15 };
}
