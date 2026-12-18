// M8a's plants: each breaks one part of the chart's words in a copy of app/lib; check-cyclical-chart-words must go red on every one.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..');
const W = 'backdrops/cyclical/chart-words.ts';
const L = 'backdrops/cyclical/chart-lines.ts';
const D = 'backdrops/cyclical/dive.ts';
const R = 'backdrops/cyclical/readout.ts';
const PLANTS = {
  'CHART.on read as true (the hover)': [D, 'const charted = p < 0 && CHART.on ? chartSunWords(galaxy, k) : null;', 'const charted = p < 0 ? chartSunWords(galaxy, k) : null;'],
  'CHART.on read as true (the corner)': [D, '  if (!CHART.on) return [];\n  const quiet = true as const;', '  const quiet = true as const;'],
  'the corner never told (chartReadings not wired)': [D, '    out.push(...chartReadings(state.seed, galaxy, structure, shown));\n', ''],
  'the charted count blind to the dial (R12)': [W, '  const most = Math.min(chart.tier.length, shown);', '  const most = chart.tier.length;'],
  'the charted count from the suns on show, not the charted': [D, '  const suns = chartedCount(structure.chart, shown);', '  const suns = shown;'],
  'lanes away from the straight distance': [W, '  const hops = hopsOf(chart, at)[k];', '  const hops = Math.max(1, Math.round(lyBetween(from, sun) / 2000));'],
  'lanes away one more (counting the visited sun)': [W, 'count(hops, W.laneAway)', 'count(hops + 1, W.laneAway)'],
  'an uncharted sun named': [W, '  if (!charted(chart, k)) return `${W.uncharted} · ${W.noLane}`;\n', ''],
  'a hidden anchor charted': [W, 'chart.tier[k] !== TIER.uncharted && !chart.hidden.includes(k);', 'chart.tier[k] !== TIER.uncharted;'],
  'not blind while inside': [W, '  if (at >= 0 && at < chart.tier.length && !charted(chart, at)) return W.uncharted;\n', ''],
  'a PLACE said OFF THE LANES': [W, '  if (tier === TIER.outlier || tier === TIER.remote) return `${words} · ${W.offLanes} · ${ly}`;', '  if (tier === TIER.outlier || tier === TIER.remote || tier === TIER.place) return `${words} · ${W.offLanes} · ${ly}`;'],
  'a REMOTE sun counted in lanes': [W, '  if (tier === TIER.outlier || tier === TIER.remote) return `${words} · ${W.offLanes} · ${ly}`;', '  if (tier === TIER.outlier) return `${words} · ${W.offLanes} · ${ly}`;'],
  'a HUB said by its sort': [W, ': tier === TIER.hub ? W.hub : (W.sorts', ': tier === -1 ? W.hub : (W.sorts'],
  "the giant's whole count a spiral's": [L, "giant: '2 TRILLION'", "giant: '200 BILLION'"],
  'the nearest anchor by its list, not by lanes': [W, '(near < 0 || hops[a] < hops[near])', '(near < 0)'],
  'the lead arm taken for another': [W, '  if (seat.arm === skeleton.lead) return 0;', '  if (seat.arm !== skeleton.lead) return 0;'],
  'no fix keeps the heart figure': [R, "    if (chartAt === 2) return 'UNCHARTED · NO FIX';\n", ''],
  'the nearest lane through a trace': [W, 'if (j !== at && laned(chart, j) && suns[j] !== undefined)', 'if (j !== at && chart.first[j + 1] > chart.first[j] && suns[j] !== undefined)'],
};
const only = process.argv[2];
let bad = 0;
for (const [name, [file, from, to]] of Object.entries(PLANTS)) {
  if (only && !name.includes(only)) continue;
  const lib = path.join(ROOT, 'Temp', 'chart-words-plant-lib');
  fs.rmSync(lib, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'app', 'lib'), lib, { recursive: true });
  const f = path.join(lib, file);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  const s = raw.replace(/\r\n/g, '\n');
  if (s.split(from).length !== 2) throw new Error(`plant "${name}" does not fit`);
  fs.writeFileSync(f, (crlf ? (x) => x.replace(/\n/g, '\r\n') : (x) => x)(s.replace(from, () => to)));
  const run = spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'check-cyclical-chart-words.cjs')], { env: { ...process.env, CHART_WORDS_LIB: lib }, encoding: 'utf8' });
  const caught = run.status !== 0;
  const why = ((run.stderr || '').match(/(AssertionError|Error)[^\n]*/) || [''])[0].slice(0, 170);
  console.log(`${caught ? 'CAUGHT' : 'MISSED'}  ${name}${caught ? ': ' + why : ''}`);
  if (!caught) bad += 1;
}
fs.rmSync(path.join(ROOT, 'Temp', 'chart-words-plant-lib'), { recursive: true, force: true });
console.log(bad === 0 ? 'every plant caught' : `${bad} plant(s) missed`);
process.exit(bad === 0 ? 0 : 1);
