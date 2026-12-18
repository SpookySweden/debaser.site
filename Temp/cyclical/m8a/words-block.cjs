// M8a after the coordinator's GO: the words from CHART_WORDS (one block), and the CHARTED SUNS count on show (R12: it follows the dial).
const fs = require('fs');
const edit = (f, pairs) => {
  const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(f + ' not once: ' + a.slice(0, 80)); s = s.replace(a, () => b); }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};
edit('app/lib/backdrops/cyclical/chart-words.ts', [
  ["import { count, lyText } from './chart-lines';\n", "import { CHART_WORDS as W, count, lyText } from './chart-lines';\n"],
  ["/** A sun's sort (M3, `sorts.ts`) as its hover says it; one never sorted (HOME's own) is a SUN. */\nexport const SORT_WORDS: Readonly<Record<string, string>> = { dim: 'DIM SUN', barren: 'BARREN SUN', giants: \"GIANTS' SUN\", full: 'FULL SUN' };\n\n", ''],
  [" * - While you stand inside the uncharted part you are blind: every sun says UNCHARTED SUN, and the corner NO FIX.\n */",
   " * - While you stand inside the uncharted part you are blind: every sun says UNCHARTED SUN, and the corner NO FIX.\n * The words themselves are `chart-lines.ts` `CHART_WORDS`, in one block.\n */"],
  ["  if (!charted(chart, k)) return 'UNCHARTED SUN · NO LANE';\n", "  if (!charted(chart, k)) return `${W.uncharted} · ${W.noLane}`;\n"],
  ["  if (at >= 0 && at < chart.tier.length && !charted(chart, at)) return 'UNCHARTED SUN';\n", "  if (at >= 0 && at < chart.tier.length && !charted(chart, at)) return W.uncharted;\n"],
  ["  const what = tier === TIER.anchor ? 'ANCHOR' : tier === TIER.hub ? 'HUB' : (SORT_WORDS[sun.sort ?? ''] ?? 'SUN');\n  const words = `${sun.name} · ${what} · ${count(sun.planets.length, 'WORLD', 'WORLDS')}`;\n",
   "  const what = tier === TIER.anchor ? W.anchor : tier === TIER.hub ? W.hub : (W.sorts[sun.sort ?? ''] ?? W.sun);\n  const words = `${sun.name} · ${what} · ${count(sun.planets.length, W.world)}`;\n"],
  ["  if (at === k) return `${words} · YOU ARE HERE`;\n", "  if (at === k) return `${words} · ${W.youAreHere}`;\n"],
  ["  if (tier === TIER.outlier || tier === TIER.remote) return `${words} · OFF THE LANES · ${ly}`;\n", "  if (tier === TIER.outlier || tier === TIER.remote) return `${words} · ${W.offLanes} · ${ly}`;\n"],
  ["  return hops > 0 ? `${words} · ${count(hops, 'LANE AWAY', 'LANES AWAY')} · ${ly}` : `${words} · NO ROUTE · ${ly}`;\n", "  return hops > 0 ? `${words} · ${count(hops, W.laneAway)} · ${ly}` : `${words} · ${W.noRoute} · ${ly}`;\n"],
  ["/** How many of the chart's suns are on its map. */\nexport function chartedCount(chart: Chart): number {\n  let n = 0;\n  for (let k = 0; k < chart.tier.length; k += 1) if (charted(chart, k)) n += 1;\n  return n;\n}\n",
   "/**\n * How many charted suns are on show: of the first `shown` (the sky dial; R12: the corner's count follows it), those on the chart's\n * map. A sun past the chart's own (an extra the dial adds) counts when the chart holds it (M4c's twigs), and not before.\n */\nexport function chartedCount(chart: Chart, shown = Infinity): number {\n  let n = 0;\n  const most = Math.min(chart.tier.length, shown);\n  for (let k = 0; k < most; k += 1) if (charted(chart, k)) n += 1;\n  return n;\n}\n"],
]);
edit('app/lib/backdrops/cyclical/dive.ts', [
  ["function chartReadings(seed: number, galaxy: StarState, structure: { kind: Kind; chart: import('./chart').Chart }): Reading[] {",
   "function chartReadings(seed: number, galaxy: StarState, structure: { kind: Kind; chart: import('./chart').Chart }, shown: number): Reading[] {"],
  ["  const suns = chartedCount(structure.chart);\n", "  // R12: the charted suns on show (the dial's first `shown`).\n  const suns = chartedCount(structure.chart, shown);\n"],
  [" * M8a: what the corner says of the chart, as quiet readings (`readout.ts` `whereLine`): the charted suns and the anchor seats\n",
   " * M8a: what the corner says of the chart, as quiet readings (`readout.ts` `whereLine`): the charted suns on show and the anchor seats\n"],
  ["    out.push(...chartReadings(state.seed, galaxy, structure));\n", "    out.push(...chartReadings(state.seed, galaxy, structure, shown));\n"],
]);
console.log('ok');
