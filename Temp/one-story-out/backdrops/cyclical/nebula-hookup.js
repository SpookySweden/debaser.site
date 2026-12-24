"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.frontAt = exports.lampOf = void 0;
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
const gas_there_1 = require("./gas-there");
const nebula_deal_1 = require("./nebula-deal");
const purse_1 = require("./purse");
const sun_lives_1 = require("./sun-lives");
const sun_now_1 = require("../starfieldplus/sun-now");
/** HOME's own life in the cycle, as every other galaxy has its (`fate.ts`): it ages like the rest. */
const HOME_LIFE = { from: 0.25, lasts: 0.42 };
/** The kinds that are on. (`reflection`, the blue ones, works too, and waits: the sun that makes one always stands in it, and from there it is an even grey haze.) */
const ON = ['birth', 'dark'];
/** How far on in the cycle before it is asked again which clouds stand (a cloud's age goes on every picture). */
const ASK_AGAIN = 0.0004;
/** A sun as a lamp in a cloud: where it stands in the cloud's block, and its light by its heat (a bigger block has it farther off). */
const lampOf = (s, n) => ({ x: (s.x - n.x) / n.size, y: (s.y - n.y) / n.size, z: (s.z - n.z) / n.size, heat: s.heat, power: (0.04 + 1.1 * s.heat ** 3) * ((150 * (n.kind === 'birth' ? nebula_deal_1.BIRTH.wide : 1)) / n.size) ** 1.2 });
exports.lampOf = lampOf;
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
                return { n, name, made, per: 1 / lasts, making: { kind: n.kind, seed: n.seed, along: n.along, long: n.long, thick: n.thick, dusty: Math.round(n.dusty * 8) / 8, lamps: n.suns.map((k) => (0, exports.lampOf)(crowdAt(n, k) ? { ...systems[k], heat: 1 } : systems[k], n)) } };
            });
        }
        const { how } = sky.sb;
        return { f: mine.f, clouds: stand.map(({ n, name, making, made, per }) => ({ name, making, made, x: n.x, y: n.y, z: n.z, size: n.size, ageAt: (f) => (0, exports.frontAt)(n.age + (f - at) * per), changes: per > 0 && n.kind === 'birth', on: n.suns.map((k) => crowdAt(n, k) || (!(0, loose_1.gone)(sky.sb, k) && how[k] !== powers_1.DWARF && (told === undefined || told.book.born[k] <= mine.f * book_1.STEPS))) })) };
    });
}
