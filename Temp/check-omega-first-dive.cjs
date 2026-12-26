/**
 * THE FIRST DIVE AFTER A FRESH START (2026-12-25: 180 to 250 ms in one picture on two real machines): what a dive costs is spread over pictures, not over steps, for a page that is behind takes up to three steps in one (and says so: `env.behind`).
 *   1 ONE COST A PICTURE: with one step a picture or three, no picture before the galaxy is shown has two of these: the galaxy finished, its sky made, a step of its sky
 *   2 THE WAY IN IS NOT A STEP LONGER: from its sky made till it is shown as many pictures as once all is warm, whatever the clock says and however many steps a picture takes
 *     (The first shape of this cure practised on the way in: 27 steps later than main, and twelve checks of other lanes went red.)
 *   3 the page's first galaxy is not said to be made before the warm-up has drawn the first of its small pictures; one that is entered at once waits for nothing
 *   4 that changes nothing: the pictures of the way in are the ones of a page that nobody touched till its own warm-up had drawn as often, cell for cell
 *   5 a galaxy's dots, laid out by rounds in pieces, are those the sort gave
 *   6 A VERY SLOW MACHINE GETS IN: however long each look at the clock takes, so much is made in every picture that waits
 *   7 WORK AHEAD GOES ON on a page that is steadily behind: with two or three steps in every picture, whichever step it began with, the warm-up gets on, and the galaxy in the middle of the web and the one
 *     for the turn of a universe are made
 * Reads no real clock.   node Temp/check-omega-first-dive.cjs [--only 1,3]    --plants (each planted fault must be caught)
 * Its files: app/lib/backdrops/cyclical/dive.ts, cyclical/galaxies.ts, cyclical/hearth-map.ts, starfieldplus/hearth.ts, starfieldplus/hearth-live.ts, starfieldplus/hearth-dots.ts, starfieldplus/sim.ts, shared/slices.ts
 */
const { spawnSync } = require('node:child_process');
const { side, loader } = require('./no-hitch/kit.cjs');
const ROOT = require('node:path').join(__dirname, '..');
const DIVE = 'cyclical/dive.ts';
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  late: [DIVE, 'PICTURE.late = env.behind === true && ', 'PICTURE.late = false && ', '1'],
  together: [DIVE, 'const finished = (): boolean => MADE.kept !== PICTURE.kept;', 'const finished = (): boolean => false;', '1'],
  never: [DIVE, 'const FIRST_DRAWN = 1;', 'const FIRST_DRAWN = 0;', '3'],
  atonce: ['cyclical/galaxies.ts', '  FIRST.steps = null;\n  const made', '  const made', '3'],
  longer: [DIVE, 'const waits = state.rung === \'in\' && state.fade <= DIVE.unseen && PICTURE.late;', 'const waits = state.rung === \'in\' && state.fade <= DIVE.unseen && (PICTURE.late || (WARM.drawn < WARM.most && ((globalThis as any).HELD = ((globalThis as any).HELD ?? 0) + 1) < 9));', '2'],
  stuck: [DIVE, 'if (n >= WAITED_LEAST && now >= until) break;', 'if (now >= until) break;', '6'],
  parity: [DIVE, '  if (!PICTURE.late) state.odd = !state.odd;', '  state.odd = !state.odd;', '7'],
  waits: [DIVE, 'WARM.drawn < Math.min(FIRST_DRAWN, WARM.most)', 'WARM.drawn < FIRST_DRAWN', '6'],
  rounds: ['starfieldplus/hearth-dots.ts', 'sorts[q] = byRound.flat();', 'sorts[q] = byRound.reverse().flat();', '5'],
};
const opt = (name) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? null : process.argv[i + 1]; };
if (process.argv.includes('--plants')) {
  let missed = 0;
  for (const [name, [, , , by]] of Object.entries(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename, '--only', by, '--plant', name], { encoding: 'utf8' });
    const red = (run.stdout.match(/^ {2}RED .*/gm) ?? []).slice(0, 2);
    const caught = red.length > 0 && run.status === 1;
    if (!caught) missed += 1;
    console.log(`${caught ? 'caught    ' : 'NOT CAUGHT'} ${name}\n${caught ? red.join('\n') : (run.stdout + run.stderr).slice(-600)}`);
  }
  process.exit(missed === 0 ? 0 : 1);
}
const planted = opt('plant') === null ? [] : [PLANTS[opt('plant')].slice(0, 3)];
const only = opt('only')?.split(',') ?? ['1', '2', '3', '4', '5', '6', '7'];
// (Some of the engine's work goes by how long a picture took: a clock of the check's own, or two rides alike would differ by the machine's mood.)
let asked = 0;
performance.now = () => (asked += 0.01);
let [claims, bad] = [0, 0];
const ok = (good, words) => { claims += 1; if (!good) { bad += 1; console.log(`  RED  ${words}`); } else if (process.argv.includes('--say')) console.log(`  ok   ${words}`); };
const hash = (px) => { let s = 0; for (let i = 0; i < px.length; i += 1) s = (Math.imul(s, 31) + px[i]) | 0; return s; };

/** A page just opened, its view as near as the web goes on a galaxy not made yet; the hour stands, and the clock goes on by `tick` ms each time it is asked. */
function page({ tick = 0.02, warm = false, waited = false, f = 0.43 } = {}) {
  asked = 0;
  const me = side(ROOT, { f, plants: planted });
  const [D, G, F] = [me.O, me.L('cyclical/galaxies.ts'), me.L('starfieldplus/sim.ts')];
  let at = 0;
  me.S.CYCLICAL_CLOCK.perf = () => (at += tick);
  if (warm) D.WARM.drawn = D.WARM.most;
  // (How many steps each sky has had.)
  const drawn = { steps: new Map() };
  const { starfieldplusEngine } = F;
  const { step } = starfieldplusEngine;
  starfieldplusEngine.step = (sky, ...rest) => { drawn.steps.set(sky, (drawn.steps.get(sky) ?? 0) + 1); return step(sky, ...rest); };
  const picture = (steps = 1) => { for (let n = 0; n < steps; n += 1) { me.env.behind = n > 0; me.engine.step(me.state, me.v, me.env); } me.engine.render(me.state, me.v, me.px, me.palette, me.env); };
  me.engine = me.L('cyclical/survey.ts').surveyEngine;
  // (`waited`: nobody touched it till the warm-up had drawn as many small pictures as the practice does.)
  for (let k = 0; k < 6 || (waited && D.WARM.drawn < 1); k += 1) picture();
  return { me, D, G, F, drawn, picture };
}
/** Goes in to the `nth` galaxy from the middle, `steps` steps a picture: what each picture had to do, till it is shown. */
function dive(p, steps, nth = 0, most = 900, idle = 0) {
  const { me, G, drawn, picture } = p;
  const near = [];
  const { matter } = me.cosmos.cycle;
  for (let i = 0; i < matter.n; i += 1) if (me.cosmos.rails.matterIn[i] !== 1) { const c = me.S.dotAt(me.cosmos, i, me.env); if (c) near.push([Math.hypot(c.x - 192, c.y - 108), i]); }
  near.sort((a, b) => a[0] - b[0]);
  const dot = near.map(([, i]) => i)// (One that is alight.)
    .filter((i) => p.D.dotPlace(me.cosmos, i, me.v).stage === 'burning' && !G.galaxyMade(G.galaxySeed(me.cosmos.u, me.cosmos.n, matter, i)))[nth];
  me.state.stand = null;
  me.cosmos.root.cam = { ...me.S.camForDot(me.cosmos, dot, me.S.ZOOM.most, 192, 108, me.env) };
  me.cosmos.root.camTo = { ...me.cosmos.root.cam };
  me.env.pointer = { x: 192, y: 108, down: false, shift: false };
  for (let k = 0; k < idle; k += 1) picture();
  me.act('wheel-in');
  const rows = [];
  for (let k = 0; k < most; k += 1) {
    const was = { kept: G.MADE.kept, sky: me.state.stand?.galaxy ?? null, steps: drawn.steps.get(me.state.stand?.galaxy) ?? 0 };
    picture(steps);
    const stand = me.state.stand ?? null;
    if (stand === null) { if (me.state.rung === 'galaxy') { rows.push({ finished: 0, sky: 0, steps: 0, shown: true }); break; } rows.push({ finished: G.MADE.kept - was.kept, sky: 0, steps: 0 }); continue; }
    const shown = p.D.standShare(me.state) > 0;
    rows.push({ finished: G.MADE.kept - was.kept, sky: stand.galaxy === was.sky ? 0 : 1, steps: (drawn.steps.get(stand.galaxy) ?? 0) - (stand.galaxy === was.sky ? was.steps : 0), shown });
    if (shown) break;
  }
  return { rows, dot, stand: me.state.stand ?? null };
}
const span = ({ rows }) => { const from = rows.findIndex((r) => r.sky === 1), to = rows.findIndex((r) => r.shown); return from < 0 || to < 0 ? -1 : to - from; };

if (only.includes('1')) for (const steps of [1, 2, 3]) {
  const p = page();
  const { rows } = dive(p, steps);
  const before = rows.filter((r) => !r.shown);
  const cost = (r) => (r.finished > 0 ? 1 : 0) + r.sky + r.steps;
  const two = before.findIndex((r) => cost(r) > 1);
  ok(rows.some((r) => r.shown) && rows.some((r) => r.sky === 1), `1 ${steps} a picture: the galaxy is made and shown (${rows.length} pictures)`);
  ok(rows.some((r) => r.finished > 0), `1 ${steps} a picture: it was not made before`);
  ok(two < 0, `1 ${steps} a picture: no picture has two of a dive's costs (${two < 0 ? 'none' : `picture ${two + 1} of ${rows.length}: ${JSON.stringify(before[two])}`})`);
}
if (only.includes('2')) {
  const warm = span(dive(page({ warm: true }), 1));
  const spans = [[1, 0.0001], [1, 0.02], [1, 7], [2, 0.02], [3, 0.02], [3, 7]].map(([steps, tick]) => span(dive(page({ tick }), steps)));
  ok(warm > 0 && warm < 8, `2 once all is warm it is ${warm} pictures from its sky to its being shown`);
  ok(spans.every((n) => n === warm), `2 as many for a page just opened, with a quick clock, a slow one, and one, two or three steps a picture (${spans.join(', ')})`);
}
if (only.includes('3')) {
  const p = page();
  const { matter } = p.me.cosmos.cycle;
  const seedOf = (i) => p.G.galaxySeed(p.me.cosmos.u, p.me.cosmos.n, matter, i);
  const before = p.D.WARM.drawn;
  const { rows, dot } = dive(p, 1);
  ok(before === 0 && p.G.galaxyMade(seedOf(dot)) && p.D.WARM.drawn >= 1, `3 a page just opened: the warm-up had drawn ${before}, and ${p.D.WARM.drawn} when its first galaxy was made (${rows.length} pictures)`);
  const q = page();
  let at = 0;
  while (q.me.cosmos.rails.matterIn[at] === 1 || q.G.galaxyMade(q.G.galaxySeed(q.me.cosmos.u, q.me.cosmos.n, q.me.cosmos.cycle.matter, at))) at += 1;
  const had = q.D.WARM.drawn;
  q.D.dive(q.me.state, at, q.me.v, q.me.env);
  ok(q.me.state.rung === 'in' && q.D.WARM.drawn === had, `3 one entered at once is there at once, and nothing is practised for it (${q.me.state.rung}, ${had} and ${q.D.WARM.drawn})`);
}
if (only.includes('4')) {
  // (The hour stands, so the web is the same however long the galaxy takes to make; but it twinkles by its steps: the warm page, whose galaxy is made sooner, looks on for as many pictures first.)
  const long = [false, true].map((warm) => dive(page({ waited: warm }), 1).rows.length);
  const seen = [false, true].map((warm) => {
    const p = page({ waited: warm });
    dive(p, 1, 0, 900, warm ? long[0] - long[1] : 0);
    const list = [];
    for (let k = 0; k < 40; k += 1) { list.push(p.me.px.slice()); p.picture(); }
    return list;
  });
  const off = seen[0].map((px, k) => px.reduce((n, c, i) => n + (c === seen[1][k][i] ? 0 : 1), 0));
  if (process.argv.includes('--say')) console.log(`       (${long.join(' and ')} pictures to its being shown)`);
  ok(seen[0].at(-1).some((c, i) => c !== seen[0][0][i]), '4 (it goes on in between)');
  ok(off.every((n) => n === 0), `4 forty pictures from its being shown on: the same as where the page's own warm-up had drawn before anybody touched it (${off.findIndex((n) => n > 0) < 0 ? 'every cell' : `picture ${off.findIndex((n) => n > 0) + 1}: ${off.find((n) => n > 0)} cells differ`})`);
}
if (only.includes('5')) {
  const L = loader(ROOT, planted);
  L('cyclical/sim.ts');
  const [S, P, H] = [L('cyclical/structure.ts'), L('cyclical/places.ts'), L('starfieldplus/hearth-dots.ts')];
  const { dotsOf, DOTS } = H;
  for (const kind of ['spiral', 'dwarf', 'giant']) {
    const { portrait } = S.buildGalaxy(202, { kind, heart: P.heartOf(kind, 202) });
    const g = portrait.grains;
    const unit = portrait.radius;
    // As it was: counted, then sorted by the round (a sort that keeps the order of equals).
    const rows = Array.from({ length: 256 }, () => []);
    for (let i = 0; i < g.n; i += 1) if (g.far === undefined || g.far[i] > 0) rows[255 - g.light[i]].push(i);
    const by = rows.flat(), n = Math.min(by.length, DOTS.most), of = by.slice(0, Math.min(n, DOTS.least)), sorts = [[], [], [], []];
    for (let k = of.length; k < by.length; k += 1) sorts[g.far === undefined ? 1 : Math.min(3, g.far[by[k]])].push(by[k]);
    const [held, round] = [new Map(), new Map()];
    const count = (i) => { const place = Math.round((g.x[i] / unit) * 50) * 4096 + Math.round((g.z[i] / unit) * 50), r = held.get(place) ?? 0; held.set(place, r + 1); round.set(i, r); };
    of.forEach(count);
    for (const sort of sorts) { sort.forEach(count); sort.sort((a, b) => round.get(a) - round.get(b)); }
    const next = [0, 0, 0, 0], shares = [0, 0.25, 0.22, 0.53];
    while (of.length < n) { let best = 0; for (let q = 1; q < 4; q += 1) if (next[q] < sorts[q].length && (best === 0 || (next[q] + 1) * shares[best] < (next[best] + 1) * shares[q])) best = q; if (best === 0) break; of.push(sorts[best][next[best]]); next[best] += 1; }
    const dots = dotsOf(g, unit);
    let off = dots.n === of.length ? 0 : 1e6;
    for (let k = 0; k < of.length && off < 1e6; k += 1) if (dots.at[k * 3] !== Math.fround(g.x[of[k]] / unit) || dots.at[k * 3 + 1] !== Math.fround(g.y[of[k]] / unit) || dots.at[k * 3 + 2] !== Math.fround(g.z[of[k]] / unit) || dots.round[k] !== Math.min(63, round.get(of[k]))) off += 1;
    ok(of.length > 100 && off === 0, `5 a ${kind}'s ${of.length} dots are the ones the sort gave, in its order (${off} are not)`);
  }
}
if (only.includes('6')) for (const [tick, off] of [[0.02, false], [12, false], [400, false], [0.02, true]]) {
  const p = page({ tick });
  if (off) p.D.WARM.most = 0;
  const { rows } = dive(p, 1, 0, 400);
  ok(rows.some((r) => r.shown), `6 each look at the clock ${tick} ms on${off ? ', the warm-up switched off' : ''}: one is in after ${rows.length} pictures`);
}
if (only.includes('7')) for (const steps of [2, 3]) for (const odd of [false, true]) {
  const words = `${steps} steps a picture, begun on an ${odd ? 'odd' : 'even'} one`;
  const till = (p, there, most = 400) => { p.me.state.odd = odd; let k = 0; for (; k < most && !there(); k += 1) p.picture(steps); return k; };
  // Nobody at the pointer, the whole map: the warm-up.
  const a = page();
  a.me.env.pointer = null;
  const warmed = till(a, () => a.D.WARM.drawn > 0);
  ok(a.D.WARM.drawn > 0, `7 ${words}: the warm-up draws (${warmed} pictures)`);
  // The web near by, nobody at the pointer, all warm: the galaxy in the middle is `standStep`'s alone to make.
  const b = page({ warm: true });
  const { matter } = b.me.cosmos.cycle;
  const seedOf = (i) => b.G.galaxySeed(b.me.cosmos.u, b.me.cosmos.n, matter, i);
  let dot = 0;
  while (b.me.cosmos.rails.matterIn[dot] === 1 || b.G.galaxyMade(seedOf(dot))) dot += 1;
  b.me.cosmos.root.cam = { ...b.me.S.camForDot(b.me.cosmos, dot, 30, 192, 108, b.me.env) };
  b.me.cosmos.root.camTo = { ...b.me.cosmos.root.cam };
  b.me.env.pointer = null;
  const had = b.G.MADE.kept;
  const stood = till(b, () => b.G.MADE.kept > had);
  ok(b.G.MADE.kept > had, `7 ${words}: the galaxy in the middle of the web is made (${stood} pictures)`);
  // Put out of a galaxy at the end of a universe: the next one's, `stayStep`'s alone.
  const c = page({ warm: true, f: 0.99 });
  c.me.env.pointer = null;
  const { cosmos } = c.me;
  const [hole] = cosmos.cycle.holes;
  c.me.state.stay = { n: cosmos.n, hole: hole.id, x: cosmos.rails.holeX[0], y: cosmos.rails.holeY[0], at: c.me.now, of: null, dot: -1 };
  const before = c.G.MADE.kept;
  const next = till(c, () => c.G.MADE.kept > before);
  ok(cosmos.next !== null && c.me.state.stay !== null && c.G.MADE.kept > before, `7 ${words}: the galaxy for the turn of the universe is made (${next} pictures)`);
}
console.log(`${claims} claims, ${bad} red`);
process.exit(bad === 0 ? 0 : 1);
