/**
 * THE FIRST DIVE AFTER A FRESH START (2026-12-25: 180 to 250 ms in one picture on two real machines): what a dive costs is spread over pictures, not over steps, for a page that is behind takes up to three steps in one.
 *   1 ONE COST A PICTURE: with one step a picture or three, no picture before the galaxy is shown has two of these: the galaxy finished, its sky made, a step of its sky, a piece of the practised drawing
 *   2 A DIVE TAKES THE SAME PICTURES ON EVERY MACHINE: from its sky made till it is shown, whatever the clock says and however many steps a picture takes
 *   3 the page's first galaxy is drawn unseen before it is shown, small and at its own size; the next one, and any once the warm-up is through, are not
 *   4 that changes nothing: practised in pieces or drawn as often at once, it looks the same from the same place, cell for cell, after as many steps of its sky
 *   5 a galaxy's dots, laid out by rounds in pieces, are those the sort gave
 *   6 NO ROLL IS LOST: so many quick rolls of the wheel lead to the same place whether the way in waits (a page just opened, one that is behind) or not
 * Reads no real clock.   node Temp/check-omega-first-dive.cjs [--only 1,3]    --plants (each planted fault must be caught)
 * Its files: app/lib/backdrops/cyclical/dive.ts, cyclical/galaxies.ts, cyclical/hearth-map.ts, starfieldplus/hearth.ts, starfieldplus/hearth-live.ts, starfieldplus/hearth-dots.ts, starfieldplus/sim.ts, shared/slices.ts
 */
const { spawnSync } = require('node:child_process');
const { side, loader } = require('./no-hitch/kit.cjs');
const ROOT = require('node:path').join(__dirname, '..');
const DIVE = 'cyclical/dive.ts';
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  late: [DIVE, 'PICTURE.late = PICTURE.steps > 1 && ', 'PICTURE.late = false && ', '1'],
  together: [DIVE, 'const finished = (): boolean => MADE.kept !== PICTURE.kept;', 'const finished = (): boolean => false;', '1'],
  clocked: [DIVE, '  if (stand.first.next().done === true) {', '  let more = false;\n  do more = stand.first.next().done !== true;\n  while (more && CYCLICAL_CLOCK.perf() - from < WANTED_MS);\n  if (!more) {', '2'],
  never: [DIVE, '    if (PRACTISED.done || WARM.drawn >= WARM.most) return true;', '    return true;', '3'],
  again: [DIVE, '    PRACTISED.done = true;\n', '', '3'],
  steps: [DIVE, 'const galaxy = waits ? null : state.galaxy;', 'const galaxy = state.galaxy;', '4'],
  loses: [DIVE, 'const behind = way.rolls.length > 0 || way.asked > way.gone;', 'const behind = false;', '6'],
  early: [DIVE, 'way.rolls[0].at <= way.gone', 'way.rolls[0].at <= way.asked', '6'],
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
const only = opt('only')?.split(',') ?? ['1', '2', '3', '4', '5', '6'];
let [claims, bad] = [0, 0];
const ok = (good, words) => { claims += 1; if (!good) { bad += 1; console.log(`  RED  ${words}`); } else if (process.argv.includes('--say')) console.log(`  ok   ${words}`); };
const hash = (px) => { let s = 0; for (let i = 0; i < px.length; i += 1) s = (Math.imul(s, 31) + px[i]) | 0; return s; };

/** A page just opened, its view as near as the web goes on a galaxy not made yet; the hour stands, and the clock goes on by `tick` ms each time it is asked. */
function page({ tick = 0.02, warm = false, free = false } = {}) {
  // (`free`: every step of a late picture may take what it likes, as before.)
  const me = side(ROOT, { plants: free ? [PLANTS.late.slice(0, 3)] : planted });
  const [D, G, F] = [me.O, me.L('cyclical/galaxies.ts'), me.L('starfieldplus/sim.ts')];
  let at = 0;
  me.S.CYCLICAL_CLOCK.perf = () => (at += tick);
  if (warm) D.WARM.drawn = D.WARM.most;
  // (What is drawn in pieces at the window's own size, and small.)
  const drawn = { small: 0, whole: 0, steps: new Map() };
  const { renderSteps, starfieldplusEngine } = F;
  F.renderSteps = (sky, values, px, ...rest) => { if (sky === me.state.stand?.galaxy) drawn[px.length === me.px.length ? 'whole' : 'small'] += 1; return renderSteps(sky, values, px, ...rest); };
  const { step } = starfieldplusEngine;
  starfieldplusEngine.step = (sky, ...rest) => { drawn.steps.set(sky, (drawn.steps.get(sky) ?? 0) + 1); return step(sky, ...rest); };
  const picture = (steps = 1) => { for (let n = 0; n < steps; n += 1) me.engine.step(me.state, me.v, me.env); me.engine.render(me.state, me.v, me.px, me.palette, me.env); };
  me.engine = me.L('cyclical/survey.ts').surveyEngine;
  for (let k = 0; k < 6; k += 1) picture();
  return { me, D, G, F, drawn, picture };
}
/** Goes in to the `nth` galaxy from the middle, `steps` steps a picture: what each picture had to do, till it is shown. */
function dive(p, steps, nth = 0, instead = null) {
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
  me.act('wheel-in');
  const rows = [];
  for (let k = 0; k < 900; k += 1) {
    const was = { kept: G.MADE.kept, sky: me.state.stand?.galaxy ?? null, first: me.state.stand?.first, steps: drawn.steps.get(me.state.stand?.galaxy) ?? 0 };
    picture(steps);
    const stand = me.state.stand ?? null;
    if (stand === null) { if (me.state.rung === 'galaxy') { rows.push({ finished: 0, sky: 0, steps: 0, piece: 0, shown: true }); break; } rows.push({ finished: G.MADE.kept - was.kept, sky: 0, steps: 0, piece: 0 }); continue; }
    const shown = p.D.standShare(me.state) > 0;
    rows.push({ finished: G.MADE.kept - was.kept, sky: stand.galaxy === was.sky ? 0 : 1, steps: (drawn.steps.get(stand.galaxy) ?? 0) - (stand.galaxy === was.sky ? was.steps : 0), piece: typeof stand.first === 'object' || (stand.first === 'done' && was.first !== 'done') ? 1 : 0, shown });
    if (shown) break;
    if (instead !== null && stand.steps === p.D.DIVE.unseen - 1) { instead(stand); instead = null; }
  }
  return { rows, dot, stand: me.state.stand ?? null };
}
const span = ({ rows }) => { const from = rows.findIndex((r) => r.sky === 1), to = rows.findIndex((r) => r.shown); return from < 0 || to < 0 ? -1 : to - from; };

if (only.includes('1')) for (const steps of [1, 2, 3]) {
  const p = page();
  const { rows } = dive(p, steps);
  const before = rows.filter((r) => !r.shown);
  const cost = (r) => (r.finished > 0 ? 1 : 0) + r.sky + r.steps + r.piece;
  const two = before.findIndex((r) => cost(r) > 1);
  ok(rows.some((r) => r.shown) && rows.some((r) => r.sky === 1), `1 ${steps} a picture: the galaxy is made and shown (${rows.length} pictures)`);
  ok(rows.some((r) => r.finished > 0) && rows.some((r) => r.piece === 1), `1 ${steps} a picture: it was not made before, and it is practised`);
  ok(two < 0, `1 ${steps} a picture: no picture has two of a dive's costs (${two < 0 ? 'none' : `picture ${two + 1} of ${rows.length}: ${JSON.stringify(before[two])}`})`);
}
if (only.includes('2')) {
  const spans = [[1, 0.0001], [1, 0.02], [1, 7], [2, 0.02], [3, 0.02], [3, 7]].map(([steps, tick]) => span(dive(page({ tick }), steps)));
  ok(spans[0] > 10 && spans[0] < 40, `2 from its sky to its being shown ${spans[0]} pictures: more than ten, less than forty`);
  ok(spans.every((n) => n === spans[0]), `2 as many with a quick clock, a slow one, and one, two or three steps a picture (${spans.join(', ')})`);
}
if (only.includes('3')) {
  const p = page();
  dive(p, 1);
  ok(p.drawn.small === 1 && p.drawn.whole === 1, `3 the page's first galaxy is drawn unseen, small and whole (${p.drawn.small}, ${p.drawn.whole})`);
  const q = { ...p };
  for (let k = 0; k < 200 && p.me.state.rung !== 'galaxy'; k += 1) p.picture();
  for (let k = 0; k < 900 && p.me.state.rung !== 'cosmos'; k += 1) { if (k % 60 === 0) p.me.act('wide'); p.picture(); }
  ok(p.me.state.rung === 'cosmos', '3 (out again on the web)');
  const next = dive(q, 1, 3);
  ok(next.rows.some((r) => r.shown) && p.drawn.small === 1 && p.drawn.whole === 1, `3 the next one is not (${p.drawn.small}, ${p.drawn.whole})`);
  const w = page({ warm: true });
  const third = dive(w, 1);
  ok(third.rows.some((r) => r.shown) && w.drawn.small + w.drawn.whole === 0, `3 nor any once the warm-up is through (${w.drawn.small}, ${w.drawn.whole})`);
}
if (only.includes('4')) {
  // (The web rolls on while it is practised, so it is first seen from a little nearer: both are looked at from the one place.)
  let from = null;
  const seen = [false, true].map((warm) => {
    const p = page({ warm });
    // (Without the practice: drawn as often, at the same moment, each at once.)
    const { stand } = dive(p, 1, 0, warm ? ({ galaxy, seed, laid }) => {
      const { w, h, camera } = galaxy, { focal } = camera, small = [w >> 3, h >> 3], values = p.D.skyValues(galaxy, seed, laid), env = { ...p.me.env, pointer: null, solids: [] };
      [galaxy.w, galaxy.h, camera.focal] = [...small, (focal * small[0]) / w];
      p.F.starfieldplusEngine.render(galaxy, values, new Uint32Array(small[0] * small[1]), p.me.palette, { ...env, w: small[0], h: small[1] });
      [galaxy.w, galaxy.h, camera.focal] = [w, h, focal];
      p.F.starfieldplusEngine.render(galaxy, values, new Uint32Array(w * h), p.me.palette, env);
    } : null);
    const px = new Uint32Array(p.me.px.length);
    const { galaxy } = stand;
    from ??= { camera: { ...galaxy.camera }, visit: { ...galaxy.visit }, outer: { p: galaxy.outer.p, sun: galaxy.outer.sun } };
    Object.assign(galaxy.camera, from.camera);
    Object.assign(galaxy.visit, from.visit);
    Object.assign(galaxy.outer, from.outer);
    p.F.starfieldplusEngine.render(galaxy, p.D.skyValues(galaxy, stand.seed, stand.laid), px, p.me.palette, p.me.env);
    return { hash: hash(px), lit: px.reduce((n, c) => n + (c === 0 ? 0 : 1), 0), steps: p.drawn.steps.get(galaxy), px };
  });
  let off = 0;
  for (let i = 0; i < seen[0].px.length; i += 1) if (seen[0].px[i] !== seen[1].px[i]) off += 1;
  ok(seen[0].lit > 100, `4 (there is something to see: ${seen[0].lit} cells)`);
  ok(seen[0].steps === seen[1].steps, `4 as many steps of its sky with the practice as without (${seen[0].steps}, ${seen[1].steps})`);
  ok(off === 0, `4 from the same place it looks as it does when it was drawn as often at once (${off} cells of ${seen[0].lit} differ)`);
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
if (only.includes('6')) {
  // (Rolled in from half as near as the web goes, over a galaxy not made yet; then left alone till all has come to rest.)
  const rolled = (p, steps, many, every) => {
    const { me, G } = p;
    const near = [];
    const { matter } = me.cosmos.cycle;
    for (let i = 0; i < matter.n; i += 1) if (me.cosmos.rails.matterIn[i] !== 1) { const c = me.S.dotAt(me.cosmos, i, me.env); if (c) near.push([Math.hypot(c.x - 192, c.y - 108), i]); }
    near.sort((a, b) => a[0] - b[0]);
    const dot = near.map(([, i]) => i).find((i) => p.D.dotPlace(me.cosmos, i, me.v).stage === 'burning' && !G.galaxyMade(G.galaxySeed(me.cosmos.u, me.cosmos.n, matter, i)));
    me.state.stand = null;
    me.cosmos.root.cam = { ...me.S.camForDot(me.cosmos, dot, me.S.ZOOM.most / 2, 192, 108, me.env) };
    me.cosmos.root.camTo = { ...me.cosmos.root.cam };
    me.env.pointer = { x: 192, y: 108, down: false, shift: false };
    let inAt = -1;
    for (let k = 0; k < 420; k += 1) {
      if (k % every === 0 && k / every < many) me.act('wheel-in');
      p.picture(steps);
      if (inAt < 0 && me.state.rung === 'galaxy') inAt = k;
    }
    const { visit } = me.state.galaxy ?? {};
    return { inAt, sun: visit?.system ?? -1, zoom: visit?.zoom ?? 0 };
  };
  let waited = 0;
  for (const [steps, many, every] of [[1, 6, 2], [1, 8, 2], [1, 8, 4], [1, 11, 3], [3, 6, 2], [3, 8, 4]]) {
    const [was, now] = [rolled(page({ warm: true, free: true }), steps, many, every), rolled(page(), steps, many, every)];
    if (now.inAt > was.inAt + 5) waited += 1;
    ok(was.inAt > 0 && was.sun === now.sun && Math.abs(was.zoom / now.zoom - 1) < 0.01, `6 ${many} rolls, one every ${every} pictures of ${steps}: in at picture ${now.inAt} and not ${was.inAt}, and at the same place (star ${now.sun} at ${now.zoom.toPrecision(4)}; else ${was.sun} at ${was.zoom.toPrecision(4)})`);
  }
  ok(waited === 6, `6 (each of them waited on its way in: ${waited} of 6)`);
}
console.log(`${claims} claims, ${bad} red`);
process.exit(bad === 0 ? 0 : 1);
