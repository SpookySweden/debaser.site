"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CAP_MINUTES = exports.sinkOf = exports.sinkShare = exports.isBrief = exports.SPIKE_RING = exports.SPIKE_KEPT = exports.SPIKE_TEN = exports.SPIKE_LUMPS_MOST = exports.SPIKE_LUMPS = exports.SPIKE_MINUTES = exports.PAIR_TOUCH = exports.PAIR_CLEAR = exports.CAUGHT_ENDS = exports.CAUGHT_WIDE = exports.CAUGHT_MINUTES = exports.PASS_WIDE = exports.PASS_MINUTES = exports.BRIEF_APART = exports.BRIEF_PER_CYCLE = exports.BRIEF = exports.MOON_FLOOR = exports.SINK_MINUTES = exports.COMET_FAST = exports.COMET_PLANET = exports.APART = exports.FALLS_MOST = exports.MIX = exports.YOUNG_THICK = exports.PER_CYCLE = exports.FATED = void 0;
exports.fadingOf = fadingOf;
exports.fatedOf = fatedOf;
exports.spikeLumps = spikeLumps;
exports.spikeMoons = spikeMoons;
exports.fatedState = fatedState;
exports.cappedOf = cappedOf;
exports.pastOf = pastOf;
exports.comingOf = comingOf;
exports.targetWords = targetWords;
exports.whatWords = whatWords;
const universe_1 = require("../starfieldplus/universe");
const fate_1 = require("./fate");
/** Off: no galaxy has fated crashes (for checks and captures that pin a galaxy dot for dot). */
exports.FATED = { on: true };
/** How many a cycle (Luke: "About every 4 min (Recommended)", 16 in a spiral's 60 minutes; 16 x systems / 224, rounded as the design's table). */
exports.PER_CYCLE = { dwarf: 7, spiral: 16, giant: 22, home: 16 };
/** While the galaxy is young it has twice as many. */
exports.YOUNG_THICK = 2;
/** Each stage's mix, in tenths of a hundred: comet, ring, fall. */
exports.MIX = {
    young: [90, 10, 0],
    burning: [75, 25, 0],
    fading: [55, 25, 20],
};
/** At most this many worlds fall in one galaxy in one cycle (Luke: "rarely"). */
exports.FALLS_MOST = 2;
/** No two events on one body nearer than this share of the cycle. */
exports.APART = 0.1;
/** A comet: into a planet 7 in 10 (else its sun), fast 6 in 10. */
exports.COMET_PLANET = 0.7;
exports.COMET_FAST = 0.6;
/** How long a moon sinks, and a world falls, in real minutes before the moment. */
exports.SINK_MINUTES = { ring: 5, fall: 10 };
/** A moon sinks to this many of its planet's radii. */
exports.MOON_FLOOR = 1.6;
/**
 * V4a: each kind has its own switch, on once it is played: PASS and CAUGHT by V4b (`wander-play.ts`), SPIKE by V4c (`spike-play.ts`). The slots are always
 * worked out for all three, and a kind that is off gives its slots back to the old kinds, so turning one on never moves
 * another's slots (V4b and V4c land in either order). All off, every list is the one it always was, to the bit.
 */
exports.BRIEF = { pass: false, caught: false, spike: true };
/** How many a cycle (section 22.3): wanderers (of which `caught` are held; a dwarf's one is caught 1 cycle in 2) and spikes. */
exports.BRIEF_PER_CYCLE = {
    dwarf: { wanderers: 1, caught: 0.5, spikes: 1 },
    spiral: { wanderers: 3, caught: 1, spikes: 2 },
    giant: { wanderers: 4, caught: 2, spikes: 3 },
    home: { wanderers: 3, caught: 1, spikes: 2 },
};
/** No two brief ones nearer than this share of the cycle (3 minutes of 60), so the clock's cap (CAP_MINUTES) never drops one. */
exports.BRIEF_APART = 0.05;
/** A PASS: about three real minutes (one brightening, one near, one leaving), never nearer than 1.5 outermost orbits. */
exports.PASS_MINUTES = 3;
exports.PASS_WIDE = [1.5, 2.5];
/** A CAUGHT one: held 8 to 20 minutes on an orbit 3 to 6 outermost orbits wide; it leaves 6 in 10, stays 3 in 10, sinks 1 in 10. */
exports.CAUGHT_MINUTES = [8, 20];
exports.CAUGHT_WIDE = [3, 6];
exports.CAUGHT_ENDS = [0.6, 0.9];
/**
 * A sinking end's pair parts by the innermost world's orbit over this, so every world stands 2.4 partings out or more: past
 * the 2.3 where worlds round a close equal pair stay safe (Holman & Wiegert 1999). Only where that parting puts the second
 * sun's middle outside the first's radius (PAIR_TOUCH radii). The drawn worlds stand 2.4 to 5.5 sun radii out, so a wider
 * rule would leave no system able to hold one; how big the pair is drawn is V4b's.
 */
exports.PAIR_CLEAR = 2.4;
exports.PAIR_TOUCH = 1;
/** A SPIKE: 6 to 15 minutes; about 8 lumps bound (the floor one enough for ten moons, of the twelve `debris.ts` throws); 1 to 3 of them last (0 to 2 moons more than before); a ring 1 in 4. */
exports.SPIKE_MINUTES = [6, 15];
exports.SPIKE_LUMPS = 8;
exports.SPIKE_LUMPS_MOST = 12;
exports.SPIKE_TEN = 10;
exports.SPIKE_KEPT = [1, 3];
exports.SPIKE_RING = 0.25;
const BRIEF_KINDS = new Set(['pass', 'caught', 'spike']);
const isBrief = (e) => BRIEF_KINDS.has(e.kind);
exports.isBrief = isBrief;
const STAGE_MIX = (s, fate) => {
    const age = (s - fate.ignite) / Math.max(1e-9, fate.tau);
    if (!(age >= 0))
        return null;
    return age < fate_1.YOUNG_TO ? exports.MIX.young : age < fate_1.BURNING_TO ? exports.MIX.burning : exports.MIX.fading;
};
/** The stretches of the cycle a galaxy's events are dealt over, each with how thick: [from, to, thick]. */
function stretchesOf(fate, home) {
    if (home)
        return [[0, 1, 1]];
    const ignite = fate.ignite;
    if (!(ignite < Infinity) || !(fate.tau > 0))
        return [];
    // (Its whole life, to the moment a hole takes it: past its first burn time it glows on, and things go on happening in it.)
    const end = Math.min(1, Number.isNaN(fate.swallow) ? Infinity : fate.swallow);
    const from = Math.max(0, ignite);
    const young = Math.min(end, ignite + fate_1.YOUNG_TO * fate.tau);
    const out = [];
    if (young > from)
        out.push([from, young, exports.YOUNG_THICK]);
    const burn = Math.max(from, young);
    if (end > burn)
        out.push([burn, end, 1]);
    return out;
}
/** HOME's dot's fading stretch (the only place HOME's falls are dealt), as [from, to]; null when it never fades this cycle. */
function fadingOf(fate) {
    if (!(fate.ignite < Infinity) || !(fate.tau > 0))
        return null;
    const from = Math.max(0, fate.ignite + fate_1.BURNING_TO * fate.tau);
    const to = Math.min(1, fate.ignite + fate.tau, Number.isNaN(fate.swallow) ? Infinity : fate.swallow);
    return to > from ? [from, to] : null;
}
const planetKey = (k, p) => `${k}:${p}`;
/**
 * A galaxy's fated crashes for cycle `n`, sorted by `at`: the same on every machine. `kind` sets how many; `fate` is its dot's
 * life (`ignite`, `tau`, `swallow` as shares), and none are dealt outside its lit life (never unlit or swallowed), twice
 * as thick while young. HOME (Luke: "Every kind") has a burning galaxy's list, dealt over the whole cycle (`fated-live.ts` plays what falls
 * in its lit life), and its falls only inside its own dot's fading stretch (`fadingOf`).
 */
function fatedOf(seed, n, kind, systems, fate, home = false) {
    if (!exports.FATED.on || systems.length === 0)
        return [];
    const base = ((seed * 2654435761) ^ Math.imul(n + 1, 40503) ^ 0x5fa7ed) >>> 0;
    const random = (0, universe_1.seeded)(base);
    const rate = exports.PER_CYCLE[home ? 'home' : kind];
    const stretches = stretchesOf(fate, home);
    const weighed = stretches.reduce((t, [a, b, thick]) => t + (b - a) * thick, 0);
    // Evenly dealt with a jitter: about one every 1/rate of the cycle, the count right on average.
    const count = Math.floor(weighed * rate + random());
    const fading = home ? fadingOf(fate) : null;
    const events = [];
    const last = new Map();
    const taken = new Set();
    const ringed = new Set();
    let falls = 0;
    const free = (key, at) => !taken.has(key) && Math.abs(at - (last.get(key) ?? -Infinity)) >= exports.APART;
    // V4a: which slots the brief ones take (none while BRIEF is off), and what they need to deal.
    const brief = exports.BRIEF.pass || exports.BRIEF.caught || exports.BRIEF.spike ? briefSlots(base, count, weighed, stretches, exports.BRIEF_PER_CYCLE[home ? 'home' : kind]) : new Map();
    for (const [slot, which] of brief)
        if (!exports.BRIEF[which])
            brief.delete(slot);
    const wandered = new Set();
    let aimed = false;
    for (let i = 0; i < count; i += 1) {
        // Each event draws from its own seeded stream (F1, 2026-12-12): one event dealt differently (HOME's fading stretch is
        // its dot's, so a reader at another DETAIL can have a fall where another has a comet) never reshuffles the rest.
        const random = (0, universe_1.seeded)((base ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0);
        // Where along the weighed stretches, then back to the cycle.
        const at = atAlong(((i + random()) / count) * weighed, stretches);
        const takes = brief.get(i);
        if (takes !== undefined) {
            const event = takes === 'spike' ? spikeOf(systems, random, at, !aimed, taken, ringed, free) : wandererOf(systems, random, at, takes, wandered);
            if (event !== null) {
                event.id = `${seed}.${n}.${i}`;
                if (takes === 'spike') {
                    aimed = true;
                    const key = planetKey(event.system, event.planet);
                    last.set(key, at);
                    ringed.add(key);
                }
                else
                    wandered.add(event.system);
                events.push(event);
                continue;
            }
            // (None could be dealt here: the slot is an old kind's, as it always was.)
        }
        const mix = home ? (fading !== null && at >= fading[0] && at < fading[1] ? exports.MIX.fading : exports.MIX.burning) : STAGE_MIX(at, fate);
        if (mix === null)
            continue;
        const roll = random() * 100;
        let want = roll < mix[0] ? 'comet' : roll < mix[0] + mix[1] ? 'ring' : 'fall';
        const from = unit(random);
        const fast = random() < exports.COMET_FAST;
        const pick = random();
        let event = null;
        if (want === 'fall') {
            event = falls < exports.FALLS_MOST ? fallOf(systems, random, at, taken, free) : null;
            if (event === null)
                want = 'ring';
            else
                falls += 1;
        }
        if (want === 'ring') {
            event = ringOf(systems, random, at, taken, ringed, free);
            if (event === null)
                want = 'comet';
        }
        if (want === 'comet')
            event = cometOf(systems, random, at, pick, free);
        if (event === null)
            continue;
        Object.assign(event, { id: `${seed}.${n}.${i}`, from, fast: want === 'comet' ? fast : false });
        const key = event.planet < 0 ? `${event.system}:s` : planetKey(event.system, event.planet);
        last.set(key, at);
        if (event.kind === 'fall')
            taken.add(key);
        if (event.kind === 'ring')
            ringed.add(key);
        events.push(event);
    }
    return events.sort((p, q) => p.at - q.at);
}
/** `w` along the weighed stretches, back to the cycle's share. */
function atAlong(w, stretches) {
    let at = 0;
    for (const [a, b, thick] of stretches) {
        const span = (b - a) * thick;
        if (w <= span)
            return a + w / thick;
        w -= span;
        at = b;
    }
    return at;
}
/**
 * V4a: the slots the brief ones take, by slot index. The floors first (a wanderer, a caught one where there is one; a spike),
 * then the rest in turn; each aimed at an even spread of the list and moved to the nearest slot at least BRIEF_APART from the
 * others, so a short lit life drops the extras, never the floors first. Its own stream: the old kinds' slots draw as before.
 */
function briefSlots(base, count, weighed, stretches, per) {
    const out = new Map();
    if (count <= 0)
        return out;
    const random = (0, universe_1.seeded)((base ^ 0xb81ef0) >>> 0);
    const caught = per.caught >= 1 ? Math.min(per.wanderers, Math.floor(per.caught)) : random() < per.caught ? 1 : 0;
    const wanderers = [...Array(caught).fill('caught'), ...Array(per.wanderers - caught).fill('pass')];
    const want = [];
    for (let j = 0; j < Math.max(wanderers.length, per.spikes); j += 1) {
        if (j < wanderers.length)
            want.push(wanderers[j]);
        if (j < per.spikes)
            want.push('spike');
    }
    const b = want.length;
    // Where each slot falls in the cycle (its own stream's first draw, as fatedOf draws it).
    const ats = Array.from({ length: count }, (_, i) => atAlong(((i + (0, universe_1.seeded)((base ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0)()) / count) * weighed, stretches));
    // An even spread, in a seeded order, so a kind is not always at the same time of the cycle.
    const spots = Array.from({ length: b }, (_, j) => j);
    for (let j = b - 1; j > 0; j -= 1) {
        const k = Math.floor(random() * (j + 1));
        [spots[j], spots[k]] = [spots[k], spots[j]];
    }
    const chosen = [];
    for (let j = 0; j < b; j += 1) {
        const aim = Math.min(count - 1, Math.floor(((spots[j] + 0.5) / b) * count));
        for (let d = 0; d < count; d += 1) {
            const at = [aim - d, aim + d].find((i) => i >= 0 && i < count && !out.has(i) && chosen.every((c) => Math.abs(ats[c] - ats[i]) >= exports.BRIEF_APART));
            if (at === undefined)
                continue;
            out.set(at, want[j]);
            chosen.push(at);
            break;
        }
    }
    return out;
}
const pick = (random, [a, b]) => a + random() * (b - a);
const outermost = (s) => s.planets.reduce((m, p) => Math.max(m, p.a), 0);
/** A PASS or a CAUGHT one: a system with worlds, none passed already this cycle; how near, how long, and a caught one's end. */
function wandererOf(systems, random, at, kind, wandered) {
    const can = systems.flatMap((s, k) => (s.planets.length > 0 && !wandered.has(k) ? [k] : []));
    if (can.length > 0) {
        const k = can[Math.floor(random() * can.length)];
        const s = systems[k];
        const event = bare(at, kind, k, -1, -1, 0);
        event.from = unit(random);
        if (kind === 'pass')
            return Object.assign(event, { minutes: exports.PASS_MINUTES, wide: pick(random, exports.PASS_WIDE), end: 'leaves' });
        const roll = random();
        const inner = s.planets.reduce((m, p) => Math.min(m, p.a), Infinity);
        const pair = inner / exports.PAIR_CLEAR;
        // It sinks only where the pair would stand clear of every world and of each other; otherwise it leaves.
        const end = roll < exports.CAUGHT_ENDS[0] ? 'leaves' : roll < exports.CAUGHT_ENDS[1] ? 'stays' : pair >= exports.PAIR_TOUCH * s.radius ? 'sinks' : 'leaves';
        return Object.assign(event, { minutes: pick(random, exports.CAUGHT_MINUTES), wide: pick(random, exports.CAUGHT_WIDE), end, ...(end === 'sinks' ? { pair } : {}) });
    }
    return null;
}
/** A SPIKE: a fast comet into a moon of a world with moons. The galaxy's first (`aim`) takes the world with the most, with lumps enough for ten. */
function spikeOf(systems, random, at, aim, taken, ringed, free) {
    const open = (k, p) => systems[k].planets[p].moons.length > 0 && !taken.has(planetKey(k, p)) && !ringed.has(planetKey(k, p)) && free(planetKey(k, p), at);
    let k = -1;
    let p = -1;
    if (aim) {
        let most = 0;
        systems.forEach((s, sk) => s.planets.forEach((planet, sp) => {
            if (planet.moons.length > most && open(sk, sp))
                [most, k, p] = [planet.moons.length, sk, sp];
        }));
    }
    else {
        // (From every world that can take one: most worlds have no moons, so a few random tries would often miss them all.)
        // V4c: every world with moons in a seeded order, the first open one taken, so a world taken in one reader's list and
        // not another's (HOME's fading stretch is its dot's, another at another DETAIL) moves the pick only off that world.
        const all = [];
        systems.forEach((s, sk) => s.planets.forEach((planet, sp) => planet.moons.length > 0 && all.push([sk, sp])));
        for (let j = all.length - 1; j > 0; j -= 1) {
            const r = Math.floor(random() * (j + 1));
            [all[j], all[r]] = [all[r], all[j]];
        }
        const first = all.find(([sk, sp]) => open(sk, sp));
        if (first !== undefined)
            [k, p] = first;
    }
    if (k < 0)
        return null;
    const moons = systems[k].planets[p].moons.length;
    const event = bare(at, 'spike', k, p, Math.floor(random() * moons), 0);
    event.from = unit(random);
    event.fast = true;
    const lumps = Math.min(exports.SPIKE_LUMPS_MOST, aim ? Math.max(exports.SPIKE_LUMPS, exports.SPIKE_TEN + 1 - moons) : exports.SPIKE_LUMPS);
    const kept = Math.min(lumps, exports.SPIKE_KEPT[0] + Math.floor(random() * (exports.SPIKE_KEPT[1] - exports.SPIKE_KEPT[0] + 1)));
    return Object.assign(event, { minutes: pick(random, exports.SPIKE_MINUTES), lumps, kept, ringLeft: random() < exports.SPIKE_RING });
}
/** A SPIKE's lumps and their ends, from its id alone (the same for every reader): `kept` last, one joins the ring where one is left, the rest fall, are thrown clear or merge. */
function spikeLumps(e) {
    if (e.kind !== 'spike')
        return [];
    let h = 2166136261;
    for (let i = 0; i < e.id.length; i += 1)
        h = Math.imul(h ^ e.id.charCodeAt(i), 16777619);
    const random = (0, universe_1.seeded)(h >>> 0);
    const ends = ['falls', 'thrown', 'merges'];
    return Array.from({ length: e.lumps ?? 0 }, (_, i) => {
        const end = 0.1 + 0.85 * random();
        const how = ends[Math.floor(random() * ends.length)];
        if (i < (e.kept ?? 0))
            return { end: 1, how: 'stays' };
        if (i === (e.kept ?? 0) && e.ringLeft === true)
            return { end, how: 'ring' };
        return { end, how };
    });
}
/** A world's moon count `u` of the way through a SPIKE (0 its strike, 1 its end; before 0, as it was): the moon gone, its live lumps added. */
function spikeMoons(e, before, u) {
    if (e.kind !== 'spike' || u < 0)
        return before;
    return before - 1 + spikeLumps(e).filter((l) => l.how === 'stays' || l.end > u).length;
}
function unit(random) {
    const z = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z);
    return [r * Math.cos(turn), r * Math.sin(turn), z];
}
const bare = (at, kind, system, planet, moon, floor) => ({ id: '', at, kind, system, planet, moon, from: [0, 0, 1], fast: false, floor });
const TRIES = 16;
function cometOf(systems, random, at, pick, free) {
    for (let t = 0; t < TRIES; t += 1) {
        const k = Math.floor(random() * systems.length);
        const s = systems[k];
        const toPlanet = pick < exports.COMET_PLANET && s.planets.length > 0;
        const p = toPlanet ? Math.floor(random() * s.planets.length) : -1;
        if (free(p < 0 ? `${k}:s` : planetKey(k, p), at))
            return bare(at, 'comet', k, p, -1, 0);
    }
    return null;
}
function ringOf(systems, random, at, taken, ringed, free) {
    for (let t = 0; t < TRIES; t += 1) {
        const k = Math.floor(random() * systems.length);
        const s = systems[k];
        for (let p = 0; p < s.planets.length; p += 1) {
            const planet = s.planets[p];
            const key = planetKey(k, p);
            if (planet.moons.length === 0 || planet.ring || ringed.has(key) || taken.has(key) || !free(key, at))
                continue;
            const moon = planet.moons[0];
            return bare(at, 'ring', k, p, 0, Math.min(0.95, (exports.MOON_FLOOR * planet.radius) / moon.a));
        }
    }
    return null;
}
function fallOf(systems, random, at, taken, free) {
    for (let t = 0; t < TRIES; t += 1) {
        const k = Math.floor(random() * systems.length);
        const s = systems[k];
        let p = 0;
        while (p < s.planets.length && taken.has(planetKey(k, p)))
            p += 1;
        if (s.planets.length - p < 2 || !free(planetKey(k, p), at))
            continue;
        return bare(at, 'fall', k, p, -1, Math.min(0.95, s.radius / s.planets[p].a));
    }
    return null;
}
/** How long an event's sinking takes, as a share of a cycle of `minutes` (a comet: 0). */
const sinkShare = (e, minutes) => (e.kind === 'ring' || e.kind === 'fall' ? exports.SINK_MINUTES[e.kind] / Math.max(1, minutes) : 0);
exports.sinkShare = sinkShare;
/** The sinking orbit's size, as a share of its own, `u` of the way from its start (0) to the moment (1): eased in, so it starts with no step. */
const sinkOf = (u, floor) => 1 - Math.min(1, Math.max(0, u)) ** 2 * (1 - floor);
exports.sinkOf = sinkOf;
/**
 * What is true at share `s` of a cycle of `minutes`: each touched body's state (a moon gone and its planet ringed from `at` on;
 * a world gone from `at` on; and the sinking before it). `stopped`: the reader's own store of stopped events' ids, which are
 * skipped, so a stopped body is on its own rail in this session and after a reload: one state, never two. Comets touch
 * nothing lasting. Pure: the clock dragged back undoes it.
 */
function fatedState(events, s, minutes, stopped = new Set()) {
    const bodies = new Map();
    const rings = new Set();
    for (const e of events) {
        // (V4a: the brief ones touch no body here until V4b and V4c play them; a moon gone with no swarm drawn would be a lie.)
        if ((0, exports.isBrief)(e))
            continue;
        if (e.kind === 'comet' || stopped.has(e.id))
            continue;
        const length = (0, exports.sinkShare)(e, minutes);
        if (s < e.at - length)
            continue;
        const gone = s >= e.at;
        const u = gone ? 1 : length > 0 ? (s - (e.at - length)) / length : 1;
        const key = e.kind === 'ring' ? `${e.system}:${e.planet}:${e.moon}` : planetKey(e.system, e.planet);
        bodies.set(key, { event: e, key, system: e.system, planet: e.planet, moon: e.moon, gone, u, size: gone ? e.floor : (0, exports.sinkOf)(u, e.floor) });
        if (gone && e.kind === 'ring')
            rings.add(planetKey(e.system, e.planet));
    }
    return { bodies, rings };
}
/** The events already behind share `s` (the latest `most`, newest last) and those within `within` minutes ahead (soonest first). */
/** Never nearer than this many minutes of the clock apart (the design's cap: at CYCLE 10, 16 a cycle would be one every 40 s). */
exports.CAP_MINUTES = 2;
/**
 * The list as it plays in a cycle of `minutes`: walking it in time, one nearer than CAP_MINUTES to one kept is left out. The
 * brief ones are walked first (V4a: they must happen), then the rest around them; with none, the plain walk it always was.
 * Pure, so every reader at the same CYCLE plays the same.
 */
function cappedOf(events, minutes) {
    const gap = exports.CAP_MINUTES / Math.max(1e-9, minutes);
    const kept = [];
    const clear = (e) => kept.every((k) => Math.abs(e.at - k.at) >= gap);
    for (const e of events)
        if ((0, exports.isBrief)(e) && clear(e))
            kept.push(e);
    for (const e of events)
        if (!(0, exports.isBrief)(e) && clear(e))
            kept.push(e);
    return events.filter((e) => kept.includes(e));
}
function pastOf(events, s, most = 8) {
    const behind = events.filter((e) => e.at <= s);
    return behind.slice(Math.max(0, behind.length - most));
}
function comingOf(events, s, minutes, within = 10) {
    const ahead = within / Math.max(1, minutes);
    return events.filter((e) => e.at > s && e.at - s <= ahead);
}
/** The words of an event's target: `TOVUM-29 III`, `TOVUM-29` (its sun). */
function targetWords(e, systems) {
    const name = systems[e.system]?.name ?? 'SYSTEM';
    return e.planet < 0 ? name : `${name} ${ROMAN[e.planet] ?? e.planet + 1}`;
}
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
/** What it is, in the marks' words: `A COMET INTO TOVUM-29 III`, `VASK-7 II'S MOON BREAKS INTO A RING`, `VASK-7 I FALLS INTO ITS SUN`. */
function whatWords(e, systems, past) {
    const who = targetWords(e, systems);
    if (e.kind === 'comet')
        return `A COMET INTO ${who}`;
    if (e.kind === 'pass')
        return past ? `A SECOND SUN PASSED ${who}` : `A SECOND SUN PASSES ${who}`;
    if (e.kind === 'caught')
        return past ? `${who} CAUGHT A SECOND SUN` : `${who} IS CATCHING A SECOND SUN`;
    if (e.kind === 'spike')
        return past ? `${who}'S MOON BROKE INTO MOONS` : `${who}'S MOON IS STRUCK`;
    if (e.kind === 'ring')
        return past ? `${who}'S MOON BROKE INTO A RING` : `${who}'S MOON IS BREAKING UP`;
    return past ? `${who} FELL INTO ITS SUN` : `${who} IS FALLING INTO ITS SUN`;
}
