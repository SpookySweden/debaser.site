/**
 * GALAXY MEANING M8a, THE WORDS (GALAXY-MEANING.md "PART M8"; GALAXY-MEANING-BUILD.md R7, R10): the chart in words, for the hover
 * of a sun and the corner's GALAXY and SYSTEM lines (`cyclical/chart-words.ts`, `chart-lines.ts`; wired in `dive.ts`
 * `probeGalaxy` and `chartReadings`, said by `readout.ts` `whereLine`). Compiles its own copy of app/lib (CHART_WORDS_LIB names a
 * planted copy: Temp/cyclical/m8a/mutate-m8a.cjs). Held:
 *   1. the words themselves, on a chart made by hand: M8's table word for word (`ORRO-7 · DIM SUN · 1 WORLD · 2 LANES AWAY ·
 *      6,400 LY`, `KESH · ANCHOR · 7 WORLDS · 4 LANES AWAY · 21,000 LY`, `UNCHARTED SUN · NO LANE`, `171 CHARTED SUNS OF 200
 *      BILLION · 7 ANCHORS`, `ON THE LEAD ARM'S TRUNK · 3 LANES TO KESH`, `OFF THE LANES · NEAREST LANE 4,100 LY`, `UNCHARTED ·
 *      NO FIX`), a dwarf's 2 billion and a giant's 2 trillion; blind while inside;
 *   2. CHART.on false (as shipped): every word is as before M8a, on real galaxies dived into the way a visitor dives: no chart
 *      reading reaches the corner, and every sun's hover is `NAME · SUN · N PLANETS`;
 *   3. CHART.on true, on the same galaxies (spirals, a giant, a dwarf, a wild dwarf, HOME): every sun's hover is its chart's
 *      words (its tier or sort, its worlds; from a visited sun its lanes away over the whole chart, or OFF THE LANES), counted
 *      by this check on its own; the lanes away are the same whatever the sky dial shows (R10: the words read the chart);
 *   4. the corner's GALAXY line adds the charted suns ON SHOW (R12: of the suns the sky dial shows, those on the chart; never the
 *      suns' count), so the same galaxy says another count at another dial, and the anchor seats; the SYSTEM line
 *      adds where the visited sun stands (the nearest anchor by lanes, by name), OFF THE LANES with the nearest lane, or
 *      UNCHARTED · NO FIX in place of the heart and next-sun figures.
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const LIB = process.env.CHART_WORDS_LIB || path.join(ROOT, 'app', 'lib');
const OUT_DIR = path.join(ROOT, 'Temp', 'chart-words-out' + (process.env.CHART_WORDS_LIB ? '-plant' : ''));
fs.rmSync(OUT_DIR, { recursive: true, force: true });
const files = ['cyclical/dive.ts', 'cyclical/def.ts', 'cyclical/readout.ts', 'engine.ts', 'knobs.ts'].map((f) => path.join(LIB, 'backdrops', f));
const made = spawnSync(process.execPath, [require.resolve('typescript/bin/tsc'), ...files, '--outDir', OUT_DIR, '--rootDir', LIB, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { encoding: 'utf8' });
assert.ok(fs.existsSync(path.join(OUT_DIR, 'backdrops', 'cyclical', 'chart-words.js')), `the compile made nothing: ${(made.stdout || '') + (made.stderr || '')}`.slice(0, 900));
const OUT = path.join(OUT_DIR, 'backdrops');

const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const O = require(path.join(OUT, 'cyclical/dive.js'));
const G = require(path.join(OUT, 'cyclical/galaxies.js'));
const CH = require(path.join(OUT, 'cyclical/chart.js'));
const CW = require(path.join(OUT, 'cyclical/chart-words.js'));
const CL = require(path.join(OUT, 'cyclical/chart-lines.js'));
const RD = require(path.join(OUT, 'cyclical/readout.js'));
const { STAGES } = require(path.join(OUT, 'cyclical/fate.js'));
const STR = require(path.join(OUT, 'cyclical/structure.js'));
const SK = require(path.join(OUT, 'cyclical/skeleton.js'));
const LY = require(path.join(OUT, 'cyclical/layout.js'));
const K = require(path.join(OUT, 'knobs.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
const { TIER, LINE } = CH;
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
// The cosmos at one moment of its cycle, the web well formed (check-cyclical-dive's moment): by the real clock it may be the crunch, every galaxy swallowed.
S.AUTO.on = false;
const LENGTH = 60 * 60_000;
S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);

let passed = 0;
const ok = (yes, what) => {
  assert.ok(yes, what);
  passed += 1;
};
const eq = (got, want, what) => {
  assert.equal(got, want, what);
  passed += 1;
};

/* ------------------------------------------------------------------ 1. the words, on a chart made by hand */
/** A chart over `n` suns from lines [a, b, kind], each sun's tier given (the shape `chart.ts` makes). */
function handChart(n, lines, tier, anchors = [], hidden = []) {
  const first = new Int32Array(n + 1);
  for (const [a, b] of lines) [first[a + 1], first[b + 1]] = [first[a + 1] + 1, first[b + 1] + 1];
  for (let k = 0; k < n; k += 1) first[k + 1] += first[k];
  const link = new Int32Array(lines.length * 2);
  const at = first.slice(0, n);
  lines.forEach(([a, b], i) => {
    link[at[a]++] = i;
    link[at[b]++] = i;
  });
  return { count: lines.length, a: Int32Array.from(lines, (l) => l[0]), b: Int32Array.from(lines, (l) => l[1]), kind: Uint8Array.from(lines, (l) => l[2]), length: new Float32Array(lines.length), seconds: new Float32Array(lines.length), first, link, tier: Uint8Array.from(tier), anchors, hidden };
}
{
  const U = LY.LY_PER_UNIT;
  const sun = (name, x, planets, sort) => ({ x, y: 0, z: 0, name, planets: new Array(planets).fill(0), sort });
  // 0 HERE (a place), 1-2 on the way to ORRO-7 (2 lanes), 3 ORRO-7 6,400 LY off; 4-6 then KESH (4 lanes), 21,000 LY; 8 uncharted; 9 remote.
  const suns = [sun('HERE', 0, 2, 'full'), sun('A', 1, 1, 'dim'), sun('ORRO-7', 6400 / U, 1, 'dim'), sun('B', 2, 3, 'barren'), sun('C', 3, 0, 'giants'), sun('D', 4, 2, 'full'), sun('KESH', 21000 / U, 7, 'anchor'), sun('E', 5, 1, 'full'), sun('LOST', 9, 4, 'dim'), sun('FAR', -4100 / U, 2, 'giants')];
  const L = LINE.lane;
  const chart = handChart(10, [[0, 1, L], [1, 2, L], [0, 3, L], [3, 4, L], [4, 5, L], [5, 6, LINE.trunk], [7, 6, LINE.trace]], [TIER.place, TIER.place, TIER.place, TIER.place, TIER.hub, TIER.place, TIER.anchor, TIER.outlier, TIER.uncharted, TIER.remote], [6]);
  eq(CW.sunWords(chart, suns, 2, 0), 'ORRO-7 · DIM SUN · 1 WORLD · 2 LANES AWAY · 6,400 LY', "M8's table: a dim sun, two lanes away");
  eq(CW.sunWords(chart, suns, 6, 0), 'KESH · ANCHOR · 7 WORLDS · 4 LANES AWAY · 21,000 LY', "M8's table: an anchor, four lanes away");
  eq(CW.sunWords(chart, suns, 8, 0), 'UNCHARTED SUN · NO LANE', "M8's table: an uncharted sun has no name");
  eq(CW.sunWords(chart, suns, 4, 0), 'C · HUB · 0 WORLDS · 2 LANES AWAY · 69 LY', 'a hub is a seat (R7)');
  eq(CW.sunWords(chart, suns, 9, 0), "FAR · GIANTS' SUN · 2 WORLDS · OFF THE LANES · 4,100 LY", 'a REMOTE sun is OFF THE LANES (R7)');
  eq(CW.sunWords(chart, suns, 7, 0), 'E · FULL SUN · 1 WORLD · OFF THE LANES · 115 LY', 'an OUTLIER (a trace only) is OFF THE LANES (R7)');
  eq(CW.sunWords(chart, suns, 0, 0), 'HERE · FULL SUN · 2 WORLDS · YOU ARE HERE', 'the visited sun');
  eq(CW.sunWords(chart, suns, 2, -1), 'ORRO-7 · DIM SUN · 1 WORLD', 'with no visit: no lanes away, no distance');
  eq(CW.sunWords(chart, suns, 2, 8), 'UNCHARTED SUN', 'blind while inside: standing at an uncharted sun, none has a name');
  const hid = handChart(3, [[0, 1, L]], [TIER.place, TIER.place, TIER.anchor], [], [2]);
  eq(CW.sunWords(hid, suns, 2, 0), 'UNCHARTED SUN · NO LANE', 'an anchor hidden inside the uncharted part is uncharted');
  eq(CW.sunWords(chart, suns, 12, 0), null, 'a sun the chart does not hold: none (the caller says what it said)');
  // The corner.
  eq(CL.galaxyWords('spiral', 171, 7), '171 CHARTED SUNS OF 200 BILLION · 7 ANCHORS', "M8's table: the GALAXY line's words");
  eq(CL.galaxyWords('dwarf', 1, 1), '1 CHARTED SUN OF 2 BILLION · 1 ANCHOR', "a dwarf's 2 billion");
  eq(CL.galaxyWords('giant', 0, 0), '0 CHARTED SUNS OF 2 TRILLION · NO ANCHORS', "a giant's 2 trillion");
  eq(CL.systemWords({ at: 0, trunk: 0, anchor: 0, to: 3, name: 'KESH', lane: -1 }), "ON THE LEAD ARM'S TRUNK · 3 LANES TO KESH", "M8's table: the SYSTEM line on a trunk");
  eq(CL.systemWords({ at: 1, trunk: -1, anchor: 0, to: -1, name: '', lane: 4100 }), 'OFF THE LANES · NEAREST LANE 4,100 LY', "M8's table: off the lanes");
  eq(CL.systemWords({ at: 2, trunk: -1, anchor: 0, to: -1, name: '', lane: -1 }), 'UNCHARTED · NO FIX', "M8's table: no fix");
  eq(CL.systemWords({ at: 0, trunk: 1, anchor: 0, to: 1, name: 'ORRO', lane: -1 }), "ON THE SECOND ARM'S TRUNK · 1 LANE TO ORRO", 'another arm, one lane');
  eq(CL.systemWords({ at: 0, trunk: 0, anchor: 1, to: 2, name: 'ORRO', lane: -1 }), 'AT AN ANCHOR · 2 LANES TO ORRO', 'at an anchor');
  eq(CL.systemWords({ at: 0, trunk: -1, anchor: 0, to: 3, name: 'KESH', lane: -1 }), 'ON THE LANES · 3 LANES TO KESH', 'laned, on no trunk');
  const nearest = CW.systemChart(chart, suns, null, 9);
  eq(nearest.at, 1, 'a remote sun stands off the lanes');
  eq(Math.round(nearest.lane), Math.round(4100), "its nearest lane: the nearest sun with a lane (HERE, 4,100 LY), not the trace's");
  const here = CW.systemChart(chart, suns, null, 0);
  ok(here.at === 0 && here.to === 4 && here.name === 'KESH', `the nearest anchor by lanes (${JSON.stringify(here)})`);
}

/* ------------------------------------------------------------------ the galaxies, dived into */
const w = 320;
const h = 180;
const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0, still: true };
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0, minutes: 60 });
const engine = O.omegaEngine;
const SORT = { dim: 'DIM SUN', barren: 'BARREN SUN', giants: "GIANTS' SUN", full: 'FULL SUN' };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const lyFmt = (ly) => (ly < 1000 ? `${Math.round(ly)} LY` : `${(Math.round(ly / 10 ** (Math.floor(Math.log10(ly)) - 1)) * 10 ** (Math.floor(Math.log10(ly)) - 1)).toLocaleString('en-US')} LY`);
const apart = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) * LY.LY_PER_UNIT;
/** Lines away from `from` over every line of the chart, this check's own count. */
function hopsOwn(chart, from) {
  const n = chart.tier.length;
  const near = Array.from({ length: n }, () => []);
  for (let i = 0; i < chart.count; i += 1) [near[chart.a[i]], near[chart.b[i]]].forEach((list, j) => list.push(j === 0 ? chart.b[i] : chart.a[i]));
  const hops = new Array(n).fill(-1);
  hops[from] = 0;
  for (const queue = [from]; queue.length > 0; ) {
    const s = queue.shift();
    for (const c of near[s]) if (hops[c] < 0) [hops[c]] = [hops[s] + 1, queue.push(c)];
  }
  return hops;
}
const isCharted = (chart, k) => chart.tier[k] !== TIER.uncharted && !chart.hidden.includes(k);

/** The hover of sun `k` as the engine answers it (the cell under the pointer is that sun's: STARFIELD's `bodyUnder` stands in). */
// (Put in the file that makes it: `sim` only passes the name on, and a passed-on name can't be changed there.)
const PICKS = [path.join(OUT, 'starfieldplus/hands-picks.js')].filter((f) => fs.existsSync(f)).map((f) => require(f))[0] ?? ST;
const realUnder = PICKS.bodyUnder;
function hover(state, k, values = v) {
  PICKS.bodyUnder = () => [k, -1];
  assert.deepEqual(ST.bodyUnder(), [k, -1], 'the stand-in is the one the engine reads');
  try {
    return engine.probe(state, 1, 1, values, env);
  } finally {
    PICKS.bodyUnder = realUnder;
  }
}

const state = engine.init(env, v);
const cosmos = state.cosmos;
const matter = cosmos.cycle.matter;
const wanted = { spiral: 3, giant: 1, dwarf: 1, wild: 1 };
const galaxies = [];
for (let i = 0; i < matter.n && Object.values(wanted).some((n) => n > 0); i += 7) {
  if (cosmos.rails.matterIn[i] === 1 || G.galaxySeed(cosmos.u, cosmos.n, matter, i) === G.HOME_SEED) continue;
  O.dive(state, i, v, env);
  const structure = state.galaxy === null ? undefined : STR.STRUCTURE_OF.get(state.galaxy);
  if (structure === undefined) continue;
  const wild = structure.kind === 'dwarf' && CW.chartedCount(structure.chart) === 0;
  const slot = wild ? 'wild' : structure.kind;
  if (wanted[slot] > 0) {
    wanted[slot] -= 1;
    galaxies.push({ dot: i, seed: state.seed, slot, kind: structure.kind });
  }
}
ok(Object.values(wanted).every((n) => n === 0), `found a galaxy of each sort to dive into (${galaxies.map((g) => g.slot).join(', ')}; still wanted ${JSON.stringify(wanted)})`);
{
  // HOME, built (HOME_ISLANDS on: THE universe's systems laid on HOME's skeleton, with its chart).
  const was = STR.HOME_ISLANDS.on;
  STR.HOME_ISLANDS.on = true;
  for (let i = 0; i < matter.n; i += 1)
    if (cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(cosmos.u, cosmos.n, matter, i) === G.HOME_SEED) {
      galaxies.push({ dot: i, seed: G.HOME_SEED, slot: 'home', kind: 'spiral', home: was });
      break;
    }
  STR.HOME_ISLANDS.on = was;
}
ok(galaxies.some((g) => g.slot === 'home'), 'and HOME');

/** Into galaxy `g`, its chart and suns. */
function into(g) {
  const was = STR.HOME_ISLANDS.on;
  if (g.slot === 'home') STR.HOME_ISLANDS.on = true;
  O.dive(state, g.dot, v, env);
  STR.HOME_ISLANDS.on = was;
  const galaxy = state.galaxy;
  const structure = STR.STRUCTURE_OF.get(galaxy);
  assert.ok(structure !== undefined && state.seed === g.seed, `dived into ${g.slot} ${g.seed}`);
  return { galaxy, chart: structure.chart, suns: galaxy.systems, kind: structure.kind };
}
/**
 * The corner's line at `scale` from the engine's own readings. (Since 2026-12-24 the corner says nothing of a galaxy not lit yet, only its place: `line` is held to
 * that, and `asLit`, the same readings with nothing but its stage turned to a burning one's, to every word it will say once it lights.)
 */
function corner(scale, values = v) {
  const meters = engine.meters(state, values, env).map((m) => (m.id === 'scale' ? { ...m, value: scale } : m));
  const dark = STAGES[meters.find((m) => m.id === 'galaxy-stage').value] === 'unlit';
  const asLit = dark ? meters.map((m) => (m.id === 'galaxy-stage' ? { ...m, value: STAGES.indexOf('burning') } : m)) : meters;
  return { line: RD.whereLine(meters), asLit: RD.whereLine(asLit), dark, meters };
}
/** What may never stand in the corner before the galaxy is lit: its width, kind, heart, suns, lanes. */
const OF_A_GALAXY = /\bLY\b|\bAU\b|DWARF|SPIRAL|GIANT|HEART|SEED|SUN|CHARTED|ANCHOR|LANE|TRUNK|NO FIX/;
/** Stand at sun `k` (arrived, at the SYSTEM scale). */
function standAt(galaxy, k) {
  ST.goTo(galaxy, k, O.galaxyValues(state, v));
  assert.equal(galaxy.visit?.system, k, `stood at sun ${k}`);
}
/** Some suns of each tier, and every 13th. */
function sample(chart) {
  const out = new Set();
  const per = {};
  for (let k = 0; k < chart.tier.length; k += 1) {
    const t = isCharted(chart, k) ? chart.tier[k] : TIER.uncharted;
    per[t] = (per[t] ?? 0) + 1;
    if (per[t] <= 4 || k % 13 === 0) out.add(k);
  }
  return [...out];
}

/* ------------------------------------------------------------------ 2. CHART.on false: as before */
eq(CH.CHART.on, false, 'CHART.on is off as shipped (the words wait for the drawing)');
for (const g of galaxies) {
  const { galaxy, chart, suns } = into(g);
  for (const k of sample(chart)) {
    const s = suns[k];
    eq(hover(state, k), `${s.name} · SUN · ${s.planets.length} ${s.planets.length === 1 ? 'PLANET' : 'PLANETS'}`, `CHART.on false: ${g.slot} ${g.seed} sun ${k}'s hover is as before`);
  }
  const at = sample(chart).find((k) => isCharted(chart, k)) ?? 0;
  standAt(galaxy, at);
  for (const scale of [1, 2]) {
    const { line, meters } = corner(scale);
    ok(!meters.some((m) => m.id.startsWith('chart-')), `CHART.on false: no chart reading reaches the corner (${g.slot} ${g.seed})`);
    ok(line !== null && !/CHARTED|ANCHOR|LANE|TRUNK|NO FIX/.test(line), `CHART.on false: the corner as before (${g.slot}, scale ${scale}: ${line})`);
  }
}

/* ------------------------------------------------------------------ 3, 4. CHART.on true */
CH.CHART.on = true;
const seen = { dark: 0, darkSystem: 0, lit: 0, tiers: new Set(), follows: 0, arm: 0, lead: 0, off: 0, blind: 0, named: 0, dial: 0 };
try {
  for (const g of galaxies) {
    const { galaxy, chart, suns, kind } = into(g);
    const n = chart.tier.length;
    const heartR = kind === 'dwarf' ? 0 : (G.specOf(g.seed).heart?.r ?? LY.heartRadius(kind, g.seed));
    const skeleton = SK.skeletonOf(kind, g.seed, LY.RADIUS[kind], heartR);
    const charted = Array.from({ length: n }, (_, k) => k).filter((k) => isCharted(chart, k));
    // The GALAXY line, from no visit.
    galaxy.visit = null;
    const off = (() => {
      CH.CHART.on = false;
      try {
        return corner(1);
      } finally {
        CH.CHART.on = true;
      }
    })();
    const SUNS = { dwarf: '2 BILLION', spiral: '200 BILLION', giant: '2 TRILLION' }[kind];
    const anchors = skeleton.anchors.length;
    // R12: the charted suns on show, at three stops of the sky dial (the first `shown` of the galaxy's suns, the dial's own count).
    const counted = {};
    for (const sky of [20, 50, 100]) {
      const at = { ...v, sky };
      const shown = Math.round(O.galaxyValues(state, at).systems);
      const onShow = charted.filter((k) => k < shown).length;
      counted[sky] = onShow;
      // (ONE STORY, 2026-12-22: a galaxy that has not lit counts no suns and no anchors.)
      const now = corner(1, at);
      const { dark } = now;
      seen[dark ? 'dark' : 'lit'] += 1;
      if (dark) {
        eq(now.line, off.line, `${g.slot} ${g.seed}, sky ${sky}: not lit yet, the chart adds nothing to the GALAXY line`);
        ok(!OF_A_GALAXY.test(now.line ?? ''), `${g.slot} ${g.seed}, sky ${sky}: not lit yet, and the GALAXY line says ${now.line}`);
      }
      eq(now.asLit, `${off.asLit} · ${plural(onShow, 'CHARTED SUN', 'CHARTED SUNS')} OF ${SUNS} · ${anchors === 0 ? 'NO ANCHORS' : plural(anchors, 'ANCHOR', 'ANCHORS')}`, `${g.slot} ${g.seed}, sky ${sky}: the GALAXY line adds its charted suns on show (${onShow} of the ${shown} shown; the chart's ${n}, ${suns.length} suns in all) and its anchors`);
    }
    if (charted.length > 0 && kind !== 'dwarf') {
      ok(counted[20] < counted[50], `${g.slot} ${g.seed}: the count follows the dial (${counted[20]} charted suns on show at sky 20, ${counted[50]} at 50, ${counted[100]} at 100)`);
      seen.follows += 1;
    }
    // Every sampled sun's hover, from no visit.
    for (const k of sample(chart)) {
      const s = suns[k];
      const what = chart.tier[k] === TIER.anchor ? 'ANCHOR' : chart.tier[k] === TIER.hub ? 'HUB' : (SORT[s.sort] ?? 'SUN');
      eq(hover(state, k), isCharted(chart, k) ? `${s.name} · ${what} · ${plural(s.planets.length, 'WORLD', 'WORLDS')}` : 'UNCHARTED SUN · NO LANE', `${g.slot} ${g.seed} sun ${k} (tier ${chart.tier[k]}), no visit`);
      seen.tiers.add(isCharted(chart, k) ? chart.tier[k] : TIER.uncharted);
    }
    // Standing at suns of each sort of place: the SYSTEM line, and the hovers from there.
    const stands = [];
    for (const tier of [TIER.place, TIER.anchor, TIER.hub, TIER.outlier, TIER.remote, TIER.uncharted]) {
      const k = Array.from({ length: n }, (_, j) => j).find((j) => (isCharted(chart, j) ? chart.tier[j] : TIER.uncharted) === tier);
      if (k !== undefined) stands.push(k);
    }
    // And a hub on the lead arm's trunk (its sun on a hub seat of the lead arm, this check's own match).
    const leadHub = Array.from({ length: n }, (_, j) => j).find((j) => chart.tier[j] === TIER.hub && skeleton.seats.some((q) => q.role === 'hub' && q.arm === skeleton.lead && Math.hypot(q.x - suns[j].x, q.y - suns[j].y, q.z - suns[j].z) < 1e-6));
    if (leadHub !== undefined) stands.push(leadHub);
    // And one on another arm (not the lead's).
    const armHub = Array.from({ length: n }, (_, j) => j).find((j) => chart.tier[j] === TIER.hub && skeleton.seats.some((q) => q.role === 'hub' && q.arm >= 0 && q.arm !== skeleton.lead && Math.hypot(q.x - suns[j].x, q.y - suns[j].y, q.z - suns[j].z) < 1e-6));
    if (armHub !== undefined) stands.push(armHub);
    for (const at of stands) {
      standAt(galaxy, at);
      const hops = hopsOwn(chart, at);
      const blind = !isCharted(chart, at);
      for (const k of sample(chart)) {
        const s = suns[k];
        const tier = chart.tier[k];
        const what = tier === TIER.anchor ? 'ANCHOR' : tier === TIER.hub ? 'HUB' : (SORT[s.sort] ?? 'SUN');
        const words = `${s.name} · ${what} · ${plural(s.planets.length, 'WORLD', 'WORLDS')}`;
        const ly = lyFmt(apart(suns[at], s));
        const want = !isCharted(chart, k)
          ? 'UNCHARTED SUN · NO LANE'
          : blind
            ? 'UNCHARTED SUN'
            : k === at
              ? `${words} · YOU ARE HERE`
              : tier === TIER.outlier || tier === TIER.remote
                ? `${words} · OFF THE LANES · ${ly}`
                : hops[k] > 0
                  ? `${words} · ${plural(hops[k], 'LANE AWAY', 'LANES AWAY')} · ${ly}`
                  : `${words} · NO ROUTE · ${ly}`;
        eq(hover(state, k), want, `${g.slot} ${g.seed}: sun ${k} (tier ${tier}) from sun ${at} (tier ${chart.tier[at]})`);
        if (blind && isCharted(chart, k)) seen.blind += 1;
      }
      // R10: the dial shows fewer suns; a sun's lanes away stay the chart's.
      const few = { ...v, systems: 12 };
      const far = sample(chart).find((k) => k >= 12 && isCharted(chart, k) && hops[k] > 1 && chart.tier[k] === TIER.place);
      if (far !== undefined && !blind) {
        eq(hover(state, far, few), hover(state, far), `${g.slot} ${g.seed}: sun ${far}, hidden by the dial (12 shown), still says how many lanes away`);
        seen.dial += 1;
      }
      // The SYSTEM line.
      CH.CHART.on = false;
      const before = corner(2).asLit;
      CH.CHART.on = true;
      const { line: said, asLit: line, dark } = corner(2);
      if (dark) {
        ok(!OF_A_GALAXY.test(said ?? ''), `${g.slot} ${g.seed}: not lit yet, and the SYSTEM line says ${said}`);
        seen.darkSystem += 1;
      } else eq(said, line, `${g.slot} ${g.seed}: lit, the SYSTEM line is what is held here`);
      if (blind) {
        eq(line, 'UNCHARTED · NO FIX', `${g.slot} ${g.seed}: standing at an uncharted sun, no fix and no heart or next-sun figure`);
        continue;
      }
      if (chart.tier[at] === TIER.outlier || chart.tier[at] === TIER.remote) {
        let best = Infinity;
        for (let j = 0; j < n; j += 1) {
          let laned = false;
          for (let i = chart.first[j]; i < chart.first[j + 1]; i += 1) if (chart.kind[chart.link[i]] !== LINE.trace) laned = true;
          if (j !== at && laned) best = Math.min(best, apart(suns[at], suns[j]));
        }
        eq(line, `${before} · ${Number.isFinite(best) ? `OFF THE LANES · NEAREST LANE ${lyFmt(best)}` : 'OFF THE LANES'}`, `${g.slot} ${g.seed}: standing off the lanes (tier ${chart.tier[at]})`);
        seen.off += 1;
        continue;
      }
      const rest = line.startsWith(`${before} · `) ? line.slice(before.length + 3) : null;
      ok(rest !== null, `${g.slot} ${g.seed}: the SYSTEM line is today's and then the chart's (${line})`);
      const near = chart.anchors.filter((a) => a !== at && isCharted(chart, a) && hops[a] > 0).sort((p, q) => hops[p] - hops[q] || p - q)[0];
      const where = /^(AT AN ANCHOR|ON THE LEAD ARM'S TRUNK|ON THE (SECOND|THIRD|FOURTH|FIFTH|SIXTH) ARM'S TRUNK|ON THE COURT'S TRUNK|ON A SPUR'S TRUNK|ON A TRUNK|ON THE LANES)/.exec(rest)?.[1];
      ok(where !== undefined && (chart.tier[at] === TIER.anchor) === (where === 'AT AN ANCHOR'), `${g.slot} ${g.seed}: where sun ${at} stands (${rest})`);
      eq(rest, near === undefined ? where : `${where} · ${plural(hops[near], 'LANE', 'LANES')} TO ${suns[near].name}`, `${g.slot} ${g.seed}: the nearest anchor by lanes, by name`);
      if (at === leadHub) eq(where, "ON THE LEAD ARM'S TRUNK", `${g.slot} ${g.seed}: a hub of the lead arm stands on the lead arm's trunk`);
      if (at === armHub) {
        ok(/^ON THE (SECOND|THIRD|FOURTH|FIFTH|SIXTH) ARM'S TRUNK$/.test(where), `${g.slot} ${g.seed}: a hub of another arm stands on that arm's trunk, not the lead's (${where})`);
        seen.arm += 1;
      }
      if (where === "ON THE LEAD ARM'S TRUNK") seen.lead += 1;
      if (near !== undefined) seen.named += 1;
    }
  }
} finally {
  CH.CHART.on = false;
}
ok([TIER.anchor, TIER.hub, TIER.place, TIER.uncharted].every((t) => seen.tiers.has(t)) && (seen.tiers.has(TIER.outlier) || seen.tiers.has(TIER.remote)), `every tier was hovered (${[...seen.tiers].sort().join(', ')})`);
ok(seen.follows >= 3, `the charted count followed the dial in ${seen.follows} galaxies`);
ok(seen.lit > 0 && seen.dark > 0 && seen.darkSystem > 0 && seen.arm > 0 && seen.lead > 0 && seen.off > 0 && seen.blind > 0 && seen.named > 0 && seen.dial > 0, `stood on the lead arm's trunk (${seen.lead}), off the lanes (${seen.off}), blind (${seen.blind} hovers), named an anchor (${seen.named}), hid with the dial (${seen.dial})`);
process.stdout.write(`check-cyclical-chart-words: ${passed} claims passed\n`);
