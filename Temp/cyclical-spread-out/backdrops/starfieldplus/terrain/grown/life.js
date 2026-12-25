"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CRUMB = exports.WHOLE = exports.KINDS = exports.smooth = exports.GROWN = void 0;
exports.groundOf = groundOf;
exports.lives = lives;
exports.tidy = tidy;
exports.sweep = sweep;
/**
 * WHO LIVES WHERE (Luke, 2026-12-23: "i want a way of terrain gen that accounts for natural structures and biology and ecosytems"): nothing is set
 * down on the land. A few kinds of life, each by what it needs, and every place goes to the one that lives best there; provinces and their borders are
 * what is left. The laws and their first numbers: `Temp/living-ground/life.cjs` (branch claude/laughing-tesla-a81b0e). This is the law and nothing
 * else: warmth, rain, the lie of the ground and its water in, a kind out. The water is found in `water.ts`; `biome.ts` `biomeAt` asks in place of its
 * table, on a world made with the switch on. Only + - * / and a noise in what decides land, and no draw from a world's own dice.
 */
const noise_1 = require("../noise");
/** The one switch. A world keeps what it was made with (`World.grown`), so a helper thread's copy settles as the page's does. OFF: Luke sees a film first. */
exports.GROWN = { on: false, dunes: false, thirst: { on: false } }; // (`dunes`: dunes.ts, by itself. `thirst`: thirst.ts, whose switch it is.)
/** A place whose water is not known (its rivers not made yet, or a count of a whole world): its rain alone. */
const UNKNOWN = { stream: 0, lake: 0, sea: 0, up: 1, run: () => 1, fp: 1 };
const smooth = (a, b, x) => {
    const v = (x - a) / (b - a);
    const t = v <= 0 ? 0 : v >= 1 ? 1 : v;
    return t * t * (3 - 2 * t);
};
exports.smooth = smooth;
const need = (x, n) => (x <= n[0] || x >= n[3] ? 0 : (0, exports.smooth)(n[0], n[1], x) * (1 - (0, exports.smooth)(n[2], n[3], x)));
/** The slope reed can stand on: water stands on no steeper. */
const FLAT = 0.001;
/**
 * (Moved from the first numbers: grass, wood and reed bear ten degrees more, as these worlds' means run to 50 where the first ground's stayed under 34 and rainforest
 * came out bare; and reed asks for flatter ground, as this land is gentler than that was.)
 * The kinds: `heat` in degrees, `wet` 0 to 1 and over (rain and what the ground holds), `soil` how deep it must root, `steep` the slope it can stand on, `height` how much light it takes from the lower ones. */
exports.KINDS = [
    { name: 'CRUST', heat: [-12, -4, 40, 55], wet: [0.1, 0.15, 0.24, 0.4], soil: [-1, 0, 2, 3], steep: 0.03, height: 0.1 },
    { name: 'MOSS', heat: [-16, -8, 5, 9], wet: [0.12, 0.3, 2, 3], soil: [-1, 0, 2, 3], steep: 0.02, height: 0.2 },
    { name: 'GRASS', heat: [-2, 5, 40, 52], wet: [0.12, 0.26, 0.6, 1], soil: [0.05, 0.2, 2, 3], steep: 0.016, height: 0.45 },
    { name: 'NEEDLE WOOD', heat: [-6, -1, 11, 17], wet: [0.24, 0.38, 1, 1.4], soil: [0.02, 0.16, 2, 3], steep: 0.021, height: 0.9 },
    { name: 'BROADLEAF WOOD', heat: [6, 11, 44, 54], wet: [0.4, 0.58, 1.1, 1.5], soil: [0.2, 0.42, 2, 3], steep: 0.0175, height: 1 },
    { name: 'REED AND PEAT', heat: [-3, 4, 42, 52], wet: [0.72, 0.98, 3, 4], soil: [0.1, 0.3, 2, 3], steep: FLAT, height: 0.7 },
];
/** A place where none lives better than this is bare. */
const BARE = 0.16;
/** `biomeAt`'s slope (radii a radian) in the measure the kinds' numbers were found in (heights a step of 2.35e-4 radians; a height is 0.0012 radii). Round eight hands it three times as steep as the ground is, for its rock's sake: that is taken off again, or woods left every wet hillside bare. */
const SLOPE = 2.35e-4 / 0.0012;
/** `climateAt`'s wetness as the kinds count rain. */
const RAIN = 1.25;
/** From here it is hot (degrees): grass is savanna, wood is jungle where it is wet too, bare ground a hot desert. */
const HOT = 20;
const JUNGLE_WET = 0.56;
/** The ragged edge between two kinds, a noise of each kind's own: its longest wave (radians), how much finer and how much weaker each next one is, how many, how much the first moves a kind's worth. */
const RAG = { wave: 0.11, finer: 2.6, weaker: 0.5, waves: 6, much: 0.1 };
/** The most the waves add up to (what a kind that is behind by more than this can never win back). */
const RAG_MOST = RAG.much / (1 - RAG.weaker);
/** (A wave is there while it is four samples long, whole from eight: a finer one would be crumbs. Coming closer adds bends to an edge and moves none.) */
function ragged(w, k, x, y, z, fp) {
    let wave = RAG.wave;
    let much = RAG.much;
    let sum = 0;
    for (let n = 0; n < RAG.waves && wave > 4 * fp; n += 1) {
        const f = 1 / wave;
        const there = wave >= 8 * fp ? 1 : wave / (4 * fp) - 1;
        sum += much * there * (0, noise_1.snoise)(w.hillNoise, x * f + 17.3 * k + 5.1, y * f - 9.7 * k + 2.3, z * f + 4.9 * n);
        wave /= RAG.finer;
        much *= RAG.weaker;
    }
    return sum;
}
/** Running water drains its banks as well as wetting them: it makes them this wet and no wetter, enough for a wood and too little for reed. Still water has no such end. */
const BANK_WET = 0.7;
/** How wet the ground is, and how deep: rain, and water from below where it lies low by a stream or a shore. (The sea waters only where rain falls too: a desert by the sea is a desert.) */
function groundOf(rain, slope, water) {
    const still = Math.max(water.lake, water.sea * (0, exports.smooth)(0.1, 0.32, rain));
    const low = (1 - (0, exports.smooth)(0, 0.07, water.up)) * (0.2 + 0.7 * (1 - (0, exports.smooth)(0.002, 0.012, slope)));
    const deep = 0.85 - slope * 46 + 0.25 * Math.max(water.stream, still) * (1 - (0, exports.smooth)(0, 0.1, water.up));
    const soil = deep < 0 ? 0 : deep > 1 ? 1 : deep;
    const own = Math.min(1, rain) * (0.62 + 0.4 * soil);
    const banks = Math.max(own, Math.min(BANK_WET, own + low * water.stream));
    // (Only flat ground keeps more than it can drink: on any slope the rest runs off, or a wet shore too steep for reed would drown its woods and lie bare.)
    const shore = own + low * still;
    const kept = shore <= 1 ? shore : 1 + (shore - 1) * (1 - (0, exports.smooth)(FLAT * 0.75, FLAT * 1.25, slope));
    return { wet: Math.min(1.6, Math.max(banks, kept)), soil };
}
exports.WHOLE = new Float64Array(2);
/** How much of the ground is green where the bands' line stands at `m` (counted over four worlds' whole bands: half where neither lives better, all or none from 0.92 on). */
const greenOf = (m) => {
    const share = 0.5 + 0.47 * m + 0.13 * m * m * m;
    return share < 0 ? 0 : share > 1 ? 1 : share;
};
const BELT_COOL = ['COLD_DESERT', 'BELT_1', 'BELT_2', 'BELT_3'];
const BELT_HOT = ['HOT_DESERT', 'BELT_HOT_1', 'BELT_HOT_2', 'BELT_HOT_3'];
const BAND_COOL = ['BAND_1_BARE', 'BAND_1_GREEN', 'BAND_2_BARE', 'BAND_2_GREEN', 'BAND_3_BARE', 'BAND_3_GREEN'];
const BAND_HOT = ['BAND_HOT_1_BARE', 'BAND_HOT_1_GREEN', 'BAND_HOT_2_BARE', 'BAND_HOT_2_GREEN', 'BAND_HOT_3_BARE', 'BAND_HOT_3_GREEN'];
/** How much better one of grass and bare ground may live than the other for the pattern still to be there: its width on the ground follows the rain. */
const BELT = 0.6;
/** The faintest bands, lone dashes far out in the green, are left out. */
const MOST_OF_IT = 0.92;
/** No band this near a river (radians from its edge: a wave), and from half as far again they are whole. */
const BY_WATER = 0.0028;
/**
 * Who lives at a place of a world: `heat` degrees and `rain` 0 to 1 as `climateAt` has them, `slope` as `biomeAt` is handed it. Judged alone, but for
 * its water, and for the pattern plants make where rain falls short (`bands`: thirst.ts, on a world made with it on). The answer is a kind of ground
 * `biome.ts` has today, by name.
 */
function lives(w, x, y, z, heat, rain, slope, water, bands = null) {
    const at = water ?? UNKNOWN;
    const s = (slope * SLOPE) / (w.eight ? 3 : 1);
    const { wet, soil } = groundOf(rain * RAIN, s, at);
    let top = BARE;
    let who = 0;
    let crust = 0;
    let grass = 0;
    for (let k = 0; k < exports.KINDS.length; k += 1) {
        const K = exports.KINDS[k];
        const plain = need(heat, K.heat) * need(wet, K.wet) * need(soil, K.soil) * (1 - (0, exports.smooth)(K.steep * 0.75, K.steep * 1.25, s)) * (0.55 + 0.45 * K.height);
        if (k === 0)
            crust = plain;
        else if (k === 2)
            grass = plain;
        // (The ragged edge is asked for only where it can still decide.)
        if (plain * (1 + RAG_MOST) <= top)
            continue;
        const v = plain * (1 + ragged(w, k, x, y, z, at.fp));
        if (v > top) {
            top = v;
            who = k;
        }
    }
    // THIRST: where grass and bare ground live nearly as well as each other the pattern says which. How much of a wave is green follows the rain: two thirds at the wet end, a half, one third
    // at the dry, then spots, then none. By a river there is none, and where the pattern fades the plain ragged edge comes back.
    if (bands !== null && (who === 0 || who === 2)) {
        const bare = crust > BARE ? crust : BARE;
        const better = (grass - bare) / (grass + bare);
        if (Math.abs(better) < BELT) {
            const pattern = bands(w, x, y, z, at.fp, Math.abs(better) / BELT);
            // (The river is asked for last: most ground too flat for bands never comes to it.)
            const dry = exports.WHOLE[0] > 0 ? (1 - (0, exports.smooth)(0, 0.1, Math.max(at.stream, at.lake))) * (0, exports.smooth)(BY_WATER, BY_WATER * 1.5, at.run()) : 0;
            const whole = dry * exports.WHOLE[0];
            if (whole > 0) {
                const q = better / BELT;
                let line = whole * (0.5 * q + 0.5 * q * q * q * q * q);
                if (whole < 1) {
                    const g = grass * (1 + ragged(w, 2, x, y, z, at.fp));
                    const b = Math.max(BARE, crust * (1 + ragged(w, 0, x, y, z, at.fp)));
                    line += ((1 - whole) * (g - b)) / (g + b) / BELT;
                }
                const over = line + MOST_OF_IT * dry * pattern;
                // ONE LAND AT EVERY HEIGHT: too far off for bands the belt has as much green, evenly (`greenOf`). Nearer each place says both, how green the belt is there and whether a band runs
                // over it, and the picture draws the one out of the other evenly as the bands grow in it (globe.ts `strongAt`): no tile's edge is a line between faint and strong.
                const share = Math.round(4 * greenOf(line / whole));
                if (exports.WHOLE[1] <= 0) {
                    who = share >= 4 ? 2 : 0;
                    if (share > 0 && share < 4)
                        return heat >= HOT ? BELT_HOT[share] : BELT_COOL[share];
                }
                else {
                    who = over > 0 ? 2 : 0;
                    const of = 2 * (share < 1 ? 1 : share > 3 ? 3 : share) - 2 + (over > 0 ? 1 : 0);
                    // (A band's own green right through, and bare ground with no band in it, are what they are from every height.)
                    if (over > 0 ? share < 4 : share > 0)
                        return heat >= HOT ? BAND_HOT[of] : BAND_COOL[of];
                }
            }
        }
    }
    const hot = heat >= HOT;
    if (who === 1)
        return 'TUNDRA';
    if (who === 2)
        return hot ? 'SAVANNA' : 'GRASS';
    if (who === 3)
        return 'BOREAL';
    if (who === 4)
        return hot && wet > JUNGLE_WET ? 'JUNGLE' : 'FOREST';
    if (who === 5)
        return 'WETLAND';
    return hot ? 'HOT_DESERT' : 'COLD_DESERT';
}
/** A patch of fewer samples than this is a crumb: it can nowhere be two samples wide both ways. */
exports.CRUMB = 4;
const seen = new Uint8Array(17 * 17);
const patch = new Int32Array(17 * 17);
/** Past a tile's edge a patch is followed no farther than this (a crumb's own size, and one more to see what lies round it, and as much again for a neighbour's). */
const PAST = 2 * exports.CRUMB;
const WIDE = 17 + 2 * PAST;
/** The kinds as they were before anything was tidied, the tile and round it (NOT_ASKED: not known yet; FACE_END: past the face); and of a patch what is known: 1 it stays, 2 it is a crumb. */
const whole = new Int16Array(WIDE * WIDE);
const stays = new Uint8Array(WIDE * WIDE);
const NOT_ASKED = -2;
const FACE_END = -1;
const small = new Int32Array(exports.CRUMB);
const ROUND = [-WIDE - 1, -WIDE, -WIDE + 1, -1, 1, WIDE - 1, WIDE, WIDE + 1];
let outside = null;
function kindOf(c) {
    let kind = whole[c];
    if (kind === NOT_ASKED) {
        const x = c % WIDE;
        whole[c] = kind = outside === null || x === 0 || x === WIDE - 1 || c < WIDE || c >= WIDE * (WIDE - 1) ? FACE_END : outside(x - PAST, (c - x) / WIDE - PAST);
    }
    return kind;
}
/** Whether the patch a sample lies in stays (it is no crumb itself, or runs on where nobody looks): a crumb goes to life that stays before any other, or two crumbs would trade places. */
function stay(from) {
    if (stays[from] !== 0)
        return stays[from] === 1;
    const own = kindOf(from);
    small[0] = from;
    let size = 1;
    let yes = false;
    for (let n = 0; n < size && !yes; n += 1) {
        for (let d = 0; d < 8 && !yes; d += 1) {
            const c = small[n] + ROUND[d];
            let had = false;
            for (let m = 0; m < size; m += 1)
                if (small[m] === c)
                    had = true;
            if (had)
                continue;
            const kind = kindOf(c);
            if (kind === FACE_END)
                yes = true;
            else if (kind === own) {
                if (size + 1 >= exports.CRUMB)
                    yes = true;
                else {
                    small[size] = c;
                    size += 1;
                }
            }
        }
    }
    for (let n = 0; n < size; n += 1)
        stays[small[n]] = yes ? 1 : 2;
    return yes;
}
const mine = new Int32Array(exports.CRUMB);
const kindsRound = new Int32Array(8 * exports.CRUMB);
const countRound = new Int32Array(8 * exports.CRUMB);
/**
 * No crumbs: in a tile's `side` x `side` kinds of ground a patch of life too small to be one goes to whichever life round it there is most of. Only `living` kinds give way or take over (never water, snow, rock
 * or sand). Every patch is judged on the kinds as they were, never on what another has just become; and one that touches the tile's edge is looked at past it (`past`: the kind at a sample out there; -1: past
 * the face, where the patch is let be). So the tile beside, which has some of the same samples, judges as this one does, and no small lone patches stand along the seams. (With no `past`, those are let be.)
 */
function tidy(kinds, side, living, past = null) {
    seen.fill(0);
    let begun = false;
    for (let s = 0; s < side * side; s += 1) {
        if (seen[s] === 1)
            continue;
        const its = begun ? whole[(((s / side) | 0) + PAST) * WIDE + PAST + (s % side)] : kinds[s];
        if (!living.has(its))
            continue;
        // First within the tile: most patches are large, and nothing outside is asked for them.
        seen[s] = 1;
        patch[0] = s;
        let size = 1;
        for (let n = 0; n < size; n += 1) {
            const x = patch[n] % side;
            const y = (patch[n] - x) / side;
            for (let dy = -1; dy <= 1; dy += 1)
                for (let dx = -1; dx <= 1; dx += 1) {
                    if (x + dx < 0 || y + dy < 0 || x + dx >= side || y + dy >= side)
                        continue;
                    const c = patch[n] + dy * side + dx;
                    if (seen[c] === 1 || (begun ? whole[(y + dy + PAST) * WIDE + PAST + x + dx] : kinds[c]) !== its)
                        continue;
                    seen[c] = 1;
                    patch[size] = c;
                    size += 1;
                }
        }
        if (size >= exports.CRUMB)
            continue;
        if (!begun) {
            begun = true;
            outside = past;
            whole.fill(NOT_ASKED);
            stays.fill(0);
            for (let y = 0; y < side; y += 1)
                for (let x = 0; x < side; x += 1)
                    whole[(y + PAST) * WIDE + x + PAST] = kinds[y * side + x];
        }
        // Then past its edge: is it still too small?
        const inside = size;
        let blind = false;
        for (let n = 0; n < size; n += 1)
            mine[n] = (((patch[n] / side) | 0) + PAST) * WIDE + PAST + (patch[n] % side);
        for (let n = 0; n < size && size < exports.CRUMB && !blind; n += 1) {
            for (let d = 0; d < 8 && size < exports.CRUMB; d += 1) {
                const c = mine[n] + ROUND[d];
                let had = false;
                for (let m = 0; m < size; m += 1)
                    if (mine[m] === c)
                        had = true;
                if (had)
                    continue;
                const kind = kindOf(c);
                if (kind === FACE_END)
                    blind = true;
                else if (kind === its) {
                    mine[size] = c;
                    size += 1;
                }
            }
        }
        if (size >= exports.CRUMB || blind)
            continue;
        let many = 0;
        let best = -1;
        let most = 0;
        for (let n = 0; n < size; n += 1) {
            for (let d = 0; d < 8; d += 1) {
                const c = mine[n] + ROUND[d];
                const kind = kindOf(c);
                if (kind === its || !living.has(kind))
                    continue;
                let at = 0;
                while (at < many && kindsRound[at] !== kind)
                    at += 1;
                if (at === many) {
                    kindsRound[at] = kind;
                    countRound[at] = 0;
                    many += 1;
                }
                countRound[at] += stay(c) ? 100 : 1;
            }
        }
        // (Of two as good as each other the first by number, whoever looks.)
        for (let at = 0; at < many; at += 1) {
            if (countRound[at] < most || (countRound[at] === most && kindsRound[at] > best))
                continue;
            most = countRound[at];
            best = kindsRound[at];
        }
        if (best >= 0)
            for (let n = 0; n < inside; n += 1)
                kinds[patch[n]] = best;
    }
    outside = null;
}
/** REEFS AND RINGS: crumbs of one kind (`only`), up to `larger` times a crumb's size, go to whichever of `living` lies round them most. None that reaches the tile's edge: those samples are the neighbour's too. */
function sweep(kinds, side, living, only, larger) {
    seen.fill(0);
    for (let s = 0; s < side * side; s += 1) {
        const own = kinds[s];
        if (seen[s] === 1 || !living.has(own) || own !== only)
            continue;
        seen[s] = 1;
        patch[0] = s;
        let size = 1;
        let edge = false;
        let best = -1;
        let most = 0;
        const round = new Map();
        for (let n = 0; n < size; n += 1) {
            const x = patch[n] % side;
            const y = (patch[n] - x) / side;
            if (x === 0 || y === 0 || x === side - 1 || y === side - 1)
                edge = true;
            for (let dy = -1; dy <= 1; dy += 1)
                for (let dx = -1; dx <= 1; dx += 1) {
                    if (x + dx < 0 || y + dy < 0 || x + dx >= side || y + dy >= side)
                        continue;
                    const c = patch[n] + dy * side + dx;
                    const kind = kinds[c];
                    if (kind === own) {
                        if (seen[c] === 1)
                            continue;
                        seen[c] = 1;
                        patch[size] = c;
                        size += 1;
                    }
                    else if (size < exports.CRUMB * larger && living.has(kind)) {
                        const many = (round.get(kind) ?? 0) + 1;
                        round.set(kind, many);
                        if (many > most) {
                            most = many;
                            best = kind;
                        }
                    }
                }
        }
        if (!edge && size < exports.CRUMB * larger && best >= 0)
            for (let n = 0; n < size; n += 1)
                kinds[patch[n]] = best;
    }
}
