"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.frontAt = exports.lampOf = exports.wideOf = void 0;
exports.skyLightOn = skyLightOn;
exports.joinNebulae = joinNebulae;
/**
 * NEBULAE, joined to a galaxy: which star-birth and dark clouds stand in it now (`nebula-deal.ts`), as `starfieldplus/nebula/live.ts` draws
 * them. The helper thread works out once which it will ever have; from then on only which stand, and how old each is, is read from the
 * universe's clock: the same for everyone. (Dying suns' shells and blasts are not here yet: no sun goes out on the screen.)
 */
const live_1 = require("../starfieldplus/nebula/live");
const loose_1 = require("../starfieldplus/loose");
const powers_1 = require("../starfieldplus/powers");
const field_1 = require("./field");
const book_1 = require("./book");
const dead_lamps_1 = require("./dead-lamps");
const gas_there_1 = require("./gas-there");
const nebula_deal_1 = require("./nebula-deal");
const purse_1 = require("./purse");
const variety_1 = require("./variety");
const sun_lives_1 = require("./sun-lives");
const sun_now_1 = require("../starfieldplus/sun-now");
/** HOME's own life in the cycle, as every other galaxy has its (`fate.ts`): it ages like the rest. */
const HOME_LIFE = { from: 0.25, lasts: 0.42 };
/** The kinds that are on. (`reflection`, the blue ones, works too, and waits: the sun that makes one always stands in it, and from there it is an even grey haze.) */
const ON = ['birth', 'dark'];
/** How far on in the cycle before it is asked again which clouds stand (a cloud's age goes on every picture). */
const ASK_AGAIN = 0.0004;
/** How much more a lamp gives in a smaller block: it is nearer to all of it. */
const wideOf = (n) => ((150 * (n.kind === 'birth' ? nebula_deal_1.BIRTH.wide : 1)) / n.size) ** 1.2;
exports.wideOf = wideOf;
/** A sun as a lamp in a cloud: where it stands in the cloud's block, and its light by its heat (a bigger block has it farther off). */
const lampOf = (s, n) => ({ x: (s.x - n.x) / n.size, y: (s.y - n.y) / n.size, z: (s.z - n.z) / n.size, heat: s.heat, power: (0.04 + 1.1 * s.heat ** 3) * (0, exports.wideOf)(n) });
exports.lampOf = lampOf;
/** The galaxy's own light on a cloud: of all its suns, each by its light and how far off it is (one in the cloud no nearer than its thick of it). */
function skyLightOn(n, suns, radius) {
    let [x, y, z, much, hot, light] = [0, 0, 0, 0, 0, 0];
    for (const s of suns) {
        const [dx, dy, dz] = [s.x - n.x, s.y - n.y, s.z - n.z];
        const gives = 0.04 + 1.1 * s.heat ** 3;
        const far = dx * dx + dy * dy + dz * dz + (0.6 * n.size) ** 2;
        const falls = gives / far;
        x += (dx * falls) / Math.sqrt(far);
        y += (dy * falls) / Math.sqrt(far);
        z += (dz * falls) / Math.sqrt(far);
        much += falls;
        hot += falls * (0, variety_1.kelvinOf)(s.heat);
        light += gives;
    }
    // (Against a place a third of the way out, with all of them about it.)
    return much <= 0 ? [0, 0, 0, 4000, 0.7] : [x / much, y / much, z / much, hot / much, Math.max(0.7, Math.min(1.5, Math.sqrt((much * (0.35 * radius) ** 2) / light)))];
}
/** A cloud's age as its front goes: lit, it has begun; and the last of it is let be. */
const frontAt = (age) => 0.03 + 0.92 * Math.max(0, Math.min(1, age));
exports.frontAt = frontAt;
const JOINED = new WeakMap();
/**
 * Hands `sky` its clouds, at `hour` (a share) of the cycle. `life`: when the galaxy's first suns light and how long it makes suns (shares of the
 * cycle; null: HOME's, or one with no life of its own yet).
 */
function joinNebulae(sky, hour, home, life) {
    // (Past the end of its cycle a galaxy's hour is given as endless.)
    const f = Math.max(0, Math.min(1, hour));
    const { from, lasts } = home || life === null ? HOME_LIFE : { from: life.ignite, lasts: life.tau };
    // SUNS LIVE AND DIE: its clouds are its crowds' and its gas is what its suns have left, once its book is written (`suns-hookup.ts`); till then none is shown, and never the stand-in's.
    const lived = (0, sun_now_1.livedBy)(sky);
    const waits = sun_now_1.SUNS_LIVE.on && !home && life !== null && Number.isFinite(from) && lived === null;
    const fate = `${from}/${lasts}${lived === null ? '' : '/told'}${waits ? '/waits' : ''}`;
    const known = JOINED.get(sky);
    if (known !== undefined && known.fate === fate) {
        known.f = f;
        return;
    }
    const mine = { fate, f };
    JOINED.set(sky, mine);
    const map = sky.portrait?.field;
    if (map === undefined || !Number.isFinite(from) || !Number.isFinite(lasts))
        return;
    if (waits) {
        (0, live_1.standNebulae)(sky, () => null);
        return;
    }
    // (The portrait knows it as a map and no more; it is a `Field`, `structure.ts` makes it.)
    const { kind, seed, radius } = map;
    const field = (0, field_1.fieldFor)(kind, seed, radius, 'young');
    const { systems } = sky;
    const told = lived === null || life === null ? undefined : { book: lived.book, fate: life };
    const lives = told === undefined ? (0, sun_lives_1.standInLives)(systems, field, from, lasts) : (0, book_1.livesOf)(told.book);
    const gas = told === undefined ? (0, gas_there_1.standInGas)(field, lives, systems.length) : (0, purse_1.gasByBook)(told.book, systems, told.fate, field);
    // (What lights a cloud of the book's is the crowd born in it, where the sun of the list that stands for it is, and it shines whatever that one does.)
    const crowdAt = (n, k) => told !== undefined && n.kind === 'birth' && k === n.sun;
    let all = null;
    let asked = false;
    let stand = [];
    let at = Number.NaN;
    (0, live_1.standNebulae)(sky, (helper) => {
        if (all === null) {
            if (!asked) {
                asked = true;
                helper.deal({ field: { kind, seed, radius, stage: 'young' }, suns: systems.map(({ x, y, z, heat, mass }) => ({ x, y, z, heat, mass })), from: lives.from, to: lives.to, lives: systems.map((_, k) => lives.of(k)), seed, ...(told === undefined ? {} : { told }) }, (dealt) => {
                    all = dealt.filter((s) => ON.includes(s.kind));
                });
            }
            return null;
        }
        if (!(Math.abs(mine.f - at) < ASK_AGAIN)) {
            at = mine.f;
            const known = new Map(stand.map((s) => [s.name, s]));
            stand = (0, nebula_deal_1.standingAt)(all, systems, gas, at).map((n) => {
                const name = `${n.kind} ${n.seed}`;
                // (Its dust in eighths: it is made again as its galaxy's first suns die and fill it, and then no more.)
                const made = `${Math.round(n.dusty * 8)}`;
                const was = known.get(name);
                if (was !== undefined && was.made === made)
                    return { ...was, n };
                const lasts = all.find((s) => s.kind === n.kind && s.seed === n.seed)?.lasts ?? Infinity;
                // (DEAD LAMPS: those that will light it as they end, once and for all.)
                const its = all.find((s) => s.kind === n.kind && s.seed === n.seed);
                const dead = !dead_lamps_1.DEAD_LAMPS.on || told === undefined || its === undefined ? [] : (0, dead_lamps_1.guestsOf)(told.book, systems, n, its.from, its.to);
                return { n, name, made, dead, per: 1 / lasts, making: { kind: n.kind, seed: n.seed, along: n.along, long: n.long, thick: n.thick, dusty: Math.round(n.dusty * 8) / 8, lamps: n.suns.map((k) => (0, exports.lampOf)(crowdAt(n, k) ? { ...systems[k], heat: 1 } : systems[k], n)), sky: skyLightOn(n, n.kind === 'dark' ? systems : systems.filter((_, k) => !n.suns.includes(k)), radius) } };
            });
        }
        const { how } = sky.sb;
        /** Whether a sun's end is the book's own: nobody's hand has put it out or taken it away. */
        const itsOwn = (k) => !(0, loose_1.gone)(sky.sb, k) && (how[k] !== powers_1.DWARF || sky.agedDwarf[k] === 1);
        /** The dead suns' part of a cloud: nothing where none is near (and with the switch off). */
        const deadOn = (n, dead) => {
            if (told === undefined || dead.length === 0)
                return {};
            const now = dead.filter((k) => itsOwn(k) && (0, dead_lamps_1.heartNow)(told.book, k, mine.f) > 0);
            return { guests: now.map((k) => `+${k}`).join(''), guestsAt: (f) => dead.filter(itsOwn).flatMap((k) => { const power = (0, dead_lamps_1.heartNow)(told.book, k, f) * (0, exports.wideOf)(n); return power > 0 ? [(0, dead_lamps_1.guestLamp)(systems[k], n, power)] : []; }) };
        };
        return { f: mine.f, clouds: stand.map(({ n, name, making, made, per, dead }) => ({ ...deadOn(n, dead), name, making, made, x: n.x, y: n.y, z: n.z, size: n.size, ageAt: (f) => (0, exports.frontAt)(n.age + (f - at) * per), changes: (per > 0 && n.kind === 'birth') || (told !== undefined && dead.some((k) => (0, dead_lamps_1.heartNow)(told.book, k, mine.f) > 0)), on: n.suns.map((k) => crowdAt(n, k) || (!(0, loose_1.gone)(sky.sb, k) && how[k] !== powers_1.DWARF && (told === undefined || (told.book.born[k] <= mine.f * book_1.STEPS && (!dead_lamps_1.DEAD_LAMPS.on || told.book.dies[k] > mine.f * book_1.STEPS))))) })) };
    });
}
