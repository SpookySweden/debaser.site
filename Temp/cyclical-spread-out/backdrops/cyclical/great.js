"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.thinOf = exports.GREAT = void 0;
exports.findMeetings = findMeetings;
exports.meetingsSoon = meetingsSoon;
exports.meetingsOf = meetingsOf;
exports.keptOf = keptOf;
exports.meetingWords = meetingWords;
const cosmology_1 = require("./cosmology");
const places_1 = require("./places");
const surroundings_1 = require("./surroundings");
const rails_1 = require("./rails");
/**
 * GL2b THE GREAT MEETINGS (GALAXY-LIFE.md sections 12 and 18; the finder is held to `Temp/cyclical/gl2/count2.cjs`, GL2a2).
 * Two live galaxies that COME within `reach` of each other and hold within `outAt` times it for the meeting's own length
 * (section 18.6, THINK OMEGA-STRUCTURE 2026-12-13: not "until one is taken") are a true meeting; then the lighter has merged.
 * `meetingsOf(cycle)` finds every one of a cycle; `keptOf(meetings, policy)` picks the ones the hour will show. Pure: nothing
 * is drawn, nothing read but the rails, no clock, no random (a "random" pick is a hash of the pair).
 *
 * THE RULES (the same as the count's, and held to its numbers):
 *   reach    in TRUE distance (section 6.4): the comoving gap times `widthAt(f)`, OUT AND BACK, so a pair 3 patches apart in the
 *            map is 1 apart at the universe's widest if it is a third as far.
 *   patches  HIGH's, by `patchRailsOf`/`patchesAt`: the same answer at LOW, MEDIUM and HIGH (no dot is read).
 *   comes    a pair counts when it is within reach now and was not at the step before (a pair already within reach at the first
 *            step is the web's own closeness, not a meeting).
 *   one      a galaxy is in one meeting at a time (a merger takes one partner at a time: a knot of 31 is not 465 collisions);
 *            the nearest newly met pairs are matched first, ties by index.
 *   ends     when the pair leaves reach (a flyby: not a meeting), or a hole takes one of them, or at POINT B (held).
 *   fit      it must be able to END before either galaxy is taken: eight minutes long, four from THE TURN (f 0.6). One that
 *            cannot is the hole's own gathering, not counted.
 *   tally    A both galaxies lit when they met; B one lights within 0.02 of the cycle after; C they meet in the dark.
 *   place    the higher of the pair's (void, thread, knot); major: the smaller's weight at least a third of the larger's
 *            (SURROUND's weights).
 *
 * THE COST: it steps the rails four times a minute (the count's own steps, so the numbers are the count's exactly) and keeps
 * every list in typed arrays: no Map of pairs, one grid hash a step, the previous step's pairs held by their lower galaxy.
 */
exports.GREAT = {
    /** The reach, in patch widths (spacing of HIGH's lattice at POINT B's size). Not settled with Luke: 1 is the count's middle. */
    reach: 1,
    /** A meeting holds while the pair stays within this many reaches (in at 1, out beyond 1.5: an edge wobble is not two). */
    outAt: 1.5,
    /** Which meetings get the full show (Luke 2026-12-13, to the T1 sheet: "Big and gassy, thinned (Recommended)"): 'gassy' is
     *  18.5's rule (the lighter at least a spiral, one of the two lit under `gas`, and the B's), all thinned by `thin`
     *  (GALAXY-LIFE 19). The others:
     *  'all'; 'early'; a fraction under 1, a share by lot (every B kept); 1 or more, a count a cycle. */
    keep: 'gassy',
    /** "Still has gas": the younger of the two lit for under this (shares of the cycle: ten minutes). */
    gas: 10 / 60,
    /** The one seeded share that thins them (B's too), so about 40 at most run at once: over 20 cycles
     *  the worst is 37 at once, the median 25, at minute 23 to 28 (Temp/cyclical/gl2/thin-share2.cjs). Gas is the stand-in
     *  "lit under ten minutes" until UV1c; when FORM's gas comes in, this share is set again. */
    thin: 0.2,
    /** The same for a cycle that gathers gently (`rails.ts` GENTLE): side by side in their threads, three times as many galaxies light as they meet
     *  (the B's), so this share of them comes to today's number, about 40 an hour (Temp/gentle-map/meetings.cjs, nine cycles). */
    thinGentle: 0.06,
    /** Steps a cycle (four a minute); the span searched, from THE SPREAD's end to POINT B. */
    steps: 240,
    from: 0.08,
    until: 0.85,
    /** A meeting's length in the hour (shares of the cycle): eight minutes, four from `shortFrom`. */
    long: 8 / 60,
    short: 4 / 60,
    shortFrom: 0.6,
    /** B: lights within this of the cycle after the meeting begins. */
    lightWithin: 0.02,
    /** 'early': the weight is 1 until `fallFrom`, then falls in a line to `lateWeight` at `until`. */
    fallFrom: 0.45,
    lateWeight: 0.1,
};
const near = (d, span) => (d > span / 2 ? d - span : d < -span / 2 ? d + span : d);
const WEIGHT = [surroundings_1.SURROUND.weights.dwarf, surroundings_1.SURROUND.weights.spiral, surroundings_1.SURROUND.weights.giant];
const CACHE = new WeakMap();
/** Every true meeting of a cycle, sorted by start, with the flybys and unfit ones counted. Made once a cycle per reach. */
function findMeetings(cycle, reach = exports.GREAT.reach) {
    let byReach = CACHE.get(cycle.ripples);
    if (!byReach) {
        byReach = new Map();
        CACHE.set(cycle.ripples, byReach);
    }
    const kept = byReach.get(reach);
    if (kept)
        return kept;
    const run = searching(cycle, reach);
    let step = run.next();
    while (!step.done)
        step = run.next();
    byReach.set(reach, step.value);
    BUILDING.delete(cycle.ripples);
    return step.value;
}
/** The searches under way, one a cycle at the reach it was asked for (a sliced one, `meetingsSoon`). */
const BUILDING = new WeakMap();
/**
 * The true meetings of a cycle if they are ready, else null, building them a slice at a time (GL2b's card: "made in slices
 * under budget"): each call goes on with the search for up to `budgetMs` (by `now`), at least one step, and the finished
 * list is cached as `findMeetings` caches it. The same list as `meetingsOf`, whatever the slices.
 */
function meetingsSoon(cycle, budgetMs, now, reach = exports.GREAT.reach) {
    const done = CACHE.get(cycle.ripples)?.get(reach);
    if (done)
        return done.meetings;
    let building = BUILDING.get(cycle.ripples);
    if (!building || building.reach !== reach) {
        building = { reach, run: searching(cycle, reach) };
        BUILDING.set(cycle.ripples, building);
    }
    const until = now() + budgetMs;
    for (;;) {
        const step = building.run.next();
        if (step.done) {
            let byReach = CACHE.get(cycle.ripples);
            if (!byReach) {
                byReach = new Map();
                CACHE.set(cycle.ripples, byReach);
            }
            byReach.set(reach, step.value);
            BUILDING.delete(cycle.ripples);
            return step.value.meetings;
        }
        if (now() >= until)
            return null;
    }
}
/** The true meetings of a cycle at the one reach (`GREAT.reach` unless given), sorted by start. */
function meetingsOf(cycle, reach = exports.GREAT.reach) {
    return findMeetings(cycle, reach).meetings;
}
function* searching(cycle, reach) {
    const rails = (0, rails_1.patchRailsOf)(cycle);
    const places = (0, places_1.placesOf)(cycle);
    const n = rails.n;
    const spacing = Math.sqrt((rails_1.W * rails_1.H) / n);
    const reachTrue = reach * spacing;
    const holdTrue = reachTrue * exports.GREAT.outAt;
    const first = Math.ceil(exports.GREAT.from * exports.GREAT.steps);
    const last = Math.floor(exports.GREAT.until * exports.GREAT.steps);
    // Pairs within reach, kept by the lower galaxy: `start[i]..start[i+1]` of `with` . Two of them, this step's and the
    // last's; the pairs are found in any order first (`pairLo`, `pairHi`), then sorted by their lower galaxy.
    let capacity = 1 << 16;
    let pairLo = new Int32Array(capacity);
    let pairHi = new Int32Array(capacity);
    let pairIn = new Uint8Array(capacity);
    let curStart = new Int32Array(n + 1);
    let prevStart = new Int32Array(n + 1);
    let curWith = new Int32Array(capacity);
    let prevWith = new Int32Array(capacity);
    let curIn = new Uint8Array(capacity);
    let prevIn = new Uint8Array(capacity);
    const merged = new Uint8Array(n);
    const fillAt = new Int32Array(n);
    const stamp = new Int32Array(n);
    let tick = 0;
    let havePrev = false;
    // The grid: cells cut so a cell is never narrower than the comoving reach, the galaxies in one array in cell order
    // (`sid`, with their places beside them in `sx`, `sy`, so a cell's galaxies are read side by side).
    const widest = widthMax(first, last);
    const mostCells = Math.max(1, Math.floor(rails_1.W / (holdTrue / widest))) * Math.max(1, Math.floor(rails_1.H / (holdTrue / widest)));
    const cellStart = new Int32Array(mostCells + 2);
    const cellOf = new Int32Array(n);
    const sid = new Int32Array(n);
    const sx = new Float64Array(n);
    const sy = new Float64Array(n);
    const open = new Map();
    const busy = new Uint8Array(n);
    const done = [];
    let flybys = 0;
    let unfit = 0;
    const lenAt = (f) => (f >= exports.GREAT.shortFrom ? exports.GREAT.short : exports.GREAT.long);
    const close = (m, held) => {
        busy[m.i] = 0;
        busy[m.j] = 0;
        if (!held) {
            flybys += 1;
            return;
        }
        const len = lenAt(m.start);
        // The lighter (by pull; the second on a tie) has merged into the other: it meets nobody again.
        merged[WEIGHT[places.kind[m.i]] < WEIGHT[places.kind[m.j]] ? m.i : m.j] = 1;
        done.push({ i: m.i, j: m.j, start: m.start, end: m.start + len, len, tally: m.tally, place: places_1.PLACE_IDS[m.place], major: m.major, lighter: m.lighter, youngest: m.youngest });
    };
    for (let s = first; s <= last; s += 1) {
        const f = s / exports.GREAT.steps;
        const p = (0, rails_1.patchesAt)(cycle, rails, f);
        const width = (0, cosmology_1.widthAt)(f);
        const cellSize = holdTrue / width;
        let gc = Math.max(1, Math.floor(rails_1.W / cellSize));
        let gr = Math.max(1, Math.floor(rails_1.H / cellSize));
        if (gc < 3 || gr < 3) {
            gc = 1;
            gr = 1;
        }
        const cells = gc * gr;
        const perX = gc / rails_1.W;
        const perY = gr / rails_1.H;
        cellStart.fill(0, 0, cells + 2);
        for (let a = 0; a < n; a += 1) {
            if (p.gone[a] === 1) {
                cellOf[a] = -1;
                continue;
            }
            // Positions are wrapped into [0, W) by `patchesAt` (a float32 that rounds up to W is the last cell's edge).
            const cx = Math.min(gc - 1, Math.floor(p.x[a] * perX));
            const cy = Math.min(gr - 1, Math.floor(p.y[a] * perY));
            const k = cx * gr + cy;
            cellOf[a] = k;
            cellStart[k + 2] += 1;
        }
        for (let k = 2; k < cells + 2; k += 1)
            cellStart[k] += cellStart[k - 1];
        // cellStart[k]..cellStart[k+1] are cell k's galaxies, in index order.
        for (let a = 0; a < n; a += 1) {
            const k = cellOf[a];
            if (k >= 0) {
                const at = cellStart[k + 1]++;
                sid[at] = a;
                sx[at] = p.x[a];
                sy[at] = p.y[a];
            }
        }
        // This step's pairs within reach: each cell with itself and with four of its eight neighbours (the other four see it).
        // A grid under 3 cells across is one cell (every pair is tried: slow, and not met at the reaches in use).
        const limit = holdTrue;
        const w2 = width * width;
        const sure = limit * limit * (1 - 1e-9); // under this squared true distance a pair is surely in; over `unsure`, surely out;
        const unsure = limit * limit * (1 + 1e-9); // between, the hypot decides (the count's own sum)
        const inSure = reachTrue * reachTrue * (1 - 1e-9); // the same for the reach itself (in at 1)
        const inUnsure = reachTrue * reachTrue * (1 + 1e-9);
        const cutoff = cellSize * cellSize * 1.0000001; // the squared comoving reach, a hair over: the hypot below decides
        const halfW = rails_1.W / 2;
        const halfH = rails_1.H / 2;
        let used = 0;
        for (let cx = 0; cx < gc; cx += 1) {
            for (let cy = 0; cy < gr; cy += 1) {
                const c = cx * gr + cy;
                const s0 = cellStart[c];
                const s1 = cellStart[c + 1];
                if (s0 === s1)
                    continue;
                for (let t = 0; t < 5; t += 1) {
                    let t0 = s0;
                    let t1 = s1;
                    if (t > 0) {
                        let nx = t === 1 ? cx : cx + 1;
                        if (nx === gc)
                            nx = 0;
                        let ny = t === 1 ? cy + 1 : cy + t - 3;
                        if (ny === gr)
                            ny = 0;
                        else if (ny < 0)
                            ny = gr - 1;
                        const c2 = nx * gr + ny;
                        if (c2 === c)
                            continue;
                        t0 = cellStart[c2];
                        t1 = cellStart[c2 + 1];
                    }
                    for (let q = s0; q < s1; q += 1) {
                        const ax = sx[q];
                        const ay = sy[q];
                        for (let r = t === 0 ? q + 1 : t0; r < t1; r += 1) {
                            let dx = sx[r] - ax;
                            dx = dx > halfW ? dx - rails_1.W : dx < -halfW ? dx + rails_1.W : dx;
                            let dy = sy[r] - ay;
                            dy = dy > halfH ? dy - rails_1.H : dy < -halfH ? dy + rails_1.H : dy;
                            const d2 = dx * dx + dy * dy;
                            if (d2 > cutoff)
                                continue;
                            const sd = d2 * w2;
                            if (sd > unsure)
                                continue;
                            if (sd >= sure && Math.hypot(dx, dy) * width > limit)
                                continue;
                            if (used === capacity) {
                                capacity *= 2;
                                pairLo = grown(pairLo, capacity);
                                pairHi = grown(pairHi, capacity);
                                pairIn = grown(pairIn, capacity);
                            }
                            pairIn[used] = sd < inSure ? 1 : sd > inUnsure ? 0 : Math.hypot(dx, dy) * width <= reachTrue ? 1 : 0;
                            const g1 = sid[q];
                            const g2 = sid[r];
                            pairLo[used] = g1 < g2 ? g1 : g2;
                            pairHi[used] = g1 < g2 ? g2 : g1;
                            used += 1;
                        }
                    }
                }
            }
        }
        // Sorted by lower galaxy (a counting sort).
        curStart.fill(0);
        for (let q = 0; q < used; q += 1)
            curStart[pairLo[q] + 1] += 1;
        for (let a = 0; a < n; a += 1)
            curStart[a + 1] += curStart[a];
        if (curWith.length < used) {
            curWith = new Int32Array(used * 2);
            curIn = new Uint8Array(used * 2);
        }
        for (let a = 0; a < n; a += 1)
            fillAt[a] = curStart[a];
        for (let q = 0; q < used; q += 1) {
            const at = fillAt[pairLo[q]]++;
            curWith[at] = pairHi[q];
            curIn[at] = pairIn[q];
        }
        // The open ones: held within outAt x reach to their own length (a meeting), or left first (a flyby).
        for (const [key, m] of open) {
            const holds = p.gone[m.i] === 0 && p.gone[m.j] === 0 && isIn(curStart, curWith, m.i, m.j);
            if (holds && f < m.start + lenAt(m.start))
                continue;
            open.delete(key);
            close(m, holds);
        }
        // The pairs that came within reach this step, nearest first, each galaxy into one meeting.
        if (havePrev) {
            const fresh = [];
            for (let a = 0; a < n; a += 1) {
                // A galaxy already in a meeting can take none (and one busy now stays busy for the whole step): skip it and its pairs.
                if (curStart[a] === curStart[a + 1] || busy[a] === 1 || merged[a] === 1)
                    continue;
                tick += 1;
                for (let q = prevStart[a]; q < prevStart[a + 1]; q += 1)
                    if (prevIn[q] === 1)
                        stamp[prevWith[q]] = tick;
                for (let q = curStart[a]; q < curStart[a + 1]; q += 1) {
                    const b = curWith[q];
                    if (curIn[q] === 1 && stamp[b] !== tick && busy[b] === 0 && merged[b] === 0)
                        fresh.push({ a, b, d: Math.hypot(near(p.x[b] - p.x[a], rails_1.W), near(p.y[b] - p.y[a], rails_1.H)) * width });
                }
            }
            fresh.sort((x, y) => x.d - y.d || x.a - y.a || x.b - y.b);
            for (const { a, b } of fresh) {
                if (busy[a] === 1 || busy[b] === 1)
                    continue;
                // It must fit: end before either galaxy is taken (one that cannot is the hole's own gathering).
                if (f + lenAt(f) > Math.min(rails.swallow[a], rails.swallow[b])) {
                    unfit += 1;
                    continue;
                }
                busy[a] = 1;
                busy[b] = 1;
                const litA = rails.ignite[a] <= f;
                const litB = rails.ignite[b] <= f;
                const tally = litA && litB ? 'A' : rails.ignite[a] <= f + exports.GREAT.lightWithin && rails.ignite[b] <= f + exports.GREAT.lightWithin ? 'B' : 'C';
                const ka = places.kind[a];
                const kb = places.kind[b];
                open.set(a * n + b, {
                    i: a,
                    j: b,
                    start: f,
                    tally,
                    place: Math.max(places.place[a], places.place[b]),
                    major: Math.min(WEIGHT[ka], WEIGHT[kb]) / Math.max(WEIGHT[ka], WEIGHT[kb]) >= 1 / 3,
                    lighter: Math.min(ka, kb),
                    youngest: f - Math.max(rails.ignite[a], rails.ignite[b]),
                });
            }
        }
        // This step's pairs become the last step's.
        [prevStart, curStart] = [curStart, prevStart];
        [prevWith, curWith] = [curWith, prevWith];
        [prevIn, curIn] = [curIn, prevIn];
        havePrev = true;
        yield;
    }
    // Any still open at POINT B never reached its own length: not a meeting (nor a flyby).
    done.sort((a, b) => a.start - b.start || a.i - b.i || a.j - b.j);
    return { meetings: done, flybys, unfit };
}
/** The widest the universe's true width gets in the steps searched (the most cells a grid has). */
function widthMax(first, last) {
    let most = 1;
    for (let s = first; s <= last; s += 1)
        most = Math.max(most, (0, cosmology_1.widthAt)(s / exports.GREAT.steps));
    return most;
}
function grown(old, size) {
    const next = new old.constructor(size);
    next.set(old);
    return next;
}
/** Is `b` among galaxy `a`'s pairs in a step's lists? */
function isIn(start, list, a, b) {
    for (let q = start[a]; q < start[a + 1]; q += 1)
        if (list[q] === b)
            return true;
    return false;
}
/** The share that thins cycle `n`'s great meetings. */
const thinOf = (n) => ((0, rails_1.gentleFrom)(n) ? exports.GREAT.thinGentle : exports.GREAT.thin);
exports.thinOf = thinOf;
/**
 * Which meetings the hour shows. 'all' keeps them all; 'early' keeps each with a chance that is 1 until `GREAT.fallFrom` and
 * falls to `GREAT.lateWeight` at POINT B (the chance is a hash of the pair, so the same every time); a number keeps that
 * many (a cycle's worth), the ones whose hash is lowest, so they spread over the hour as the whole does. Sorted by start.
 */
function keptOf(meetings, policy = exports.GREAT.keep, thin = exports.GREAT.thin) {
    if (policy === 'all')
        return meetings;
    const luck = (m) => (0, rails_1.hash)(m.i, m.j, Math.round(m.start * 1e6), 71) / 4294967296;
    if (policy === 'gassy') {
        const gassy = (m) => m.tally === 'A' && m.lighter >= 1 && m.youngest < exports.GREAT.gas;
        // GALAXY-LIFE 19: the B's are thinned with the rest; HOME's meeting is by decree, outside the share (not in this list).
        return meetings.filter((m) => (m.tally === 'B' || gassy(m)) && luck(m) < thin);
    }
    if (policy === 'early') {
        const weight = (f) => f <= exports.GREAT.fallFrom ? 1 : 1 + (exports.GREAT.lateWeight - 1) * Math.min(1, (f - exports.GREAT.fallFrom) / (exports.GREAT.until - exports.GREAT.fallFrom));
        return meetings.filter((m) => luck(m) < weight(m.start));
    }
    // A share (under 1): each kept by its own lot, and every B (a meeting that lights its galaxies is great: 18.5, 18.6).
    if (policy < 1)
        return meetings.filter((m) => m.tally === 'B' || luck(m) < policy);
    const count = Math.max(0, Math.floor(policy));
    if (count >= meetings.length)
        return meetings;
    const ranked = meetings.map((m, at) => ({ at, v: luck(m) })).sort((a, b) => a.v - b.v || a.at - b.at).slice(0, count);
    ranked.sort((a, b) => a.at - b.at);
    return ranked.map((r) => meetings[r.at]);
}
/**
 * GL2b's hover words for one galaxy (patch `patch`) at `f`: its meeting and its taking, as
 * `MEETS A SPIRAL AT MINUTE 41 · A GREAT COLLISION · TAKEN BY KNOT 41'S HOLE AT MINUTE 52`. The meeting said is the one under way, else
 * the next, else the last (`MEETING ... SINCE`, `MEETS ... AT`, `MET ... AT`); a great one is one `kept` holds, the rest are quiet joins
 * (GALAXY-LIFE 18.5). The taking is said until it happens. `minutes` is the cycle's length; a minute is counted from 0.
 */
function meetingWords(meetings, kept, patch, f, minutes, kindOf, takenAt, hole) {
    const minute = (x) => Math.floor(x * minutes);
    let pick = null;
    for (const m of meetings) {
        if (m.i !== patch && m.j !== patch)
            continue;
        pick = m;
        if (m.end > f)
            break;
    }
    const parts = [];
    if (pick !== null) {
        const other = `A ${kindOf(pick.i === patch ? pick.j : pick.i).toUpperCase()}`;
        const said = f < pick.start ? `MEETS ${other} AT MINUTE ${minute(pick.start)}` : f < pick.end ? `MEETING ${other} SINCE MINUTE ${minute(pick.start)}` : `MET ${other} AT MINUTE ${minute(pick.start)}`;
        parts.push(said, kept.has(pick) ? 'A GREAT COLLISION' : 'A QUIET JOIN');
    }
    if (f < takenAt)
        parts.push(`TAKEN${hole === null ? '' : ` BY ${hole}`} AT MINUTE ${minute(takenAt)}`);
    return parts.join(' · ');
}
