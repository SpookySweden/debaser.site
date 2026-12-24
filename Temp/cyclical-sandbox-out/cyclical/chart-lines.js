"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.count = exports.CHART_WORDS = void 0;
exports.lyText = lyText;
exports.galaxyWords = galaxyWords;
exports.trunkWords = trunkWords;
exports.systemWords = systemWords;
/**
 * GALAXY MEANING M8a: the corner's chart words from its numbers (`readout.ts` `whereLine`, in the page; `chart-words.ts` makes the
 * numbers in the sky), and every word the chart says, in one block. No imports but a type, so the page does not carry the chart.
 * Shown only while `CHART.on` (`chart.ts`).
 */
/**
 * Every word the chart says, in one place: the five picks (the sort words; HUB and OFF THE LANES; the trunks' names; no FROM
 * after a lanes-away; YOU ARE HERE) go to Luke with the chart's first capture (M5a part 2), to be judged in place and changed
 * here (the coordinator, 2026-12-18). The table's own words (GALAXY-MEANING.md PART M8) are here too.
 */
exports.CHART_WORDS = {
    /** A sun's sort (M3, `sorts.ts`); one never sorted (HOME's own) is a plain SUN. */
    sorts: { dim: 'DIM SUN', barren: 'BARREN SUN', giants: "GIANTS' SUN", full: 'FULL SUN' },
    sun: 'SUN',
    anchor: 'ANCHOR',
    hub: 'HUB',
    /** A REMOTE or OUTLIER sun, on its hover and in the corner. */
    offLanes: 'OFF THE LANES',
    youAreHere: 'YOU ARE HERE',
    /** Laned, but no line leads from the visited sun to it. */
    noRoute: 'NO ROUTE',
    uncharted: 'UNCHARTED SUN',
    noLane: 'NO LANE',
    noFix: 'UNCHARTED · NO FIX',
    world: ['WORLD', 'WORLDS'],
    laneAway: ['LANE AWAY', 'LANES AWAY'],
    lanesTo: ['LANE', 'LANES'],
    nearestLane: 'NEAREST LANE',
    charted: ['CHARTED SUN', 'CHARTED SUNS'],
    anchors: ['ANCHOR', 'ANCHORS'],
    noAnchors: 'NO ANCHORS',
    /** What the corner calls a galaxy's whole count of suns, by kind (a dwarf's 2 billion, a spiral's 200, a giant's 2 trillion). */
    sunsOf: { dwarf: '2 BILLION', spiral: '200 BILLION', giant: '2 TRILLION' },
    /** Where the visited sun stands: the trunks' names, by `systemChart`'s trunk number. */
    leadTrunk: "ON THE LEAD ARM'S TRUNK",
    /** The other arms in order after the lead arm: `ON THE SECOND ARM'S TRUNK`. */
    armTrunk: (ordinal) => `ON THE ${ordinal} ARM'S TRUNK`,
    ordinals: ['SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH'],
    outerTrunk: "ON THE OUTER ARM'S TRUNK",
    spurTrunk: "ON A SPUR'S TRUNK",
    courtTrunk: "ON THE COURT'S TRUNK",
    /** A trunk with no arm (a giant's tree, a dwarf's). */
    aTrunk: 'ON A TRUNK',
    atAnchor: 'AT AN ANCHOR',
    onLanes: 'ON THE LANES',
};
/** Light-years as `readout.ts`'s `lyWords` writes them under a million (two figures, grouped: `6,400 LY`). */
function lyText(ly) {
    if (ly < 1000)
        return `${Math.round(ly)} LY`;
    const step = 10 ** (Math.floor(Math.log10(ly)) - 1);
    return `${(Math.round(ly / step) * step).toLocaleString('en-US')} LY`;
}
/** `1 WORLD`, `3 WORLDS`. */
const count = (n, [one, many]) => `${n} ${n === 1 ? one : many}`;
exports.count = count;
/** The corner's GALAXY words: `171 CHARTED SUNS OF 200 BILLION · 7 ANCHORS` (the charted suns on show; its anchor seats, as the web hover counts them). */
function galaxyWords(kind, suns, anchors) {
    const W = exports.CHART_WORDS;
    return `${(0, exports.count)(suns, W.charted)} OF ${W.sunsOf[kind]} · ${anchors === 0 ? W.noAnchors : (0, exports.count)(anchors, W.anchors)}`;
}
/** The words of a trunk number (`systemChart`'s `trunk`: 0 the lead arm's, 1 on the other arms, 50 a spur's, 60 the court's, 70 armless). */
function trunkWords(trunk) {
    const W = exports.CHART_WORDS;
    if (trunk < 0)
        return null;
    if (trunk === 0)
        return W.leadTrunk;
    if (trunk === 50)
        return W.spurTrunk;
    if (trunk === 60)
        return W.courtTrunk;
    if (trunk >= 70)
        return W.aTrunk;
    const ordinal = W.ordinals[trunk - 1];
    return ordinal === undefined ? W.outerTrunk : W.armTrunk(ordinal);
}
/**
 * The corner's SYSTEM words from the numbers (`systemChart`, through the readings): `ON THE LEAD ARM'S TRUNK · 3 LANES TO KESH`,
 * `AT AN ANCHOR · 2 LANES TO ORRO`, `ON THE LANES · 3 LANES TO KESH`, `OFF THE LANES · NEAREST LANE 4,100 LY`, `UNCHARTED · NO FIX`.
 */
function systemWords(c) {
    const W = exports.CHART_WORDS;
    if (c.at === 2)
        return W.noFix;
    if (c.at === 1)
        return c.lane >= 0 ? `${W.offLanes} · ${W.nearestLane} ${lyText(c.lane)}` : W.offLanes;
    const where = c.anchor === 1 ? W.atAnchor : (trunkWords(c.trunk) ?? W.onLanes);
    return c.to > 0 && c.name !== '' ? `${where} · ${(0, exports.count)(c.to, W.lanesTo)} TO ${c.name}` : where;
}
