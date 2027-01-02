/**
 * PEOPLES AND LANES (app/lib/life/galaxy/): one galaxy's history from causes. Nothing is built first: the site's TypeScript is read as it stands. The claims:
 *   1. the same twice over, and another galaxy is another history;
 *   2. the rows are what facts.ts promises: in order, every one with a cause, every cause behind another is an earlier row, one holder a sun at a time, a lane held by one who holds an end of it, under 20,000 in all;
 *   3. a front lies on a lane of the chart between two who are at war, each holding one end; a war only ever begins between two who touch;
 *   4. nobody is sent to war: who begins one holds life less dear than most; the giving teach or shield the young, the grasping use them; no clock and no list of happenings is read;
 *   5. hunger has causes: with the sky held still and the ground never tiring, fewer wars begin (the wars come from want, not from a timer);
 *   6. every choice says why, in words a person can read; a year is read in under a millisecond;
 *   7. the sums are ones every browser does alike: no Math.sin, cos, pow, exp, log, hypot, no Math.random, no Date in the files.
 *   node Temp/check-peoples.cjs              node Temp/check-peoples.cjs --plants   (each claim broken in turn must be caught)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { loader, ROOT } = require('./PEOPLES/load.cjs');

const G = 'life/galaxy/';
/** name: [claim, file, from, to] */
const PLANTS = {
  'throws-of-its-own': [1, `${G}state.ts`, 'seeded((s.realm.seed + Math.imul(f.id + 1, 0x9e3779b1)) | 0, f.rolls++)', 'Math.random()'],
  'two-at-one-sun': [2, `${G}state.ts`, "    shut(s.out.holds[s.hold[sun]], s.year, cause);\n    const f = s.folk[was];", '    const f = s.folk[was];'],
  'no-reason-given': [2, `${G}choose.ts`, 'makeWar(s, f, o, cause, aim);', 'makeWar(s, f, o, -1, aim);'],
  'front-in-the-dark': [3, `${G}history.ts`, 'open: dark ? -1 : fronts.length });\n    if (!dark) fronts.push(', 'open: fronts.length });\n    fronts.push('],
  'war-on-strangers': [3, `${G}choose.ts`, 'for (const [q, ways] of touches(s, f)) {\n    const o = s.folk[q];\n    if (!o.alive', 'for (const [q, ways] of s.live.filter((x) => x !== f && x.within < 0 && x.suns.length > 0).map((x) => [x.id, touches(s, f).get(x.id) ?? [...s.realm.near[f.home]]] as const)) {\n    const o = s.folk[q];\n    if (!o.alive'],
  'guilt-off': [4, `${G}choose.ts`, 'return wrong * (to === null ? 1 : 1 + opinion(f, to) / 20);', 'return 0 * wrong;'],
  'young-by-lot': [4, `${G}choose.ts`, "  pickBest(options, BRAIN.topWindow, BRAIN.topMost, roll(s, f))?.do();\n}", '  options[Math.floor(roll(s, f) * options.length)].do();\n}'],
  'war-by-the-clock': [5, `${G}choose.ts`, "['hunger', Math.max(des * 1.2, short ? clamp01(0.25 + (crowd - CROWD.plain) / CROWD.full) * 1.1 : 0) * gain, -3],", "['hunger', s.year % 30_000 < 3_000 ? 3 : 0, -3],"],
  'a-kind-unsaid': [6, `${G}words.ts`, "'rich-lane': (who, _, sun) => `${who} wanted the goods that pass ${sun}`", "'rich-lane': (who, _, sun, c) => `${who} wanted ${(c as unknown as { goods?: string }).goods} ${sun}`"],
  'the-browsers-own-wave': [7, `${G}history.ts`, 's.swing[k] = swingAt(s, k, s.year, sin);', 's.swing[k] = swingAt(s, k, s.year, Math.sin);'],
};
if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const name of Object.keys(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' });
    const caught = run.status !== 0 && /AssertionError/.test(run.stderr);
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name} ${(run.stderr.match(/AssertionError[^\n]*/) ?? [run.stderr.slice(0, 300)])[0].slice(0, 220)}`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}
const plant = process.argv.includes('--plant') ? PLANTS[process.argv[process.argv.indexOf('--plant') + 1]] : null;
const only = plant === null ? null : plant[0];
const swaps = plant === null ? [] : [plant.slice(1)];
const load = loader(swaps);
const H = load('app/lib/life/galaxy/history'), F = load('app/lib/life/galaxy/facts'), N = load('app/lib/life/galaxy/words'), C = load('app/lib/life/galaxy/chronicle'), CH = load('app/lib/life/galaxy/choose'), R = load('app/lib/life/galaxy/realm');
const ST = load('app/lib/backdrops/cyclical/structure'), W = load('app/lib/life/galaxy/worlds');
const YEARS = 400_000;
const galaxies = [['dwarf', 90000], ['spiral', 16838], ['spiral', 1000]].map(([kind, seed]) => W.galaxyFacts(seed, ST.buildGalaxy(seed, { kind, heart: null })));
const told = galaxies.map((g) => H.historyOf(g, { years: YEARS }));
const text = (h) => JSON.stringify(h, (_, v) => (v === Infinity ? 'for ever' : v));
const claim = (n, what, test) => {
  if (only !== null && only !== n) return;
  const say = test();
  console.log(`${n}. ${what}${say ? `: ${say}` : ''}`);
};

claim(1, 'the same twice over', () => {
  assert.equal(text(H.historyOf(galaxies[0], { years: YEARS })), text(told[0]), 'the same galaxy gives the same history');
  assert.notEqual(text({ ...told[1], seed: 0 }), text({ ...told[2], seed: 0 }), 'another galaxy gives another');
});

const LISTS = ['peoples', 'holds', 'ways', 'wars', 'lights', 'within', 'bonds', 'closed', 'works', 'burnt'];
claim(2, 'the rows are what was promised', () => {
  let most = 0;
  told.forEach((h, i) => {
    for (const list of LISTS) {
      let last = -Infinity;
      for (const r of h[list]) {
        assert.ok(r.from >= last && r.to > r.from - 1e-9 && Number.isInteger(r.from), `${list}: in order, and no row ends before it begins`);
        assert.ok(r.cause >= 0 && r.cause < h.causes.length, `${list}: every row has its cause`);
        if (r.end !== undefined) assert.equal(r.end >= 0, r.to !== Infinity, `${list}: what ended has a cause for that too`);
        last = r.from;
      }
    }
    h.causes.forEach((c, k) => assert.ok(c.because < k && c.because >= -1 && F.CAUSE_KINDS.includes(c.kind) && c.much >= 0 && c.much <= 1, 'a cause behind another is an earlier row'));
    const until = new Map();
    for (const r of h.holds) {
      assert.ok((until.get(r.sun) ?? -Infinity) <= r.from, 'one holder a sun at a time');
      until.set(r.sun, r.to);
    }
    const lanes = new Set(galaxies[i].lanes.map((l) => Math.min(l.a, l.b) * 4096 + Math.max(l.a, l.b)));
    for (const w of h.ways) assert.ok(lanes.has(w.a * 4096 + w.b) && h.holds.some((r) => r.people === w.people && (r.sun === w.a || r.sun === w.b) && F.holdsAt(r, Math.max(0, w.from))), 'a held lane is a lane, and its holder stands at an end of it');
    const rows = LISTS.reduce((a, l) => a + h[l].length, h.causes.length);
    assert.ok(rows < 20_000, `under 20,000 rows (${rows})`);
    most = Math.max(most, rows);
  });
  return `at most ${most} rows for ${YEARS.toLocaleString('en-GB')} years`;
});

claim(3, 'fronts lie on lanes, and wars are between neighbours', () => {
  let [fronts, wars, oneWorld] = [0, 0, 0];
  told.forEach((h, i) => {
    const lanes = new Set(galaxies[i].lanes.map((l) => Math.min(l.a, l.b) * 4096 + Math.max(l.a, l.b)));
    const realm = R.realmOf(galaxies[i], 450e6);
    // (Who held a sun at any moment of a year: in one year one may come to a sun and its neighbour give up theirs, and they did touch.)
    const heldIn = (sun, who, year) => h.holds.some((r) => r.sun === sun && r.people === who && r.from <= year && r.to >= year);
    for (const w of h.wars) {
      // (What began before year 0 began on ground whose rows are not told.)
      if (w.from < 0) continue;
      wars += 1;
      // (Or they share a world: the one lives in the other's ground until that very year.)
      const shared = h.within.some((x) => x.people === w.sides[0] && x.under === w.sides[1] && x.from <= w.from && x.to >= w.from);
      oneWorld += shared && w.fronts.length === 0 ? 1 : 0;
      const [p, q] = w.sides;
      const touch = realm.ways.some((x) => (heldIn(x.a, p, w.from) && heldIn(x.b, q, w.from)) || (heldIn(x.a, q, w.from) && heldIn(x.b, p, w.from)));
      assert.ok(shared || touch, `a war begins between two who touch (${h.causes[w.cause].kind}, year ${w.from})`);
      for (const f of w.fronts) {
        fronts += 1;
        assert.ok(lanes.has(f.a * 4096 + f.b), 'a front lies on a lane of the chart');
        assert.ok(f.from >= w.from && (f.to === Infinity ? w.to === Infinity : f.to <= w.to), 'a front lasts no longer than its war');
      }
    }
  });
  assert.ok(wars > 20, `there were wars to look at (${wars})`);
  return `${wars} wars, ${fronts} fronts, ${oneWorld} for a world both live on`;
});

const mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
claim(4, 'who they are decides what they do', () => {
  const LIFE = [], ALL = [];
  for (const h of told) {
    for (const w of h.wars) if (h.causes[w.cause].kind !== 'freedom') {
      LIFE.push(h.peoples[w.sides[0]].values[0]);
      ALL.push(mean(h.peoples.filter((p) => F.holdsAt(p, w.from)).map((p) => p.values[0])));
    }
  }
  assert.ok(mean(LIFE) < mean(ALL) - 4, `who begins a war holds life less dear than those about them (${mean(LIFE).toFixed(0)} against ${mean(ALL).toFixed(0)})`);
  // The same old people, asked two hundred times each what to do about somebody young in its ground: once giving and gentle, once grasping and hard.
  const asked = { giving: {}, grasping: {} };
  H.historyOf(galaxies[1], {
    years: 200_200,
    look: (s) => {
      if (s.year !== 200_000) return;
      const old = s.live.filter((f) => f.suns.length > 3)[0], young = s.live.filter((f) => f !== old)[0];
      for (const [who, LIFE_, SHARING] of [['giving', 70, 70], ['grasping', -60, -60]]) {
        Object.assign(old.values, { LIFE: LIFE_, SHARING });
        for (let i = 0; i < 200; i += 1) {
          young.within = -1;
          CH.regard(s, old, young, old.home);
          const stance = s.out.within.at(-1).stance;
          asked[who][stance] = (asked[who][stance] ?? 0) + 1;
        }
      }
    },
  });
  assert.ok(!asked.giving.use && (asked.grasping.use ?? 0) > 150, `the giving never use the young, the grasping mostly do (${JSON.stringify(asked)})`);
  return `LIFE of those who begin wars ${mean(LIFE).toFixed(0)}, of all ${mean(ALL).toFixed(0)}; the young: ${JSON.stringify(asked)}`;
});

claim(5, 'wars come from want', () => {
  const calm = loader([...swaps, [`${G}laws.ts`, 'steady: 0.14, moonless: 0.3, cold: 0.1', 'steady: 0, moonless: 0, cold: 0'], [`${G}laws.ts`, 'tires: 0.0035', 'tires: 0'], [`${G}laws.ts`, 'bare: 1.05, known: 0.75', 'bare: 3.05, known: 2.75']]);
  const rich = galaxies.map((g) => calm('app/lib/life/galaxy/history').historyOf(g, { years: YEARS }));
  const plenty = rich.map((h) => h.wars.length), real = told.map((h) => h.wars.length);
  // (And where nobody goes short, nobody goes to war for hunger: a war by the clock would.)
  const hungry = (list) => list.reduce((a, h) => a + h.wars.filter((w) => h.causes[w.cause].kind === 'hunger').length, 0);
  assert.ok(hungry(told) > 10 && hungry(rich) < hungry(told) * 0.15, `hardly a war for hunger where all have plenty (${hungry(rich)} against ${hungry(told)})`);
  assert.ok(mean(plenty) < mean(real) * 0.4, `where all have plenty, far fewer wars (${plenty.join(', ')} against ${real.join(', ')})`);
  return `${plenty.join(', ')} where all have plenty, ${real.join(', ')} as it is; for hunger ${hungry(rich)} against ${hungry(told)}`;
});

claim(6, 'every choice says why, and a year is read at once', () => {
  let lines = 0;
  told.forEach((h, i) => {
    const names = { history: h, suns: galaxies[i].suns.map((s) => s.name), places: R.realmOf(galaxies[i], 450e6).places };
    h.causes.forEach((c, k) => {
      for (const self of [-1, c.who]) assert.ok(!/undefined|null|NaN|\bthem's\b|  /.test(N.whyLine(names, k, self)) && N.whyLine(names, k, self).length > 12, `a cause one can read: ${N.whyLine(names, k, self)}`);
    });
    const all = C.chronicleOf(names);
    lines += all.length;
    assert.ok(all.length >= 20 && all.every((l) => !/undefined|null|NaN|  /.test(l.text)), 'a chronicle one can read');
  });
  const h = told[1];
  const t = performance.now();
  for (let y = 0; y < 400; y += 1) for (const list of LISTS) F.at(h[list], y * 1_000);
  const each = (performance.now() - t) / 400;
  assert.ok(each < 1, `one year of everything in ${each.toFixed(3)} ms`);
  return `${lines} lines of chronicle; one year of everything in ${each.toFixed(3)} ms`;
});

claim(7, 'sums every browser does alike', () => {
  const dir = path.join(ROOT, 'app/lib/life/galaxy');
  for (const name of fs.readdirSync(dir)) {
    let code = fs.readFileSync(path.join(dir, name), 'utf8').replace(/\r\n/g, '\n');
    for (const [file, from, to] of swaps) if (`life/galaxy/${name}` === file) code = code.replace(from, to);
    const bare = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const word of ['Math.sin', 'Math.cos', 'Math.pow', 'Math.exp', 'Math.log', 'Math.hypot', 'Math.random', 'Date', 'performance', 'toLocaleLowerCase']) assert.ok(!bare.includes(word), `${name} uses no ${word}`);
  }
});
console.log('PEOPLES AND LANES: all held');
