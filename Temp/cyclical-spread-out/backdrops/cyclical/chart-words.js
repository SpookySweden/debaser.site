"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.charted = charted;
exports.hopsOf = hopsOf;
exports.lyBetween = lyBetween;
exports.sunWords = sunWords;
exports.chartedCount = chartedCount;
exports.systemChart = systemChart;
const chart_1 = require("./chart");
const chart_lines_1 = require("./chart-lines");
const layout_1 = require("./layout");
/** True when sun `k` is on the chart's map: any tier but UNCHARTED, and not an anchor hidden inside the uncharted part. */
function charted(chart, k) {
    return k >= 0 && k < chart.tier.length && chart.tier[k] !== chart_1.TIER.uncharted && !chart.hidden.includes(k);
}
/** True when sun `k` has a lane or a trunk (a trace alone is not a lane). */
function laned(chart, k) {
    for (let i = chart.first[k]; i < chart.first[k + 1]; i += 1)
        if (chart.kind[chart.link[i]] !== chart_1.LINE.trace)
            return true;
    return false;
}
/** True when sun `k` has a trunk line. */
function trunked(chart, k) {
    for (let i = chart.first[k]; i < chart.first[k + 1]; i += 1)
        if (chart.kind[chart.link[i]] === chart_1.LINE.trunk)
            return true;
    return false;
}
/** Lanes away from sun `from` (`hopsFrom`), kept for the one asked last: the hover asks every frame. */
const HOPS = { chart: null, from: -1, hops: new Int16Array(0) };
function hopsOf(chart, from) {
    if (HOPS.chart !== chart || HOPS.from !== from)
        Object.assign(HOPS, { chart, from, hops: (0, chart_1.hopsFrom)(chart, from) });
    return HOPS.hops;
}
/** Light-years between two suns, as `readout.ts`'s `lyWords` writes them (two figures, grouped: `6,400 LY`). */
function lyBetween(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) * layout_1.LY_PER_UNIT;
}
/**
 * The hover of sun `k` (M8's table): `ORRO-7 · DIM SUN · 1 WORLD · 2 LANES AWAY · 6,400 LY`, `KESH · ANCHOR · 7 WORLDS · 4 LANES
 * AWAY · 21,000 LY`, `UNCHARTED SUN · NO LANE`. Lanes away and light-years count from the visited sun `at` (-1: none, and then
 * neither is said); the visited sun itself says YOU ARE HERE. Null when the chart does not hold `k` (the caller says what it did).
 */
function sunWords(chart, suns, k, at) {
    const sun = suns[k];
    if (sun === undefined || k >= chart.tier.length)
        return null;
    if (!charted(chart, k))
        return `${chart_lines_1.CHART_WORDS.uncharted} · ${chart_lines_1.CHART_WORDS.noLane}`;
    // Blind while inside: standing at an uncharted sun, none has a name.
    if (at >= 0 && at < chart.tier.length && !charted(chart, at))
        return chart_lines_1.CHART_WORDS.uncharted;
    const tier = chart.tier[k];
    const what = tier === chart_1.TIER.anchor ? chart_lines_1.CHART_WORDS.anchor : tier === chart_1.TIER.hub ? chart_lines_1.CHART_WORDS.hub : (chart_lines_1.CHART_WORDS.sorts[sun.sort ?? ''] ?? chart_lines_1.CHART_WORDS.sun);
    const words = `${sun.name} · ${what} · ${(0, chart_lines_1.count)(sun.planets.length, chart_lines_1.CHART_WORDS.world)}`;
    const from = at >= 0 && at < chart.tier.length ? suns[at] : undefined;
    if (from === undefined)
        return words;
    if (at === k)
        return `${words} · ${chart_lines_1.CHART_WORDS.youAreHere}`;
    const ly = (0, chart_lines_1.lyText)(lyBetween(from, sun));
    if (tier === chart_1.TIER.outlier || tier === chart_1.TIER.remote)
        return `${words} · ${chart_lines_1.CHART_WORDS.offLanes} · ${ly}`;
    const hops = hopsOf(chart, at)[k];
    return hops > 0 ? `${words} · ${(0, chart_lines_1.count)(hops, chart_lines_1.CHART_WORDS.laneAway)} · ${ly}` : `${words} · ${chart_lines_1.CHART_WORDS.noRoute} · ${ly}`;
}
/**
 * How many charted suns are on show: of the first `shown` (the sky dial; R12: the corner's count follows it), those on the chart's
 * map. A sun past the chart's own (an extra the dial adds) counts when the chart holds it (M4c's twigs), and not before.
 */
function chartedCount(chart, shown = Infinity) {
    let n = 0;
    const most = Math.min(chart.tier.length, shown);
    for (let k = 0; k < most; k += 1)
        if (charted(chart, k))
            n += 1;
    return n;
}
function systemChart(chart, suns, skeleton, at) {
    const sun = suns[at];
    if (sun === undefined || at >= chart.tier.length)
        return null;
    const out = { at: 0, trunk: -1, anchor: 0, to: -1, name: '', lane: -1 };
    if (!charted(chart, at))
        return { ...out, at: 2 };
    const tier = chart.tier[at];
    if (tier === chart_1.TIER.outlier || tier === chart_1.TIER.remote) {
        let best = Infinity;
        for (let j = 0; j < chart.tier.length; j += 1)
            if (j !== at && laned(chart, j) && suns[j] !== undefined)
                best = Math.min(best, lyBetween(sun, suns[j]));
        return { ...out, at: 1, lane: Number.isFinite(best) ? best : -1 };
    }
    out.anchor = tier === chart_1.TIER.anchor ? 1 : 0;
    if (trunked(chart, at) && skeleton !== null)
        out.trunk = trunkOf(skeleton, sun);
    else if (trunked(chart, at))
        out.trunk = 70;
    const hops = hopsOf(chart, at);
    let near = -1;
    for (const a of chart.anchors)
        if (a !== at && charted(chart, a) && hops[a] > 0 && (near < 0 || hops[a] < hops[near]))
            near = a;
    if (near >= 0)
        Object.assign(out, { to: hops[near], name: suns[near]?.name ?? '' });
    return out;
}
/** Which trunk a seat sun is on: its seat is the skeleton's nearest (suns sit within a unit of their seats, M2). */
function trunkOf(skeleton, sun) {
    let best = -1;
    let gap = Infinity;
    skeleton.seats.forEach((s, i) => {
        const d = Math.hypot(s.x - sun.x, s.y - sun.y, s.z - sun.z);
        if (d < gap)
            [best, gap] = [i, d];
    });
    const seat = skeleton.seats[best];
    if (seat === undefined || gap > 2)
        return 70;
    if (seat.role === 'court')
        return 60;
    if (seat.role === 'spur')
        return 50;
    if (seat.role !== 'hub' || seat.arm < 0)
        return 70;
    if (seat.arm === skeleton.lead)
        return 0;
    return 1 + [...new Set(skeleton.trunks.map((t) => t.arm))].filter((arm) => arm !== skeleton.lead).sort((a, b) => a - b).indexOf(seat.arm);
}
