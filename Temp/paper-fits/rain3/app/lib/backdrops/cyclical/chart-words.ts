import { hopsFrom, LINE, TIER, type Chart } from './chart';
import { CHART_WORDS as W, count, lyText } from './chart-lines';
import { LY_PER_UNIT } from './layout';
import type { Skeleton } from './skeleton';

/**
 * GALAXY MEANING part M8a, THE WORDS (the thinker's GALAXY-MEANING.md "PART M8"; GALAXY-MEANING-BUILD.md R7, R10): what the
 * chart says in words, for the hover of a sun and the corner's GALAXY and SYSTEM lines. Every word here is shown only while
 * `CHART.on` (`chart.ts`) is true: the callers ask it (`dive.ts` `probeGalaxy` and its readings), and with it off say what they
 * said before. PORTABLE: pure, no clock, no browser.
 * - The words read the chart, never what is drawn (R10): a PLACE whose neighbours the sky dial hides still says how many lanes
 *   away it is, counted over the whole chart.
 * - A REMOTE or OUTLIER sun is OFF THE LANES; an ANCHOR and a HUB (a seat) say so; any other sun its sort (M3).
 * - While you stand inside the uncharted part you are blind: every sun says UNCHARTED SUN, and the corner NO FIX.
 * The words themselves are `chart-lines.ts` `CHART_WORDS`, in one block.
 */

/** A sun as the words read it: where it stands, its name, how many worlds, and its sort (`sorts.ts`; none for HOME's). */
export type WordSun = { readonly x: number; readonly y: number; readonly z: number; readonly name: string; readonly planets: readonly unknown[]; readonly sort?: string };

/** True when sun `k` is on the chart's map: any tier but UNCHARTED, and not an anchor hidden inside the uncharted part. */
export function charted(chart: Chart, k: number): boolean {
  return k >= 0 && k < chart.tier.length && chart.tier[k] !== TIER.uncharted && !chart.hidden.includes(k);
}

/** True when sun `k` has a lane or a trunk (a trace alone is not a lane). */
function laned(chart: Chart, k: number): boolean {
  for (let i = chart.first[k]; i < chart.first[k + 1]; i += 1) if (chart.kind[chart.link[i]] !== LINE.trace) return true;
  return false;
}

/** True when sun `k` has a trunk line. */
function trunked(chart: Chart, k: number): boolean {
  for (let i = chart.first[k]; i < chart.first[k + 1]; i += 1) if (chart.kind[chart.link[i]] === LINE.trunk) return true;
  return false;
}

/** Lanes away from sun `from` (`hopsFrom`), kept for the one asked last: the hover asks every frame. */
const HOPS: { chart: Chart | null; from: number; hops: Int16Array } = { chart: null, from: -1, hops: new Int16Array(0) };
export function hopsOf(chart: Chart, from: number): Int16Array {
  if (HOPS.chart !== chart || HOPS.from !== from) Object.assign(HOPS, { chart, from, hops: hopsFrom(chart, from) });
  return HOPS.hops;
}

/** Light-years between two suns, as `readout.ts`'s `lyWords` writes them (two figures, grouped: `6,400 LY`). */
export function lyBetween(a: WordSun, b: WordSun): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) * LY_PER_UNIT;
}
/**
 * The hover of sun `k` (M8's table): `ORRO-7 · DIM SUN · 1 WORLD · 2 LANES AWAY · 6,400 LY`, `KESH · ANCHOR · 7 WORLDS · 4 LANES
 * AWAY · 21,000 LY`, `UNCHARTED SUN · NO LANE`. Lanes away and light-years count from the visited sun `at` (-1: none, and then
 * neither is said); the visited sun itself says YOU ARE HERE. Null when the chart does not hold `k` (the caller says what it did).
 */
export function sunWords(chart: Chart, suns: readonly WordSun[], k: number, at: number): string | null {
  const sun = suns[k];
  if (sun === undefined || k >= chart.tier.length) return null;
  if (!charted(chart, k)) return `${W.uncharted} · ${W.noLane}`;
  // Blind while inside: standing at an uncharted sun, none has a name.
  if (at >= 0 && at < chart.tier.length && !charted(chart, at)) return W.uncharted;
  const tier = chart.tier[k];
  const what = tier === TIER.anchor ? W.anchor : tier === TIER.hub ? W.hub : (W.sorts[sun.sort ?? ''] ?? W.sun);
  const words = `${sun.name} · ${what} · ${count(sun.planets.length, W.world)}`;
  const from = at >= 0 && at < chart.tier.length ? suns[at] : undefined;
  if (from === undefined) return words;
  if (at === k) return `${words} · ${W.youAreHere}`;
  const ly = lyText(lyBetween(from, sun));
  if (tier === TIER.outlier || tier === TIER.remote) return `${words} · ${W.offLanes} · ${ly}`;
  const hops = hopsOf(chart, at)[k];
  return hops > 0 ? `${words} · ${count(hops, W.laneAway)} · ${ly}` : `${words} · ${W.noRoute} · ${ly}`;
}

/**
 * How many charted suns are on show: of the first `shown` (the sky dial; R12: the corner's count follows it), those on the chart's
 * map. A sun past the chart's own (an extra the dial adds) counts when the chart holds it (M4c's twigs), and not before.
 */
export function chartedCount(chart: Chart, shown = Infinity): number {
  let n = 0;
  const most = Math.min(chart.tier.length, shown);
  for (let k = 0; k < most; k += 1) if (charted(chart, k)) n += 1;
  return n;
}

/**
 * Where the visited sun `at` stands on the chart, for the corner's SYSTEM line, as numbers (the corner reads quiet readings):
 * `at` 0 on the lanes, 1 off them, 2 uncharted; `trunk` which trunk (-1 none, 0 the lead arm's, 1 on the other arms in order,
 * 50 a spur's, 60 the court's, 70 a trunk with no arm: a giant's or a dwarf's); `anchor` 1 when it is an anchor; `to` lanes to
 * the nearest other anchor and `name` its name (`to` -1: none reached); `lane` light-years to the nearest laned sun (off the lanes).
 */
export type SystemChart = { at: 0 | 1 | 2; trunk: number; anchor: 0 | 1; to: number; name: string; lane: number };

export function systemChart(chart: Chart, suns: readonly WordSun[], skeleton: Skeleton | null, at: number): SystemChart | null {
  const sun = suns[at];
  if (sun === undefined || at >= chart.tier.length) return null;
  const out: SystemChart = { at: 0, trunk: -1, anchor: 0, to: -1, name: '', lane: -1 };
  if (!charted(chart, at)) return { ...out, at: 2 };
  const tier = chart.tier[at];
  if (tier === TIER.outlier || tier === TIER.remote) {
    let best = Infinity;
    for (let j = 0; j < chart.tier.length; j += 1) if (j !== at && laned(chart, j) && suns[j] !== undefined) best = Math.min(best, lyBetween(sun, suns[j]));
    return { ...out, at: 1, lane: Number.isFinite(best) ? best : -1 };
  }
  out.anchor = tier === TIER.anchor ? 1 : 0;
  if (trunked(chart, at) && skeleton !== null) out.trunk = trunkOf(skeleton, sun);
  else if (trunked(chart, at)) out.trunk = 70;
  const hops = hopsOf(chart, at);
  let near = -1;
  for (const a of chart.anchors) if (a !== at && charted(chart, a) && hops[a] > 0 && (near < 0 || hops[a] < hops[near])) near = a;
  if (near >= 0) Object.assign(out, { to: hops[near], name: suns[near]?.name ?? '' });
  return out;
}

/** Which trunk a seat sun is on: its seat is the skeleton's nearest (suns sit within a unit of their seats, M2). */
function trunkOf(skeleton: Skeleton, sun: WordSun): number {
  let best = -1;
  let gap = Infinity;
  skeleton.seats.forEach((s, i) => {
    const d = Math.hypot(s.x - sun.x, s.y - sun.y, s.z - sun.z);
    if (d < gap) [best, gap] = [i, d];
  });
  const seat = skeleton.seats[best];
  if (seat === undefined || gap > 2) return 70;
  if (seat.role === 'court') return 60;
  if (seat.role === 'spur') return 50;
  if (seat.role !== 'hub' || seat.arm < 0) return 70;
  if (seat.arm === skeleton.lead) return 0;
  return 1 + [...new Set(skeleton.trunks.map((t) => t.arm))].filter((arm) => arm !== skeleton.lead).sort((a, b) => a - b).indexOf(seat.arm);
}

