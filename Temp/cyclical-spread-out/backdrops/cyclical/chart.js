"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TIER = exports.LINE = exports.LANES = exports.EXTRAS_PER_PIECE = exports.CHART = void 0;
exports.legSeconds = legSeconds;
exports.chartOf = chartOf;
exports.chartSteps = chartSteps;
exports.hopsFrom = hopsFrom;
exports.routeOf = routeOf;
/**
 * GALAXY MEANING part M4, THE CHART (thinker OMEGA-STRUCTURE, `GALAXY-MEANING.md` "PART M4", 2026-12-12; Luke: "You chart
 * it", "Always on, one key"): which suns of a galaxy are joined, and how. The skeleton (M1) says where the trunks and the
 * anchors are; the layout (M2) puts a sun on every seat; the chart joins the suns that result.
 * PORTABLE: pure, no clock, no random, no browser: the same layout and skeleton give the same chart on every machine.
 *
 * - LANE: a sun to each of its `near` nearest, if at most `reach` apart, no third sun inside the ball the two span (in a
 *   spiral or a dwarf read in the disc's plane, so lanes seen from above do not cross; in a giant, a cloud, in space), the
 *   uncharted part (`roughAt`) under `rough` all along it, and no small hole within `clear`. At most `most` a sun (the
 *   longest go).
 * - TRUNK: consecutive seats of a skeleton trunk, whatever the length (still never through the uncharted part).
 * - TRACE: a charted sun with no lane, within `trace` of one that has: one faint lead to the nearest. A laned island that
 *   reaches no anchor gets one too, from its member nearest the anchored web.
 *
 * Nothing draws it yet (M5 and on, behind `CHART.on`), and nothing builds it yet (wave 2: `structure.ts` `buildSteps`).
 * Until then it is written against the two things it needs, `ChartLayout` and `ChartSkeleton`: the layout's version 4
 * and `skeleton.ts` hand those shapes in.
 */
/** The switch every drawn part of GALAXY MEANING sits behind until Luke has seen M0's sheet (off: OMEGA as before). */
exports.CHART = { on: false };
/** M4d (R12): stage two (the dial's extra suns) pauses after every this many of them. */
exports.EXTRAS_PER_PIECE = 16;
/**
 * The lane rules (`GALAXY-MEANING.md` M4's table), in the galaxy's own units. `step`: how far apart the uncharted part is read
 * along a line; `ease`: the units over which M1's `roughAt` climbs from 0 to 1, so between two readings it can rise by no more
 * than the gap over `ease`, and a line kept is under `rough` everywhere along it, not only where it was read.
 */
// `reachGiant` (M4b, R3's rule): a giant's cloud suns stand further apart than a spiral's, so its lanes reach further; the smallest of
// 620 / 720 / 820 that meets M0b's target (OUTLIER at most 15%, at most 40 traces, at most 3.6 lines a sun) is 620.
exports.LANES = { near: 6, reach: 520, reachGiant: 620, most: 5, rough: 0.5, clear: 120, step: 20, ease: 120, trace: 900 };
/** What a line is. */
exports.LINE = { trunk: 0, lane: 1, trace: 2 };
/** What a sun is on the chart (M4's tiers). */
exports.TIER = { anchor: 0, hub: 1, place: 2, outlier: 3, remote: 4, uncharted: 5 };
/** M10's seconds for one leg: a lane `1.4 + 0.5 x length / 250` (at most 3.2), a trunk `0.6 + 0.2 x length / 250`, a trace a lane's times 1.6. */
function legSeconds(kind, length) {
    if (kind === exports.LINE.trunk)
        return 0.6 + (0.2 * length) / 250;
    const lane = Math.min(3.2, 1.4 + (0.5 * length) / 250);
    return kind === exports.LINE.trace ? lane * 1.6 : lane;
}
/** The least distance, squared, from `p` to the segment `u`-`v`. */
function segmentGap2(p, u, v) {
    const [dx, dy, dz] = [v.x - u.x, v.y - u.y, v.z - u.z];
    const across = dx * dx + dy * dy + dz * dz;
    const t = across > 0 ? Math.max(0, Math.min(1, ((p.x - u.x) * dx + (p.y - u.y) * dy + (p.z - u.z) * dz) / across)) : 0;
    const [ex, ey, ez] = [u.x + dx * t - p.x, u.y + dy * t - p.y, u.z + dz * t - p.z];
    return ex * ex + ey * ey + ez * ez;
}
/**
 * True when the uncharted part stays under `LANES.rough` all along `u`-`v`: read every `LANES.step` or less, both ends included,
 * and between two readings `gap` apart it may climb at most to their mean plus `gap / 2 / LANES.ease`.
 */
function clearOfRough(skeleton, u, v) {
    const length = Math.hypot(v.x - u.x, v.y - u.y, v.z - u.z);
    const steps = Math.max(4, Math.ceil(length / exports.LANES.step));
    const rise = length / steps / 2 / exports.LANES.ease;
    if (readings.length <= steps)
        readings = new Float64Array(2 * steps + 2);
    let last = 0;
    for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const r = skeleton.roughAt(u.x + (v.x - u.x) * t, u.y + (v.y - u.y) * t, u.z + (v.z - u.z) * t);
        readings[i] = r; // kept for `clearOfEdge`'s second reading, so no point is read twice
        if (r >= exports.LANES.rough || (i > 0 && (last + r) / 2 + rise >= exports.LANES.rough))
            return false;
        last = r;
    }
    return true;
}
/** The first reading's values, left by `clearOfRough` for the reading that follows it at once (no pause lies between the two). */
let readings = new Float64Array(64);
/**
 * M4d, R12: `clearOfRough` first (so a chart it passed is what it was), then a second reading of the way. The trusted slope of the edge
 * (`LANES.ease`) is true of a plain edge, but across a wound arm the edge is steeper: M1's `roughAt` climbs by at most 1.5 x |arg| / 120 a unit
 * (the easing's steepest part, 1.5), where |arg|, the climb of the edge's argument a unit, is at most 1 / sin(pitch) = 5.24 at the arms' least
 * pitch (11 degrees, `layout.ts` clamps an arm to 11..28) and at most about 6.7 with the arms' differing pitches (an arm's neighbour's gap):
 * 0.084 a unit at the worst. A bump reaching `rough` (0.5, argument 60) needs about 60 / 6.7 = 9 units each side of its crest, so 18 or more wide.
 * Two zero readings 20 apart can hide one (a 19-wide bump between them); two 10 apart cannot. So: every reading `LANES.step / 2` or less
 * (the first reading's points and the midpoints between), and where either end of such a gap is above 0, one more at its middle (every 5 units
 * or less). A line that never comes near the uncharted part or the heart's gulf is read only at the midpoints. It can only refuse a line that
 * truly crosses; the hook-up check's 21 galaxies lose none.
 */
function clearOfEdge(skeleton, u, v) {
    if (!clearOfRough(skeleton, u, v))
        return false;
    const steps = Math.max(4, Math.ceil(Math.hypot(v.x - u.x, v.y - u.y, v.z - u.z) / exports.LANES.step));
    const [dx, dy, dz] = [v.x - u.x, v.y - u.y, v.z - u.z];
    const at = (t) => skeleton.roughAt(u.x + dx * t, u.y + dy * t, u.z + dz * t);
    for (let i = 0; i < steps; i += 1) {
        const [r0, r1] = [readings[i], readings[i + 1]];
        const mid = at((i + 0.5) / steps);
        if (mid >= exports.LANES.rough)
            return false;
        if ((r0 > 0 || mid > 0) && at((i + 0.25) / steps) >= exports.LANES.rough)
            return false;
        if ((mid > 0 || r1 > 0) && at((i + 0.75) / steps) >= exports.LANES.rough)
            return false;
    }
    return true;
}
/** True when no small hole is within `LANES.clear` of `u`-`v` (counted from the hole's edge). */
function clearOfHoles(holes, u, v) {
    for (const h of holes) {
        if (h.giant === true)
            continue;
        const near = exports.LANES.clear + h.r;
        if (segmentGap2(h, u, v) < near * near)
            return false;
    }
    return true;
}
const d2 = (p, q) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2;
/** The same in the disc's plane (x and z; y is a galaxy's thin side in `layout.ts`). */
const flat2 = (p, q) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2;
/** The chart of a laid-out galaxy (M4), made all at once: `chartSteps` run to its end (the checks and the sheet; the build pauses). */
function chartOf(layout, skeleton) {
    const steps = chartSteps(layout, skeleton);
    for (;;) {
        const step = steps.next();
        if (step.done === true)
            return step.value;
    }
}
/**
 * The chart of a laid-out galaxy (M4, M4d R12), in pieces with a pause between: within and after the neighbour search; the trunks (a run each) and lanes (eight each); the traces; then
 * after every `EXTRAS_PER_PIECE` extra suns of stage two; then the arrays and tiers come with the last piece. Each piece is about a
 * millisecond (measured by `Temp/chartsteps/time.cjs`), so the sky never misses a frame for the chart. Nothing is kept between pieces but this
 * walk's own variables: the chart is the same, byte for byte, however it is paused.
 */
function* chartSteps(layout, skeleton) {
    const { systems, holes, seats, charted } = layout;
    // M4c: stage one is the chart of the galaxy's own suns (the first `n`), exactly as before; stage two (below) adds each extra sun's twig.
    const all = systems.length;
    const n = Math.min(all, layout.core ?? all);
    const ok = (k) => charted[k] !== 0;
    const flat = layout.kind !== 'giant';
    // Neighbours from a grid of `reach`-wide cells in the disc's plane: every sun within `reach` of each charted sun (as seen
    // from above where the ball is read so, in space in a giant): all a lane's ball can hold. Nearest in space first.
    const R = layout.kind === 'giant' ? exports.LANES.reachGiant : exports.LANES.reach;
    const cells = new Map();
    const cellOf = (p) => [Math.floor(p.x / R), Math.floor(p.z / R)];
    const cellKey = (i, l) => (i + 4096) * 8192 + (l + 4096);
    for (let k = 0; k < n; k += 1) {
        const [i, l] = cellOf(systems[k]);
        const list = cells.get(cellKey(i, l));
        if (list === undefined)
            cells.set(cellKey(i, l), [k]);
        else
            list.push(k);
    }
    const within = [];
    const gaps = [];
    for (let k = 0; k < n; k += 1) {
        if (k % 40 === 39)
            yield;
        const found = [];
        if (ok(k)) {
            const p = systems[k];
            const [i, l] = cellOf(p);
            gaps.length = 0;
            for (let di = -1; di <= 1; di += 1)
                for (let dl = -1; dl <= 1; dl += 1) {
                    const list = cells.get(cellKey(i + di, l + dl));
                    if (list === undefined)
                        continue;
                    for (const c of list) {
                        if (c === k || (flat ? flat2(p, systems[c]) : d2(p, systems[c])) > R * R)
                            continue;
                        // Nearest in space first (ties by index): an insertion, the lists being short.
                        const gap = d2(p, systems[c]);
                        let at = found.length;
                        found.push(c);
                        gaps.push(gap);
                        while (at > 0 && (gaps[at - 1] > gap || (gaps[at - 1] === gap && found[at - 1] > c))) {
                            found[at] = found[at - 1];
                            gaps[at] = gaps[at - 1];
                            at -= 1;
                        }
                        found[at] = c;
                        gaps[at] = gap;
                    }
                }
        }
        within.push(found);
    }
    yield;
    // The trunks first: consecutive seats of each run, charted at both ends and clear of the uncharted part.
    const lines = [];
    const taken = new Set();
    const pair = (a, b) => Math.min(a, b) * n + Math.max(a, b);
    for (const run of skeleton.trunks) {
        yield;
        for (let i = 0; i + 1 < run.length; i += 1) {
            const [a, b] = [seats[run[i]] ?? -1, seats[run[i + 1]] ?? -1];
            if (a < 0 || b < 0 || a === b || !ok(a) || !ok(b) || taken.has(pair(a, b)))
                continue;
            if (!clearOfEdge(skeleton, systems[a], systems[b]))
                continue;
            taken.add(pair(a, b));
            lines.push({ a, b, kind: exports.LINE.trunk });
        }
    }
    // Lanes: each charted sun to its nearest charted ones, kept if the ball, the holes and the uncharted part allow. The ball
    // is read in the disc's plane (a column through the disc, with the two as its ends), so lanes seen from above do not cross.
    const asked = new Set();
    for (let k = 0; k < n; k += 1) {
        let took = 0;
        for (const c of within[k]) {
            if (took >= exports.LANES.near || d2(systems[k], systems[c]) > R * R)
                break;
            if (!ok(c))
                continue;
            took += 1;
            if (!taken.has(pair(k, c)))
                asked.add(pair(k, c));
        }
    }
    const lanes = [];
    let read = 0;
    for (const key of [...asked].sort((p, q) => p - q)) {
        if ((read += 1) % 8 === 0)
            yield;
        const [a, b] = [Math.floor(key / n), key % n];
        const [u, v] = [systems[a], systems[b]];
        const mid = { x: (u.x + v.x) / 2, y: (u.y + v.y) / 2, z: (u.z + v.z) / 2 };
        const ball = (flat ? flat2(u, v) : d2(u, v)) / 4;
        let empty = true;
        for (const c of within[a]) {
            if (c !== b && (flat ? flat2(systems[c], mid) : d2(systems[c], mid)) < ball) {
                empty = false;
                break;
            }
        }
        if (!empty || !clearOfHoles(holes, u, v) || !clearOfEdge(skeleton, u, v))
            continue;
        lanes.push({ a, b, length: Math.sqrt(d2(u, v)) });
    }
    // At most `most` lanes a sun: the longest go first.
    const lanesAt = new Int16Array(n);
    for (const l of lanes) {
        lanesAt[l.a] += 1;
        lanesAt[l.b] += 1;
    }
    const kept = new Uint8Array(lanes.length).fill(1);
    const longestFirst = lanes.map((_, i) => i).sort((p, q) => lanes[q].length - lanes[p].length || p - q);
    for (const i of longestFirst) {
        const { a, b } = lanes[i];
        if (lanesAt[a] <= exports.LANES.most && lanesAt[b] <= exports.LANES.most)
            continue;
        kept[i] = 0;
        lanesAt[a] -= 1;
        lanesAt[b] -= 1;
    }
    lanes.forEach((l, i) => {
        if (kept[i] === 1)
            lines.push({ a: l.a, b: l.b, kind: exports.LINE.lane });
    });
    yield;
    // Who reaches an anchor by trunks and lanes (with no charted anchor: any charted seat).
    const isSeat = new Uint8Array(all); // 1 a seat, 2 an anchor seat
    const anchors = [];
    const hidden = [];
    for (let s = 0; s < skeleton.seats.length; s += 1) {
        const k = seats[s] ?? -1;
        if (k < 0 || k >= n)
            continue;
        if (!skeleton.seats[s].anchor) {
            if (isSeat[k] === 0)
                isSeat[k] = 1;
        }
        else if (isSeat[k] !== 2) {
            isSeat[k] = 2;
            (ok(k) ? anchors : hidden).push(k);
        }
    }
    anchors.sort((p, q) => p - q);
    hidden.sort((p, q) => p - q);
    const joined = Array.from({ length: all }, () => []);
    for (const l of lines) {
        joined[l.a].push(l.b);
        joined[l.b].push(l.a);
    }
    const reached = new Uint8Array(all);
    const spread = (from) => {
        const queue = from.filter((k) => reached[k] === 0);
        for (const k of queue)
            reached[k] = 1;
        for (let q = 0; q < queue.length; q += 1) {
            for (const c of joined[queue[q]]) {
                if (reached[c] === 0) {
                    reached[c] = 1;
                    queue.push(c);
                }
            }
        }
    };
    const targets = anchors.length > 0 ? anchors : [...isSeat.keys()].filter((k) => isSeat[k] > 0 && ok(k));
    // M4d repair 1 (R12): a galaxy with no charted anchor and no charted seat to start from (a dwarf whose seats all stand in the uncharted part
    // but which has a full web of lanes) starts from its largest group of suns joined by trunks and lanes (ties: the group holding the lowest
    // list place). Its suns are PLACEs; smaller groups get their bridging trace to it, as any island does. No ring, no name: not an anchor.
    if (targets.length === 0) {
        const seen = new Uint8Array(n);
        let best = [];
        for (let k = 0; k < n; k += 1) {
            if (seen[k] === 1 || joined[k].length === 0)
                continue;
            const group = [k];
            seen[k] = 1;
            for (let q = 0; q < group.length; q += 1)
                for (const c of joined[group[q]])
                    if (seen[c] === 0) {
                        seen[c] = 1;
                        group.push(c);
                    }
            if (group.length > best.length)
                best = group;
        }
        targets.push(...best);
    }
    spread(targets);
    const laned = (k) => joined[k].length > 0;
    // Traces: the nearest clear lead within `trace`, from a lone sun to a laned one, and from an island to the anchored web.
    const leadFrom = (k, to) => {
        const near = [];
        for (let c = 0; c < n; c += 1) {
            if (c === k || !ok(c) || !to(c))
                continue;
            const gap = d2(systems[k], systems[c]);
            if (gap <= exports.LANES.trace * exports.LANES.trace)
                near.push({ c, gap });
        }
        near.sort((p, q) => p.gap - q.gap || p.c - q.c);
        for (const lead of near)
            if (clearOfHoles(holes, systems[k], systems[lead.c]) && clearOfEdge(skeleton, systems[k], systems[lead.c]))
                return lead;
        return null;
    };
    const traces = [];
    const islandOf = new Int32Array(n).fill(-1);
    for (let k = 0; k < n; k += 1) {
        if (!ok(k) || reached[k] === 1 || islandOf[k] >= 0)
            continue;
        yield;
        if (!laned(k)) {
            const lead = leadFrom(k, laned);
            if (lead !== null)
                traces.push({ a: k, b: lead.c });
            continue;
        }
        const members = [k];
        islandOf[k] = k;
        for (let q = 0; q < members.length; q += 1)
            for (const c of joined[members[q]])
                if (islandOf[c] < 0) {
                    islandOf[c] = k;
                    members.push(c);
                }
        let bridge = null;
        for (const m of members) {
            const lead = leadFrom(m, (c) => reached[c] === 1);
            if (lead !== null && (bridge === null || lead.gap < bridge.gap))
                bridge = { a: m, c: lead.c, gap: lead.gap };
        }
        if (bridge !== null)
            traces.push({ a: bridge.a, b: bridge.c });
    }
    for (const t of traces) {
        lines.push({ a: t.a, b: t.b, kind: exports.LINE.trace });
        joined[t.a].push(t.b);
        joined[t.b].push(t.a);
    }
    yield;
    // Stage two (M4c, R10): the dial's extra suns, one at a time in list order, each with at most one line to an EARLIER sun that has a
    // trunk or a lane (never a REMOTE sun or one whose only line is a trace): a lane to the nearest within reach that the holes, the
    // uncharted part, the six-line limit and the crossing test (seen from above, against every line so far) allow, else a trace to the
    // nearest within `trace` by a trace's rules, else nothing. Stage one is not read again, so its lines and tiers are what they were.
    const pushed = { farther: 0, toTrace: 0 };
    if (all > n) {
        const solid = new Uint8Array(all); // has a trunk or a lane
        for (const l of lines)
            if (l.kind !== exports.LINE.trace)
                solid[l.a] = solid[l.b] = 1;
        // A twig's way is read as every line's is (M4d): `clearOfEdge`, the coarse reading and then the finer one only near the uncharted part.
        const clearWay = (k, c) => clearOfHoles(holes, systems[k], systems[c]) && clearOfEdge(skeleton, systems[k], systems[c]);
        const crossesAny = (u, v, skip) => {
            const side = (p, q, r) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
            // Two lines whose boxes (seen from above) do not overlap cannot cross: the box test first, so most of the lines cost four comparisons.
            const [loX, hiX, loZ, hiZ] = [Math.min(u.x, v.x), Math.max(u.x, v.x), Math.min(u.z, v.z), Math.max(u.z, v.z)];
            for (const l of lines) {
                if (l.a === skip || l.b === skip)
                    continue;
                const p = systems[l.a];
                const q = systems[l.b];
                if ((p.x < loX && q.x < loX) || (p.x > hiX && q.x > hiX) || (p.z < loZ && q.z < loZ) || (p.z > hiZ && q.z > hiZ))
                    continue;
                if (side(p, q, u) * side(p, q, v) < 0 && side(u, v, p) * side(u, v, q) < 0)
                    return true;
            }
            return false;
        };
        for (let k = n; k < all; k += 1) {
            if (k > n && (k - n) % exports.EXTRAS_PER_PIECE === 0)
                yield;
            if (!ok(k))
                continue;
            const near = [];
            for (let c = 0; c < k; c += 1) {
                if (!ok(c) || solid[c] === 0)
                    continue;
                const gap = d2(systems[k], systems[c]);
                if (gap <= exports.LANES.trace * exports.LANES.trace)
                    near.push({ c, gap });
            }
            near.sort((p, q) => p.gap - q.gap || p.c - q.c);
            let blocked = false;
            let done = false;
            for (const { c, gap } of near) {
                if (gap > R * R)
                    break;
                // The cheap refusals first; the way (holes, uncharted part) is read once for a sun that is taken, and for a refused one only until `blocked` is known.
                if (joined[c].length >= 6 || (flat && crossesAny(systems[k], systems[c], c))) {
                    if (!blocked && clearWay(k, c))
                        blocked = true;
                    continue;
                }
                if (!clearWay(k, c))
                    continue;
                lines.push({ a: c, b: k, kind: exports.LINE.lane });
                joined[c].push(k);
                joined[k].push(c);
                solid[k] = 1;
                if (blocked)
                    pushed.farther += 1;
                done = true;
                break;
            }
            if (done)
                continue;
            if (blocked)
                pushed.toTrace += 1;
            for (const { c } of near) {
                if (!clearWay(k, c))
                    continue;
                lines.push({ a: c, b: k, kind: exports.LINE.trace });
                joined[c].push(k);
                joined[k].push(c);
                break;
            }
        }
    }
    // The chart's arrays.
    const count = lines.length;
    const chart = {
        count,
        a: new Int16Array(count),
        b: new Int16Array(count),
        kind: new Uint8Array(count),
        length: new Float32Array(count),
        seconds: new Float64Array(count),
        first: new Int32Array(all + 1),
        link: new Int32Array(count * 2),
        tier: new Uint8Array(all),
        anchors,
        hidden,
        core: n,
        pushed,
    };
    const at = new Int32Array(all);
    lines.forEach((l, i) => {
        const length = Math.sqrt(d2(systems[l.a], systems[l.b]));
        chart.a[i] = l.a;
        chart.b[i] = l.b;
        chart.kind[i] = l.kind;
        chart.length[i] = length;
        chart.seconds[i] = legSeconds(l.kind, length);
        at[l.a] += 1;
        at[l.b] += 1;
    });
    for (let k = 0; k < all; k += 1)
        chart.first[k + 1] = chart.first[k] + at[k];
    at.fill(0);
    lines.forEach((l, i) => {
        chart.link[chart.first[l.a] + at[l.a]++] = i;
        chart.link[chart.first[l.b] + at[l.b]++] = i;
    });
    // Tiers, judged after the traces (M4b): who reaches an anchor once more, over every line, traces too. A group a trace joins to the
    // web is a place; a sun whose only line is a trace, or a group no line joins to an anchor, is an outlier. A hub is a seat only.
    reached.fill(0);
    spread(targets);
    const placed = (k) => {
        for (let j = chart.first[k]; j < chart.first[k + 1]; j += 1)
            if (chart.kind[chart.link[j]] !== exports.LINE.trace)
                return true;
        return false;
    };
    for (let k = 0; k < all; k += 1) {
        const lined = chart.first[k + 1] > chart.first[k];
        chart.tier[k] = !ok(k)
            ? exports.TIER.uncharted
            : isSeat[k] === 2
                ? exports.TIER.anchor
                : isSeat[k] > 0
                    ? exports.TIER.hub
                    : reached[k] === 1 && placed(k)
                        ? exports.TIER.place
                        : lined
                            ? exports.TIER.outlier
                            : exports.TIER.remote;
    }
    return chart;
}
/** Lines away from sun `k` (every line one, traces too) for the fade and the words; -1 where no line leads. */
function hopsFrom(chart, k) {
    const n = chart.first.length - 1;
    const hops = new Int16Array(n).fill(-1);
    if (k < 0 || k >= n)
        return hops;
    hops[k] = 0;
    const queue = [k];
    for (let q = 0; q < queue.length; q += 1) {
        const s = queue[q];
        for (let j = chart.first[s]; j < chart.first[s + 1]; j += 1) {
            const line = chart.link[j];
            const c = chart.a[line] === s ? chart.b[line] : chart.a[line];
            if (hops[c] < 0) {
                hops[c] = hops[s] + 1;
                queue.push(c);
            }
        }
    }
    return hops;
}
/** Two routes within this many seconds are of equal time (`routeOf`). */
const TIE = 1e-9;
/** The quickest way from sun `from` to sun `to` by the chart's lines; null when either has no line or no way joins them. */
function routeOf(chart, from, to) {
    const n = chart.first.length - 1;
    if (from < 0 || to < 0 || from >= n || to >= n)
        return null;
    if (from === to)
        return { stops: [from], lines: [], seconds: 0 };
    const hasLine = (k) => chart.first[k + 1] > chart.first[k];
    if (!hasLine(from) || !hasLine(to))
        return null;
    const best = new Float64Array(n).fill(Infinity);
    const via = new Int32Array(n).fill(-1);
    const done = new Uint8Array(n);
    // A small binary heap of (seconds, sun).
    const heapT = [];
    const heapK = [];
    const push = (t, k) => {
        let i = heapT.length;
        heapT.push(t);
        heapK.push(k);
        while (i > 0) {
            const up = (i - 1) >> 1;
            if (heapT[up] <= t)
                break;
            heapT[i] = heapT[up];
            heapK[i] = heapK[up];
            i = up;
        }
        heapT[i] = t;
        heapK[i] = k;
    };
    const pop = () => {
        const top = heapK[0];
        const t = heapT.pop();
        const k = heapK.pop();
        const size = heapT.length;
        if (size > 0) {
            let i = 0;
            for (;;) {
                let down = 2 * i + 1;
                if (down >= size)
                    break;
                if (down + 1 < size && heapT[down + 1] < heapT[down])
                    down += 1;
                if (heapT[down] >= t)
                    break;
                heapT[i] = heapT[down];
                heapK[i] = heapK[down];
                i = down;
            }
            heapT[i] = t;
            heapK[i] = k;
        }
        return top;
    };
    // M4d repair 2 (R12): of two routes of equal time (within a nano-second) the one with fewer stops, then the one through the sun of the lower
    // list place: a route between two suns then does not depend on which other suns exist (the dial's extras), nor on the heap's order.
    const hops = new Int32Array(n);
    best[from] = 0;
    push(0, from);
    while (heapT.length > 0) {
        const s = pop();
        if (done[s] === 1)
            continue;
        done[s] = 1;
        if (s === to)
            break;
        for (let j = chart.first[s]; j < chart.first[s + 1]; j += 1) {
            const line = chart.link[j];
            const c = chart.a[line] === s ? chart.b[line] : chart.a[line];
            if (done[c] === 1)
                continue;
            const t = best[s] + chart.seconds[line];
            if (t < best[c] - TIE) {
                best[c] = t;
                via[c] = line;
                hops[c] = hops[s] + 1;
                push(t, c);
            }
            else if (t <= best[c] + TIE) {
                const through = chart.a[via[c]] === c ? chart.b[via[c]] : chart.a[via[c]];
                if (hops[s] + 1 < hops[c] || (hops[s] + 1 === hops[c] && s < through)) {
                    via[c] = line;
                    hops[c] = hops[s] + 1;
                }
            }
        }
    }
    if (done[to] === 0)
        return null;
    const stops = [to];
    const lines = [];
    for (let k = to; k !== from;) {
        const line = via[k];
        lines.push(line);
        k = chart.a[line] === k ? chart.b[line] : chart.a[line];
        stops.push(k);
    }
    return { stops: stops.reverse(), lines: lines.reverse(), seconds: best[to] };
}
