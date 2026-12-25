"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nebulaeAt = exports.lightOf = exports.BIRTH = exports.HEAVY = exports.STANDS = void 0;
exports.waistOf = waistOf;
exports.allOf = allOf;
exports.standingAt = standingAt;
/**
 * NEBULAE, WHERE AND WHEN (`starfieldplus/nebula/` makes and draws them). None is placed and nothing here is rolled (Luke,
 * 2026-12-22: "they should be emergent phenomena"): each is what gas and suns come to, and both are asked for, never decided here:
 * how much gas is where and when (`Gas`, `gas-there.ts`), and which sun is born and dies when (`Lives`, `sun-lives.ts`).
 *
 * - `dark`: where gas has gathered and no hot sun has eaten it yet; gone when its gas is, or when a sun in it has begun on it.
 * - `birth`: round a sun hot enough to tear gas apart, from when it is born till it has eaten its cloud: the more gas and the
 *   weaker the sun, the longer. (Real ones: apart 1 to 5 million years after their first great suns light, Chevance and others
 *   2020, arXiv:1911.03479.)
 * - `reflection`: round a sun that is bright and not hot enough, in the same gas.
 * - `planetary`: what a sun of middling mass breathed out as it died, thickened round its waist by what went round it.
 * - `remnant`: where a heavy one died; it runs the farther the thinner the gas round it.
 *
 * WHAT IS STILL CHOSEN: `STANDS`, how long each kind stands. A cycle runs 100 billion years in minutes, so a true one would last a
 * thousandth of a second; time is stretched, and by how much is a choice. `seed` goes only to the turbulence inside a cloud.
 *
 * PURE: no clock, no random: the same nebulae for everyone at the same moment.
 */
const makers_1 = require("../starfieldplus/nebula/makers");
const book_1 = require("./book");
const gas_there_1 = require("./gas-there");
const sun_fate_1 = require("./sun-fate");
/** How long each kind stands, in shares of the cycle: the stretch of time (above). A star-birth or reflection cloud's is a middling one's. */
exports.STANDS = { eaten: makers_1.EATEN.lasts, planetary: 0.05, remnant: 0.035 };
/** The mass from which a sun ends in a blast (this galaxy's suns go from 0.6 to 3.2: its heaviest tenth stand for the real ones over 8). */
exports.HEAVY = 2.75;
/** The least gas that makes a cloud thick enough to be dark. */
const GATHERED = 0.12;
/** How many times wider than the gathering of gas it stands in a star-birth cloud is, cold walls and all: what its sun has torn is hot, and pushes the rest out before it (and so it fills the sky of the stars beside it, as a great nebula does). */
exports.BIRTH = { wide: 1.3 };
const hold = (v, least, most) => Math.max(least, Math.min(most, v));
/** What a sun of this heat gives, 1 at the hottest. */
const lightOf = (heat) => 0.04 + 0.96 * heat ** 3;
exports.lightOf = lightOf;
/** How a sun's last breath is shaped: by the greatest thing near round it (a close second sun most, a big near planet a little), along the axis that went round. */
function waistOf(sun) {
    const close = sun.companions?.find((c) => c.role === 'close');
    let waist = 0;
    let rail = null;
    if (close !== undefined) {
        waist = 4 + 9 * Math.min(1, close.mass / sun.mass);
        rail = close.orbit;
    }
    else {
        for (const p of sun.planets ?? []) {
            const pull = 3.4 * Math.min(1, p.radius / 0.8) ** 2 * Math.min(1, 7 / p.a);
            if (pull > waist)
                [waist, rail] = [pull, p];
        }
    }
    if (rail === null)
        return { waist: 0, axis: [0, 1, 0] };
    return { waist, axis: [rail.py * rail.qz - rail.pz * rail.qy, rail.pz * rail.qx - rail.px * rail.qz, rail.px * rail.qy - rail.py * rail.qx] };
}
const KEPT = new WeakMap();
/** All a galaxy will ever have: worked out once from its gas and its suns' lives (a fifth of a second: on the site the helper thread does it). */
function allOf(suns, gas, seed, lives) {
    const known = KEPT.get(lives);
    if (known !== undefined && known.gas === gas && known.suns === suns && known.seed === seed)
        return known.made;
    const made = [];
    const own = (a, b) => (Math.imul(seed ^ 0x3b9ac9ff, 31) + Math.imul(a + 1, 0x9e3779b1) + Math.imul(b, 0x27d4eb2f)) >>> 0;
    const plain = { waist: 0, axis: [0, 1, 0] };
    // (By THE BOOK it is the crowd a sun was born with that lights a cloud, not the one listed sun: so in the order they were born, and one born inside a cloud that stands joins it.)
    const { crowd, end } = lives;
    const order = suns.map((_, k) => k);
    if (crowd !== undefined)
        order.sort((a, b) => (lives.of(a)[0]?.born ?? 9) - (lives.of(b)[0]?.born ?? 9) || a - b);
    const joins = (s, at) => made.some((m) => m.kind === 'birth' && m.from <= at && at < m.to && Math.hypot(s.x - m.x, s.y - m.y, s.z - m.z) < (0.95 * m.size) / exports.BIRTH.wide);
    order.forEach((k) => {
        const s = suns[k];
        lives.of(k).forEach((life, n) => {
            const there = crowd === undefined ? gas.cold(s.x, s.y, s.z, life.born) : crowd(k);
            const kind = crowd !== undefined ? (there >= book_1.GREAT_CROWD / 1000 && !joins(s, life.born) ? 'birth' : null) : s.heat >= makers_1.HOT && there >= makers_1.BORN_IN.hot ? 'birth' : s.heat >= makers_1.BRIGHT && s.heat < makers_1.HOT && there >= makers_1.BORN_IN.bright ? 'reflection' : null;
            if (kind !== null) {
                // Its cloud is the gas it stands in: as big as that reaches, its middle up the slope from the sun, toward the thick of it.
                const shape = (0, gas_there_1.shapeAt)(gas, s.x, s.z, life.born);
                const reach = Math.sqrt(shape.long * shape.wide);
                const size = kind === 'birth' ? exports.BIRTH.wide * hold(1.15 * reach, 90, 180) : hold(0.62 * reach, 50, 100);
                const middle = (0, gas_there_1.uphill)(gas, s.x, s.z, life.born, size * 0.4);
                const thick = Math.min(1, gas.cold(middle.x, 0, middle.z, life.born));
                // (A sun that dies first leaves off: nothing lights its cloud any more.) How long it takes to eat: all the gas there is, by the light there is to eat it.
                const lasts = crowd !== undefined ? exports.STANDS.eaten * hold(thick / Math.max(0.05, there), 0.4, makers_1.EATEN.most) : exports.STANDS.eaten * hold(((thick / 0.4) * (size / exports.BIRTH.wide / 130) ** 3 * 0.6) / (0, exports.lightOf)(s.heat), 0.4, makers_1.EATEN.most);
                made.push({ kind, seed: own(k, n), sun: k, x: middle.x, y: s.y * 0.7, z: middle.z, size, along: shape.along, long: shape.long / shape.wide, thick, ...plain, from: life.born, to: crowd !== undefined ? life.born + lasts : Math.min(life.born + lasts, life.dies), lasts });
            }
            if (!Number.isFinite(life.dies))
                return;
            // (By the book: only what sheds a shell that is lit, or blows up, leaves a cloud.)
            const ends = end?.(k);
            if (ends === sun_fate_1.END.outlives || ends === sun_fate_1.END.fades || ends === sun_fate_1.END.dark)
                return;
            const heavy = ends === undefined ? s.mass >= exports.HEAVY : ends === sun_fate_1.END.blast || ends === sun_fate_1.END.bare;
            const thin = gas.cold(s.x, s.y, s.z, life.dies);
            // (A blast runs the farther the thinner the gas; a sun breathes out the more the heavier it was.)
            const size = heavy ? hold(56 * (0.3 / (0.04 + thin)) ** 0.25, 48, 100) : 20 + 20 * hold((s.mass - 0.6) / 2.1, 0, 1);
            const lasts = heavy ? exports.STANDS.remnant : exports.STANDS.planetary;
            made.push({ kind: heavy ? 'remnant' : 'planetary', seed: own(k, n + 64), sun: k, x: s.x, y: s.y, z: s.z, size, along: 0, long: 1, thick: thin, ...(heavy ? plain : waistOf(s)), from: life.dies, to: life.dies + lasts, lasts });
        });
    });
    // Where gas has gathered: dark, till a sun in it begins to eat it.
    const eaten = made.filter((m) => m.kind === 'birth');
    (0, gas_there_1.gatherings)(gas, lives.from, GATHERED).forEach((g, n) => {
        const size = hold(1.05 * Math.sqrt(g.long * g.wide), 75, 165);
        const first = eaten.reduce((least, m) => (Math.hypot(m.x - g.x, m.z - g.z) < (size + m.size) * 0.6 ? Math.min(least, m.from) : least), Infinity);
        made.push({ kind: 'dark', seed: own(n, 4096), sun: -1, x: g.x, y: 0, z: g.z, size, along: g.along, long: g.long / g.wide, thick: Math.min(1, gas.cold(g.x, 0, g.z, lives.from)), ...plain, from: lives.from, to: first, lasts: Infinity });
    });
    KEPT.set(lives, { gas, suns, seed, made });
    return made;
}
/** The nebulae of a galaxy at the moment `f` of the cycle: what its gas and its suns' lives come to. `seed`: the turbulence, nothing else. */
const nebulaeAt = (suns, gas, seed, lives, f) => standingAt(allOf(suns, gas, seed, lives), suns, gas, f);
exports.nebulaeAt = nebulaeAt;
const IN = new WeakMap();
/** The suns in a cloud's block, its maker first (they stand still: found once). */
function sunsIn(m, suns) {
    let mine = IN.get(m);
    if (mine === undefined) {
        mine = suns.map((_, k) => k).filter((k) => k !== m.sun && Math.hypot(suns[k].x - m.x, suns[k].y - m.y, suns[k].z - m.z) < m.size * 0.95);
        if (m.sun >= 0)
            mine.unshift(m.sun);
        IN.set(m, mine);
    }
    return mine;
}
/** Which of `all` stand at `f`, and how old each is. */
function standingAt(all, suns, gas, f) {
    const dusty = gas.dusty(f);
    const out = [];
    for (const m of all) {
        if (f < m.from || f >= m.to)
            continue;
        // (A dark one is there while its gas is still thick, and has the dust in it to hide anything; a reflection one shines by its dust.)
        if (m.kind === 'dark' && gas.cold(m.x, 0, m.z, f) * Math.min(1, dusty * 4) < GATHERED)
            continue;
        if (m.kind === 'reflection' && dusty <= 0)
            continue;
        out.push({ kind: m.kind, seed: m.seed, sun: m.sun, x: m.x, y: m.y, z: m.z, size: m.size, age: (f - m.from) / m.lasts, suns: sunsIn(m, suns), along: m.along, long: m.long, thick: m.thick, dusty, waist: m.waist, axis: m.axis });
    }
    return out;
}
