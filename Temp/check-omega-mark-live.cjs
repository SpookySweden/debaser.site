/**
 * MARK AND GO in OMEGA's sky (Luke, 2026-12-12: "click to engage, makes it marked, then wheel to centre and go towards";
 * `app/lib/backdrops/cyclical/mark-live.ts`), driven as a hand drives it: pressed, let go, rolled, every frame looked at.
 *   1. a click on another system's sun marks it and moves nothing: every camera, and every picture under the mark, is the unclicked sky's;
 *   2. rolled in 40 times and out 40, the first camera is back to the last bit (from a system, from the gulf, from the far end, from the drift);
 *   3. on the way no frame turns the view by more than 2.4 degrees, nor brings a sun or a world more than 1.2 times nearer, nor passes through a sun
 *      (3w: a world that sweeps by of itself, farther in the frame than it is off, no more than 1.25 times);
 *   4. at the hand-over, and half way where the ruler changes, nothing drawn jumps by more than a cell beyond how it was moving; no flight plays;
 *      the ruler's reading goes on as it went (but the gas round the star followed takes its colour at once, half way, as at any pick today);
 *   5. let go (a click on empty sky, ESC): the view stays, and the sky is the unmarked sky's, cell for cell; let go on the way it stays too;
 *   6. a click on something in the system he is in does what it did, and with nothing marked so does the wheel; switched off, everything does;
 *   7. a key that flies, a mark's flight or leaving the galaxy takes the mark away, and leaves nothing drawn;
 *   8. the mark stands round the star at every DOT SIZE, in a small window and through each way of seeing, its words whole on the screen;
 *      the star behind you, a small arrow at the edge on its side;
 *  10. every star a hand can point at (from a dozen systems, in a system, just out of it, between the suns and at GALAXY, 1920 by 1080 and a small window, the big
 *      card laid on the desk when one opens): what the hover names is what the click marks, and nothing flies (`OMEGA_MARK_WALK=all`: every single one, a long run);
 *  11. the click that marks opens no big card, a second one on that star does; the view stands still while a star is marked and nothing is rolled;
 *  12. let go of a star, in the turn or on the way, and a world of the system followed flown to: from when the view has come round to it, it is in the middle, and it
 *      is there as he arrives (ROLL JUMP, 2026-12-24: up to 110 degrees off, for most of a second, wherever the flight was long);
 *  13. whatever waits, ends: a flight to a world of the shortest years at the fastest clock is there within two seconds of its own time, and throws no frame; a view
 *      still coming round, or back to how the web has the galaxy, holds the way out for 140 pictures at the most;
 *   9. the chosen one's cell is never under 0.85 of its colour, and its cross never longer than it truly has there.
 *
 *   5 to 11 stand in four galaxies: a spiral, another, a giant, a dwarf; 12 in others, whatever they are: 2015 at three moments, and five drawn by fixed seeds. Run whole, it runs its parts side by side, each a process of its own (`OMEGA_MARK_ONLY`, `OMEGA_MARK_KIND`).
 *
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/knobs.ts app/lib/backdrops/engine.ts --outDir Temp/omega-mark-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *
 *   OMEGA_MARK_PLANT=<name> breaks the code on purpose (`PLANTS`): each must be seen red. `--plants` runs them all, four at a time.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const OUT = path.join(process.env.OMEGA_MARK_OUT || path.join(__dirname, 'omega-mark-out'), 'backdrops');

/** Each fault, and the claim that must see it. */
const PLANTS = {
  'a click that flies': [1, [/if \(pending\.moved < hands_picks_1\.CLICK && click\(/, 'if (false && click(']],
  'a hand-over that jumps': [4, [/go\.arrived = true;/, 'go.arrived = true; own.yaw += 0.05;']],
  "a lift past the star's true cross": [9, [/Math\.min\(most, own \+ ([^)]*\))\)/, '(most + 3)']],
  'a mark left behind after leaving the galaxy': [7, [/if \(live !== undefined && \(state\.rung !== 'galaxy' \|\| live\.galaxy !== galaxy\)\)/, 'if (false)'], [/live\.star < 0 \|\| live\.galaxy !== state\.galaxy/, 'live.star < 0']],
  'a way back that is not the way in': [2, [/if \(t <= 0\)\s*return out;/, 'if (t <= 0) { out.x += 1e-6; return out; }'], [/const viewOf = \(galaxy, go, view = go\.view\) => \{/, 'const viewOf = (galaxy, go, view = go.view) => { go.home && !go.far && (go.home.yaw += 1e-9);']],
  'no cap on what comes near': [3, [/if \(may\(want\)\)/, 'if (true)'], [/\(0, mark_go_1\.stepT\)\(go\.leg, go\.t, ([^;]*)\);/, 'go.goal > go.t ? Math.min(go.goal, go.t + 0.4) : Math.max(go.goal, go.t - 0.4);']],
  'no cap on a world that sweeps by': ['3w', [/ && worlds\.every\(\(v\) => within\(a, b, v\)\)/, ''], 'ways'],
  'the way goes through a sun': [3, [/go\.round = roundsOf\([^;]*;/, 'go.round = [];']],
  'let go, it goes back by itself': [5, [/if \(live\.back\)/, 'if (true)']],
  'a turn left on the next flight': [7, [/if \(live\.aside !== null && galaxy\.visit !== live\.left\)/, 'if (false)'], 'hands'],
  'a loose sun taken for a lost one': [7, [/\(0, loose_1\.gone\)\(galaxy\.sb, live\.star\)/, 'galaxy.sb.how[live.star] === 1'], 'hands'],
  'a comet overwritten': [7, [/\(0, fated_hookup_1\.fatedFollowing\)\(galaxy\) \|\| /, ''], 'hands'],
  'words off the edge': [8, [/const x0 = [^;]*;/, 'const x0 = right;']],
  'the arrow on the wrong side': [8, [/\[ax \/ l, ay \/ l\]/, '[-ax / l, -ay / l]']],
  'a light left dim': [9, [/Math\.max\(exports\.MARK_LIVE\.light, now\.light\)/, 'now.light * 0.7']],
  'every click is the mark\'s': [6, [/return visit\.planet < 0 && Math\.min\(visit\.zoom, visit\.shown\) > [^;]*;/, 'return true;']],
  'the star asked for when he lets go': [10, [/\(pressed !== undefined && [^?]*\? pressed\.hit : null\) \?\? now/, 'now'], [/live\.star === hit\[0\] && [^)]*\)\s*return false;/, 'true) return false;']],
  'the big card on the click that marks': [11, [/MARK_LIVE\.quiet && state\.edit/, 'false'], 'still'],
  'the view turns by itself while one is marked': [11, [/if \(live\.star >= 0\)\s*hold\(live, values, env\);/, ''], 'still'],
  'a flight that outruns the view': [12, [/if \(swung\(at\(visit\.arrive, flownNow\)\)\)/, 'if (false)'], [/if \(kept !== undefined && onward === null && swung\([^{]*?\)\)\)/, 'if (false)'], 'flown', 'starfieldplus/step-visit.js'],
  'a flight that never arrives': [13, [/visit\.arrive < 1 && late >= LATEST/, 'false'], 'ends', 'starfieldplus/step-visit.js'],
  'held still for ever after': [11, [/free\(live\.held\);\s*live\.held = live\.drift = null;/, ''], 'still'],
};

/** Claim 12's galaxies: one by its dot, or one drawn by a seed (`drawn`), and the moment. */
const OTHERS = ['2015 at 0.35', '2015 at 0.45', '2015 at 0.55', 'drawn 1 at 0.45', 'drawn 3 at 0.35', 'drawn 4 at 0.55', 'drawn 5 at 0.45', 'drawn 6 at 0.45'];

/** The part of the run each claim is made in. */
const PARTS = { 1: 'click', 2: 'ways', 3: 'ways', 4: 'ways', 5: 'letgo', 6: 'today', 7: 'taken', 8: 'mark', 9: 'mark', 10: 'walk', 11: 'still', 12: 'flown', 13: 'ends' };

if (process.argv.includes('--plants')) {
  const names = Object.keys(PLANTS);
  let bad = 0;
  const next = () => {
    const name = names.shift();
    if (name === undefined) return Promise.resolve();
    return new Promise((done) => {
      let said = '';
      // (The first of a plant is its claim, and that may be a word too, '3w': taken for the part, nothing at all was run.)
      const child = spawn(process.execPath, [__filename], { env: { ...process.env, OMEGA_MARK_PLANT: name, OMEGA_MARK_KIND: PLANTS[name][0] >= 12 ? OTHERS[0] : 'spiral', OMEGA_MARK_WIDE: '480', OMEGA_MARK_ONLY: PLANTS[name].slice(1).find((x) => typeof x === 'string') ?? PARTS[PLANTS[name][0]] } });
      child.stdout.on('data', (d) => (said += d));
      child.stderr.on('data', (d) => (said += d));
      child.on('close', (code) => {
        const line = said.split('\n').find((l) => l.startsWith(`FAIL ${PLANTS[name][0]}.`));
        if (code === 0 || line === undefined) bad += 1;
        console.log(`${code !== 0 && line !== undefined ? 'red  ' : 'NOT SEEN'} ${name}: ${(line ?? said.split('\n').slice(-4).join(' ')).slice(0, 240)}`);
        done(next());
      });
    });
  };
  Promise.all([next(), next(), next(), next()]).then(() => {
    console.log(bad === 0 ? 'every plant seen red' : `${bad} plants not seen`);
    process.exit(bad === 0 ? 0 : 1);
  });
  return;
}

if (process.env.OMEGA_MARK_ONLY === undefined) {
  const { availableParallelism } = require('node:os');
  const jobs = [['ways'], ['click'], ['ends', '2015 at 0.35'], ['ends', '2015 at 0.45']];
  for (const kind of ['spiral', 'another spiral', 'giant', 'dwarf']) for (const name of ['walk', 'hands', 'mark', 'letgo', 'taken', 'today', 'still']) jobs.push([name, kind]);
  for (const one of OTHERS) jobs.push(['flown', one]);
  const all = {};
  const red = [];
  const lines = [];
  const next = () => {
    const job = jobs.shift();
    if (job === undefined) return Promise.resolve();
    return new Promise((done) => {
      let said = '';
      const [name, kind] = job;
      const child = spawn(process.execPath, [__filename], { env: { ...process.env, OMEGA_MARK_ONLY: name, ...(kind === undefined ? {} : { OMEGA_MARK_KIND: kind }) } });
      child.stdout.on('data', (d) => (said += d));
      child.stderr.on('data', (d) => (said += d));
      child.on('close', (code) => {
        const out = said.split('\n');
        const count = out.find((l) => l.startsWith('TOLD '));
        for (const [key, n] of Object.entries(count === undefined ? {} : JSON.parse(count.slice(5)))) all[key] = (all[key] ?? 0) + n;
        const wrong = out.filter((l) => l.startsWith('FAIL '));
        if (code !== 0 && wrong.length === 0) wrong.push(`FAIL 0. ${job.join(', ')}: ended with ${code}: ${out.slice(-4).join(' ').slice(0, 300)}`);
        if (code === 0 && count === undefined) wrong.push(`FAIL 0. ${job.join(', ')}: said nothing`);
        red.push(...wrong);
        lines.push(...out.filter((l) => / rolls, /.test(l)));
        done(next());
      });
    });
  };
  Promise.all(Array.from({ length: Math.max(1, Math.min(4, availableParallelism())) }, next)).then(() => {
    const thin = all.ways < 7 || all.frames < 500 || all.handed < 10 || all.rounds < 2 || all.words < 60 || all.arrows < 12 || all.lights < 60 || all.walked < 3000 || all.held < 14 || all.cards < 3 || all.sinking > 5 || !(all.flown >= 24) || !(all.short >= 8) || !(all.waited >= 8) || !(all.swept >= 3);
    if (thin) red.push('FAIL 0. too little of it was tried to say anything');
    console.log(red.length === 0 ? `13/13 checks passed: ${all.walked} clicks walked, ${all.ways} ways there and back` : `${red.length} kinds of fault`);
    for (const line of lines) console.log(line);
    console.log(JSON.stringify(all));
    for (const line of red.sort()) console.error(line);
    process.exit(red.length === 0 ? 0 : 1);
  });
  return;
}

const plant = process.env.OMEGA_MARK_PLANT;
if (plant) {
  const file = path.join(OUT, PLANTS[plant].find((x) => typeof x === 'string' && x.endsWith('.js')) ?? 'cyclical/mark-live.js');
  let code = fs.readFileSync(file, 'utf8');
  for (const [from, to] of PLANTS[plant].slice(1).filter(Array.isArray)) {
    const next = code.replace(from, to);
    if (next === code) throw new Error(`the plant "${plant}" found no place in the code: ${from}`);
    code = next;
  }
  require.extensions['.js'] = ((own) => (m, f) => (path.resolve(f) === path.resolve(file) ? m._compile(code, f) : own(m, f)))(require.extensions['.js']);
}

let read = 0;
performance.now = () => (read += 0.01);
const q = (file) => require(path.join(OUT, file));
const O = q('cyclical/dive.js');
const S = q('cyclical/sim.js');
const C = q('cyclical/cycle.js');
const K = q('knobs.js');
const ST = q('starfieldplus/sim.js');
const ML = q('cyclical/mark-live.js');
const WH = q('starfieldplus/whereabouts.js');
const DL = q('starfieldplus/draw-lists.js');
const GAS = q('starfieldplus/nebulae.js');
const AW = q('starfieldplus/faraway.js').AWAY;
const B = q('starfieldplus/beacons.js');
const V = q('cyclical/variety.js');
const G = q('cyclical/galaxies.js');
const FA = q('cyclical/fate.js');
const E = q('engine.js');
const { TO_HEART } = q('cyclical/structure.js');
const { CYCLICAL_DEF } = q('cyclical/def.js');
S.AUTO.on = false;
// THE MAP GATHERS GENTLY (2026-12-24): what is asked here is of the inside of a galaxy, and which four it stands in is the map's choice; it keeps the four it always had. On other galaxies some claims
// are red on BOTH maps, and that is no fault of the map: a view with few stars in it (none to click or set loose), and a FAULT OF THE SITE nobody had seen, "off to a world from a view let go, it is
// not in the middle there": galaxy 2015 of hour 144 has it on either map (docs/lanes/gentle-map/REPORT-2.md). Whoever mends that takes this line out.
q('cyclical/rails.js').GENTLE.on = false;
// EVERY SPECK A SUN: a galaxy's suns come in over its first pictures, once in a process; of two skies flown one after the other here, the second would have them sooner. So they are there from the first picture of both.
{
  const AS = q('cyclical/any-sun.js'), N = q('starfieldplus/sun-now.js'), shareOf = AS.crowdShare;
  AS.crowdShare = (state, ...rest) => {
    const field = state.portrait?.field, lived = N.livedBy(state);
    if (AS.ANY_SUN.on && field?.kind === 'spiral' && lived !== null) AS.tablesFor(field, lived.book.from);
    return shareOf(state, ...rest);
  };
}
const engine = O.omegaEngine;

/** The picture before the mark is drawn over it. */
let under = new Uint32Array(0);
const drawMark = ML.drawMark;
ML.drawMark = (state, pixels, ...rest) => {
  if (under.length !== pixels.length) under = new Uint32Array(pixels.length);
  under.set(pixels);
  return drawMark(state, pixels, ...rest);
};

const problems = new Map();
const told = { ways: 0, frames: 0, rounds: 0, words: 0, arrows: 0, handed: 0, lights: 0, walked: 0, held: 0, starless: 0, cards: 0, worlds: 0, sinking: 0, flown: 0, short: 0, waited: 0, longest: 0, swept: 0 };
const bad = (what, said) => {
  const first = `${hereName}: ${said}`;
  const f = problems.get(what) ?? { n: 0, first };
  f.n += 1;
  problems.set(what, f);
};

const journey = (kind, { cell = 4, w = 480, h = 270, more = {}, skip = 0, dot: given = -1, drawn: draw = 0, hour = kind === 'spiral' ? 0.35 : 0.55 } = {}) => {
  // (A moment when a galaxy of this kind has its suns lit, and one its great hole doesn't take meanwhile: nobody is left inside that, `way-out.ts`.)
  let t = C.CYCLE_EPOCH + (24 * 6 + hour) * 600_000;
  let seed = 5;
  S.CYCLICAL_CLOCK.now = () => t;
  const v = K.parseValues(CYCLICAL_DEF, { minutes: 10, cell, moments: 0, crowd: 0, ...more });
  const env = { w, h, pointer: { x: w / 2, y: h / 2, down: false }, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground: 0, still: false };
  const state = engine.init(env, v);
  const pixels = new Uint32Array(w * h);
  const go = {
    state, env, v, pixels, w, h, pace: 1,
    step: (n = 1) => { for (let k = 0; k < n; k += 1) { t += (1000 / 60) * go.pace; engine.step(state, v, env); } },
    act: (how) => engine.action(state, how, v, env),
    draw: () => (engine.render(state, v, pixels, {}, env), pixels),
    press: (x, y) => { env.pointer = { x, y, down: true }; engine.press(state, x, y, v, env, false); },
    lift: () => { env.pointer = { ...env.pointer, down: false }; },
    click: (x, y) => { go.press(x, y); go.step(2); go.lift(); go.step(); },
    mark: () => ML.markNow(state),
    camera: () => WH.galaxyCameraOf(state.galaxy, {}),
  };
  go.step();
  const { cosmos } = state;
  const { matter } = cosmos.cycle;
  let dot = given;
  // (Drawn: from where the seed says, on through them all by a step that meets each once; whatever kind, if it lives long enough.)
  for (let n = 0, i = Math.imul(draw, 7919) % matter.n; draw > 0 && dot < 0 && n < matter.n; n += 1, i = (i + 101) % matter.n) {
    const p = S.dotAt(cosmos, i, env);
    if (cosmos.rails.matterIn[i] === 1 || p.x < w * 0.12 || p.x > w * 0.88 || p.y < h * 0.15 || p.y > h * 0.8) continue;
    if (FA.fateAt(cosmos.cycle, i, FA.newFate())[FA.SWALLOW_AT] >= hour + 0.25) dot = i;
  }
  for (let i = 0; i < matter.n && dot < 0; i += 5) {
    const p = S.dotAt(cosmos, i, env);
    if (cosmos.rails.matterIn[i] === 1 || p.x < w * 0.12 || p.x > w * 0.88 || p.y < h * 0.15 || p.y > h * 0.8) continue;
    if ((kind !== 'spiral' || skip > 0) && FA.fateAt(cosmos.cycle, i, FA.newFate())[FA.SWALLOW_AT] < hour + 0.25) continue;
    if (G.specOfDot(cosmos.cycle, matter, i, G.galaxySeed(cosmos.u, cosmos.n, matter, i)).kind === kind && (skip -= 1) < 0) dot = i;
  }
  for (let n = 0; n < 900 && state.rung !== 'galaxy'; n += 1) {
    if (state.rung === 'cosmos') {
      const p = S.dotAt(cosmos, dot, env);
      env.pointer = { x: p.x, y: p.y, down: false };
    }
    if (n % 5 === 0) go.act('wheel-in');
    go.step();
  }
  if (state.rung !== 'galaxy') throw new Error(`never got into a ${kind}`);
  env.pointer = { x: w / 2, y: h / 2, down: false };
  go.step(240);
  return go;
};
/** The four galaxies the claims stand in: a spiral, another one that lives long, a giant (the round ones), a dwarf. */
const FOUR = { spiral: ['spiral'], 'another spiral': ['spiral', { skip: 1 }], giant: ['giant', { hour: 0.45 }], dwarf: ['dwarf'] };
const four = () => Object.entries(FOUR).filter(([name]) => process.env.OMEGA_MARK_KIND === undefined || process.env.OMEGA_MARK_KIND.split(',').includes(name));
let here = FOUR.spiral;
let hereName = 'spiral';
/** The galaxy the claim stands in now. */
const inHere = (more = {}) => journey(here[0], { ...here[1], ...more });
const inFour = (run) => () => { for (const [name, one] of four()) { [here, hereName] = [one, name]; run(); } [here, hereName] = [FOUR.spiral, 'spiral']; };
/** To a place in it. */
const to = (go, place) => {
  const { state } = go;
  if (place === 'the far end') return go;
  for (let n = 0; n < 400 && (place === 'the gulf' ? !(state.galaxy.visit.spot === undefined && state.galaxy.visit.shown < 400) : state.galaxy.visit.zoom > 1.01); n += 1) {
    if (n % 5 === 0) go.act('wheel-in');
    go.step();
  }
  if (place === 'a world') go.act('follow');
  // (A world whose sky has another sun to click in it.)
  if (place === 'a world') for (let n = 0; n < 8; n += 1) { go.step(400); if (starsNow(go, 20).length > 0) break; go.act('follow'); if (state.galaxy.visit.planet < 0) go.act('follow'); }
  if (place === 'the drift') ST.leaveVisit(state.galaxy);
  if (place === 'the heart') go.act(TO_HEART);
  go.step(900);
  return go;
};
/** The suns drawn that a click would mark, the nearest first; looked about for, where there are few. */
const stars = (go, edge = 20) => {
  let found = starsNow(go, edge);
  for (let n = 0; n < 12 && found.length < 3 && go.state.galaxy.visit !== null && go.state.galaxy.visit.planet < 0; n += 1) {
    go.state.galaxy.visit.yaw += 0.5;
    go.step(60);
    found = starsNow(go, edge);
  }
  // (A dwarf's are few and far: from farther out.)
  for (let n = 0; n < 20 && found.length === 0 && go.state.galaxy.visit !== null && go.state.galaxy.visit.planet < 0; n += 1) {
    go.state.galaxy.visit.zoom *= 1.8;
    go.step(60);
    found = starsNow(go, edge);
  }
  return found;
};
/** Where a star was drawn in the last picture. */
const drawnAtNow = ({ k, x, y }) => {
  for (let n = 0; n < DL.farPick.n; n += 1) if (DL.farPick.k[n] === k) [x, y] = [DL.farPick.sx[n], DL.farPick.sy[n]];
  for (let n = 0; n < DL.drawnLast.is; n += 1) if (DL.scratch.kind[n] === 0 && DL.scratch.system[n] === k) [x, y] = [DL.scratch.sx[n], DL.scratch.sy[n]];
  return [x, y];
};
const starsNow = (go, edge) => {
  go.draw();
  const { galaxy } = go.state;
  const seen = new Map();
  for (let n = 0; n < DL.drawnLast.is; n += 1) if (DL.scratch.kind[n] === 0 && DL.scratch.system[n] >= 0) seen.set(DL.scratch.system[n], [DL.scratch.sx[n], DL.scratch.sy[n]]);
  for (let n = 0; n < DL.farPick.n; n += 1) seen.set(DL.farPick.k[n], [DL.farPick.sx[n], DL.farPick.sy[n]]);
  const camera = go.camera();
  return [...seen].filter(([k, [x, y]]) => {
    if (x < edge || y < edge || x > go.w - edge || y > go.h - edge || (galaxy.visit !== null && galaxy.visit.spot === undefined && k === galaxy.visit.system)) return false;
    const hit = ST.bodyUnder(galaxy, x, y);
    return hit !== null && hit[0] === k && hit[1] < 0;
  }).map(([k, [x, y]]) => ({ k, x, y, away: Math.hypot(galaxy.systems[k].x - camera.x, galaxy.systems[k].y - camera.y, galaxy.systems[k].z - camera.z) })).sort((a, b) => a.away - b.away);
};
const sunOf = (galaxy, k) => ({ x: galaxy.systems[k].x + galaxy.sb.off[k * 3], y: galaxy.systems[k].y + galaxy.sb.off[k * 3 + 1], z: galaxy.systems[k].z + galaxy.sb.off[k * 3 + 2] });
const off = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const TURN = (2.4 * Math.PI) / 180;
const turned = (a, b) => Math.acos(Math.min(1, a.fx * b.fx + a.fy * b.fy + a.fz * b.fz));
const same = (a, b) => ['x', 'y', 'z', 'fx', 'fy', 'fz', 'rx', 'ry', 'rz', 'ux', 'uy', 'uz'].every((k) => Object.is(a[k], b[k]));
/** The worlds of a system in the galaxy's numbers. */
const worlds = (galaxy, k) => {
  const g = WH.starsOf(galaxy);
  const sun = sunOf(galaxy, k);
  const at = WH.inFrameOf(galaxy, sun.x, sun.y, sun.z, k, { x: 0, y: 0, z: 0 });
  return galaxy.systems[k].planets.map((_, p) => {
    const w = WH.planetPlace(galaxy, k, p, { x: 0, y: 0, z: 0 });
    const by = galaxy.ruler.of >= 0 ? 1 / g : 1;
    return { x: sun.x + (w.x - at.x) * by, y: sun.y + (w.y - at.y) * by, z: sun.z + (w.z - at.z) * by };
  });
};
/** What was drawn, by name: its cell and its radius there. */
const drawn = () => {
  const out = new Map();
  const s = DL.scratch;
  for (let n = 0; n < DL.drawnLast.is; n += 1) if (s.kind[n] <= 2) out.set(`${s.kind[n]}/${s.system[n]}/${s.which[n]}`, [s.sx[n], s.sy[n], s.rad[n]]);
  return out;
};
const lit = (go) => {
  let n = 0;
  for (let i = 0; i < go.pixels.length; i += 1) if (go.pixels[i] !== under[i]) n += 1;
  return n;
};
const ruler = (go) => engine.meters(go.state, go.v, go.env).find((m) => m.id === 'ruler-ly').value;

/** Rolled along the way, each frame held to rule 3 (and 4 with `look`). `until`: how it ends. */
const ride = (go, how, gap, until, name, look = false) => {
  const { galaxy } = go.state;
  const { star } = go.mark();
  const home = galaxy.visit === null ? -1 : galaxy.visit.system;
  let was = go.camera();
  let visitWas = galaxy.visit;
  const places = () => [...new Set([home, star])].flatMap((k) => (k >= 0 ? worlds(galaxy, k) : []));
  let stood = places();
  let read0 = ruler(go);
  let scale0 = O.scaleOf(go.state);
  let n = 0;
  for (; n < 900 && !until(); n += 1) {
    if (n % gap === 0) go.act(how);
    const arrivedWas = go.mark().arrived;
    const rulerWas = galaxy.ruler.of;
    go.step();
    told.frames += 1;
    const now = go.camera();
    if (!(turned(was, now) <= TURN * 1.001)) bad('3. a frame turned the view too far', `${name}: ${((turned(was, now) * 180) / Math.PI).toFixed(2)} degrees, frame ${n}`);
    const bodies = galaxy.systems.map((_, k) => [k, sunOf(galaxy, k), galaxy.systems[k].radius / WH.starsOf(galaxy)]);
    for (const [k, at, r] of bodies) {
      const [a, b] = [off(was, at), off(now, at)];
      if (b * 1.2001 < a) bad('3. a sun came nearer too fast', `${name}: ${galaxy.systems[k].name}, ${(a / b).toFixed(2)} times in frame ${n}`);
      // (How near the straight line between the two frames passes.)
      const l = off(was, now);
      const u = l > 0 ? Math.max(0, Math.min(1, ((at.x - was.x) * (now.x - was.x) + (at.y - was.y) * (now.y - was.y) + (at.z - was.z) * (now.z - was.z)) / (l * l))) : 0;
      if (off({ x: was.x + (now.x - was.x) * u, y: was.y + (now.y - was.y) * u, z: was.z + (now.z - was.z) * u }, at) < r * 3) bad('3. the way went through a sun', `${name}: ${galaxy.systems[k].name}, frame ${n}`);
    }
    // (A world goes round its sun, and the view he set off from with it: each frame against where the world is in it. One that swept by of itself, farther in the frame than it is off, a hair more.)
    const stand = places();
    stand.forEach((at, p) => { const swept = off(stood[p], at) > off(now, at); if (swept) told.swept += 1; if (Math.min(off(was, stood[p]), off(was, at)) > off(now, at) * (swept ? 1.25 : 1.21)) bad(swept ? '3w. a world sweeping by came nearer too fast' : '3. a world came nearer too fast', `${name}: ${(off(was, stood[p]) / off(now, at)).toFixed(2)} times in frame ${n}`); });
    stood = stand;
    const [read1, scale1] = [ruler(go), O.scaleOf(go.state)];
    // (From the drift, the heart or the galaxy's middle it is counted from the star once he is half way: a number, not the picture.)
    if (scale0 === scale1 && rulerWas === galaxy.ruler.of && Math.abs(Math.log(read1 / read0)) > Math.log(1.45)) bad('4. the ruler jumped', `${name}: ${(read1 / read0).toFixed(2)} times, frame ${n}, scale ${scale1}`);
    [read0, scale0] = [read1, scale1];
    was = now;
    if (!look) continue;
    go.draw();
    const m = go.mark();
    const visit = galaxy.visit;
    const crossed = rulerWas !== galaxy.ruler.of ? 'half way' : m.arrived !== arrivedWas ? 'at the hand-over' : null;
    if (crossed !== null) {
      // The same moment and the same view, in the visit it was in and in the one it is in: nothing may stand elsewhere, nor the picture differ by more than a few cells.
      told.handed += 1;
      const here = [drawn(), Uint32Array.from(under)];
      if (crossed === 'half way') {
        // (And the eye as it was: it would take one moment drawn over and over for a glare.)
        const eye = { ...galaxy.eye };
        const as = (one) => { Object.assign(galaxy.eye, eye); galaxy.visit = one; ST.syncRuler(galaxy); ST.setGalaxyCamera(galaxy, { ...now }); go.draw(); return [drawn(), Uint32Array.from(under)]; };
        // (The sky draws off from a star a little each picture: held still, for these are one moment.)
        // (And the gas untouched by the star followed: it tints and hollows the gas round whichever sun that is, at once, as at every pick today;
        // `nebulae.ts` takes no share of it. So this claim is about all else.)
        const { pace } = AW;
        AW.pace = 0;
        const { drawClouds } = GAS;
        GAS.drawClouds = (...all) => { all[5] = { ...all[5], sun: null }; return drawClouds(...all); };
        as(visit);
        const there = as(visitWas);
        const again = as(visit);
        here[1] = as(visit)[1];
        AW.pace = pace;
        GAS.drawClouds = drawClouds;
        const cut = (a, b) => a.reduce((sum, v, k) => sum + ([0, 8, 16].some((c) => Math.abs(((v >>> c) & 255) - ((b[k] >>> c) & 255)) > 40) ? 1 : 0), 0);
        const [other, twice] = [cut(there[1], again[1]), cut(here[1], again[1])];
        if (other > twice + 40) bad('4. the picture was cut half way', `${name}: ${other} cells, ${twice} drawn twice alike`);
        for (const [id, [x, y, r]] of again[0]) {
          const o = there[0].get(id);
          if (o === undefined || x < 0 || y < 0 || x > go.w || y > go.h) continue;
          if (Math.hypot(x - o[0], y - o[1]) > 1) bad('4. a body jumped half way', `${name}: ${id}${Number(id.split('/')[1]) === star ? ' (the star marked)' : ''}, ${Math.hypot(x - o[0], y - o[1]).toFixed(1)} cells`);
          if (r > 1 && Math.abs(r / o[2] - 1) > 0.2) bad('4. a body changed size half way', `${name}: ${id}, ${o[2].toFixed(1)} to ${r.toFixed(1)}`);
        }
      }
    }
    visitWas = visit;
  }
  return n;
};
/** The hand-over's own frames, nothing asked for: where each thing is drawn may not move by a cell. */
const restAfter = (go, name) => {
  const { galaxy } = go.state;
  const first = drawn();
  const visit = galaxy.visit;
  const camera = go.camera();
  for (let n = 0; n < 3; n += 1) {
    go.step();
    go.draw();
    if (galaxy.visit !== visit || visit.arrive < 1) bad('4. a flight played at the hand-over', name);
    for (const [id, [x, y, r]] of drawn()) {
      const p = first.get(id);
      if (p === undefined || x < 0 || y < 0 || x > go.w || y > go.h || !id.startsWith('0/')) continue;
      // (The visit's own slow turn: 0.05 radians a second.)
      if (Math.hypot(x - p[0], y - p[1]) > 1 + (n + 1) * 0.0012 * galaxy.camera.focal * 1.5) bad('4. a body jumped at the hand-over', `${name}: ${id}, ${Math.hypot(x - p[0], y - p[1]).toFixed(1)} cells in ${n + 1} frames`);
      if (r > 1 && Math.abs(r / p[2] - 1) > 0.1) bad('4. a body changed size at the hand-over', `${name}: ${id}`);
    }
  }
  if (turned(camera, go.camera()) > 0.01) bad('4. the view turned at the hand-over', name);
};

const print = (pixels) => {
  let h = 2166136261;
  for (let i = 0; i < pixels.length; i += 1) h = Math.imul(h ^ pixels[i], 16777619);
  return h >>> 0;
};

/* ---- 1, 5: the clicked sky beside the unclicked one */
const only = process.env.OMEGA_MARK_ONLY;
const part = (name, run) => {
  if (only !== undefined && !only.split(',').includes(name)) return;
  const from = Date.now();
  try {
    run();
  } catch (error) {
    bad(`0. ${name}: it could not be finished`, String(error.stack).split('\n').slice(0, 3).join(' '));
  }
  if (process.env.OMEGA_MARK_TIMES) console.log(`${name}: ${((Date.now() - from) / 1000).toFixed(1)} s`);
};
part('click', () => {
  for (const place of ['a system', 'the gulf', 'the far end', 'a world']) {
    const run = (what, plainly = false) => {
      const go = to(journey('spiral'), place);
      const all = stars(go);
      const star = all[Math.floor(all.length / 2)] ?? all[0];
      if (star === undefined) return null;
      const out = [];
      const keep = () => out.push([{ ...go.state.galaxy.camera }, (go.draw(), print(under)), go.state.galaxy.visit === null ? '' : `${go.state.galaxy.visit.system}/${go.state.galaxy.visit.planet}/${go.state.galaxy.visit.zoom}`]);
      // (The unclicked: the same press, and nothing made of it. A press held stops a visit's own slow turn, as it always has.)
      // (And the view stands still while one is marked: the unclicked sky's slow turn is stopped as long, by hand.)
      let held = null;
      const { step } = go;
      const letTurn = () => {
        if (held === null) return;
        const { visit, was } = held;
        delete visit.aside; delete visit.heading; delete visit.lean;
        if (was !== null) { Object.assign(visit, { aside: was.aside, eye: was.eye }); if (was.day) Object.assign(visit, { heading: visit.yaw, lean: visit.pitch }); }
        held = null;
      };
      const stop = () => {
        const { visit } = go.state.galaxy;
        held = { visit, yaw: visit.yaw, was: visit.planet < 0 ? null : { aside: visit.aside, eye: visit.eye, day: visit.aside !== undefined && visit.heading === visit.yaw && visit.lean === visit.pitch } };
        if (visit.planet >= 0) { delete visit.aside; delete visit.eye; }
      };
      if (plainly) go.step = (n = 1) => {
        for (let k = 0; k < n; k += 1) {
          if (held !== null) {
            const { visit } = held;
            if (visit.planet < 0) Object.assign(visit, { aside: 0, heading: visit.yaw, lean: visit.pitch });
            else visit.yaw = held.yaw - (go.env.pointer.down ? 0 : (0.05 + ((O.galaxyValues(go.state, go.v).spin ?? 0) / 100) * 0.3) / 60);
          }
          step(1);
        }
      };
      const press = (x, y) => {
        if (!plainly) return go.click(x, y);
        go.press(x, y);
        go.state.edit = null;
        go.step(2);
        go.state.galaxy.pending = null;
        go.lift();
        if (held === null) stop(); else letTurn();
        go.step();
      };
      press(star.x, star.y);
      const marked = go.mark().star;
      if (!plainly && marked !== star.k) bad('1. a click on a star did not mark it', `${place}: ${star.k}, not ${marked}`);
      for (let n = 0; n < 6; n += 1) { go.step(4); keep(); }
      const mark = lit(go);
      const empty = { x: star.x, y: star.y };
      if (what === 'esc') { if (plainly) letTurn(); else go.act('wide'); go.step(3); }
      else if (what === 'sky') {
        for (let n = 0; n < 4000 && ST.bodyUnder(go.state.galaxy, empty.x, empty.y) !== null; n += 1) [empty.x, empty.y] = [20 + ((n * 37) % (go.w - 40)), 20 + ((n * 23) % (go.h - 40))];
        press(empty.x, empty.y);
      }
      if (!plainly && go.mark().star !== -1) bad('5. let go, it was still marked', `${place}, ${what}`);
      for (let n = 0; n < 4; n += 1) { go.step(4); keep(); }
      return { out, mark, after: lit(go) };
    };
    for (const what of ['esc', 'sky']) {
      const plain = run(what, true);
      if (plain === null) { bad('1. no star to click', place); continue; }
      if (what === 'esc' && run(what, true).out.some((one, n) => one[1] !== plain.out[n][1])) { bad('1. (two unclicked runs differ: nothing can be told)', place); continue; }
      const one = run(what);
      if (one.mark < 12) bad('1. a click drew no mark', place);
      if (one.after !== 0) bad('5. let go, something of the mark was still drawn', `${place}, ${what}: ${one.after} cells`);
      one.out.forEach(([camera, picture, visit], n) => {
        const rule = n < 6 ? '1. a click' : '5. letting go';
        if (!same(camera, plain.out[n][0])) bad(`${rule} moved the view`, `${place}, ${what}, picture ${n}`);
        if (picture !== plain.out[n][1]) bad(`${rule} changed the sky under the mark`, `${place}, ${what}, picture ${n}`);
        if (visit !== plain.out[n][2]) bad(`${rule} changed what is followed`, `${place}, ${what}: ${visit}, not ${plain.out[n][2]}`);
      });
    }
  }
});

/* ---- 11: no card on the click that marks, and the view stands still */
part('still', inFour(() => {
  for (const place of ['a system', 'the gulf', 'a world', 'the drift', 'the heart']) {
    if (place === 'the heart' && hereName === 'dwarf') continue;
    const go = to(inHere(), place);
    const star = stars(go)[0];
    if (star === undefined) { told.starless += 1; continue; }
    go.click(star.x, star.y);
    if (go.mark().star !== star.k) { bad('1. a click on a star did not mark it', place); continue; }
    if (go.state.edit) bad('11. the click that marks opened the big card', place);
    go.step();
    const way = go.camera();
    const { visit } = go.state.galaxy;
    go.step(600);
    if (go.state.galaxy.visit !== visit) bad('11. marked, and what is followed changed', place);
    if (turned(way, go.camera()) > 1e-6) bad('11. marked and not rolled, the view turned by itself', `${place}: ${((turned(way, go.camera()) * 180) / Math.PI).toFixed(2)} degrees in ten seconds`);
    if (place === 'the drift' && off(way, go.camera()) > 1e-6) bad('11. marked and not rolled, the drift went on', place);
    // A drag turns it, and it is held from there.
    go.press(200, 100);
    for (let n = 0; n < 10; n += 1) { go.env.pointer = { x: 200 + n * 3, y: 100, down: true }; go.step(); }
    go.lift();
    go.step(2);
    const dragged = go.camera();
    if (turned(way, dragged) < 0.01) bad('11. marked, and a drag does not turn the view', place);
    go.step(200);
    if (turned(dragged, go.camera()) > 1e-6) bad('11. dragged, then not held from there', `${place}: ${((turned(dragged, go.camera()) * 180) / Math.PI).toFixed(2)} degrees`);
    // Let go, it turns again (the drift goes on).
    go.act('wide');
    go.step(2);
    const free = go.camera();
    go.step(300);
    if (go.mark().star !== -1) bad('5. let go, it was still marked', place);
    if (place !== 'the heart' && turned(free, go.camera()) < 0.01 && off(free, go.camera()) < 1e-3) bad('11. let go, the view never turned again', place);
    told.held += 1;
  }
  // Another body's card is open: the click that marks puts it away, and the page is told; a drag from the star does not.
  {
    const go = to(inHere(), 'a system');
    const star = stars(go)[0];
    const s = DL.scratch;
    let open = false;
    for (let n = 0; n < DL.drawnLast.is && !open; n += 1) if (s.kind[n] === 0 && s.system[n] === go.state.galaxy.visit.system) { go.click(s.sx[n], s.sy[n]); open = !!go.state.edit; }
    if (star !== undefined && open) {
      go.step(2);
      go.draw();
      if (!engine.card(go.state, go.v, go.env)) bad('11. his own sun clicked, and no card', '');
      const [x, y] = drawnAtNow(star);
      go.press(x, y);
      for (let n = 0; n < 6; n += 1) { go.env.pointer = { x: x + n, y, down: true }; go.step(); }
      go.lift();
      go.step(2);
      go.draw();
      if (!go.state.edit || engine.card(go.state, go.v, go.env) === null) bad('11. a drag from a star put the open card away', '');
      go.click(...drawnAtNow(star));
      if (go.mark().star !== star.k) bad('1. a click on a star did not mark it', 'a card open');
      if (engine.card(go.state, go.v, go.env) !== null) bad('11. the click that marks left the old card on the page', '');
      told.cards += 1;
    }
  }
  // Looking steeply down on his sun: a press does not tip the view.
  const go = to(inHere(), 'a system');
  Object.assign(go.state.galaxy.visit, { pitch: -1.47 });
  go.step(2);
  const star = stars(go)[0];
  const was = go.camera();
  if (star !== undefined) {
    go.click(star.x, star.y);
    if (turned(was, go.camera()) > 0.005) bad('1. a click moved the view', `looking steeply: ${((turned(was, go.camera()) * 180) / Math.PI).toFixed(1)} degrees`);
  }
}));

/* ---- 2, 3, 4: there and back */
const lengths = [];
part('ways', () => {
  for (const [kind, place, which, gap] of [['spiral', 'a system', 'near', 5], ['spiral', 'a system', 'far', 1], ['giant', 'a system', 'far', 5], ['dwarf', 'a system', 'near', 3], ['spiral', 'the gulf', 'far', 5], ['spiral', 'the far end', 'far', 5], ['spiral', 'the drift', 'near', 5], ['spiral', 'a world', 'far', 5], ['spiral', 'the heart', 'near', 5],
    // (Two from a world that others sweep by as he sets off, 1.87 and 1.66 times nearer in a frame with nothing to hold him, 1.22 and 1.17 as it is (2026-12-24): to the star
    // whose worlds go round the quickest. In the nine above no world ever does, so 3w asked nothing.)
    ['another spiral', 'a world', 'quick', 5], ['dwarf', 'a world', 'quick', 5]]) {
    const go = to(journey(...(kind === 'another spiral' ? FOUR[kind] : [kind])), place);
    const all = stars(go);
    const quickest = (k) => Math.max(0, ...go.state.galaxy.systems[k].planets.map((p) => Math.abs(p.n)));
    const star = which === 'near' ? all[0] : which === 'quick' ? [...all].sort((a, b) => quickest(b.k) - quickest(a.k))[0] : all[all.length - 1];
    const name = `${kind}, from ${place}, to a ${which} star, a roll each ${gap} frames`;
    if (star === undefined) { bad('2. no star to go to', name); continue; }
    go.click(star.x, star.y);
    if (go.mark().star !== star.k) { bad('1. a click on a star did not mark it', name); continue; }
    if (place === 'the drift') go.step();
    const first = { ...go.state.galaxy.camera };
    const { visit } = go.state.galaxy;
    let rolls = 0;
    const act = go.act;
    go.act = (how) => { rolls += 1; act(how); };
    const frames = ride(go, 'wheel-in', gap, () => go.mark().arrived || rolls >= 40, name, true);
    if (!go.mark().arrived) for (let n = 0; n < 400 && !go.mark().arrived; n += 1) go.step();
    if (!go.mark().arrived) { bad('2. rolled in and in and never got there', name); continue; }
    lengths.push(`${name}: ${go.mark().rolls} rolls, ${frames} frames, ${(star.away * 23).toFixed(0)} LY`);
    go.draw();
    if (O.scaleOf(go.state) !== 2) bad('4. there, its system is not open', `${name}: scale ${O.scaleOf(go.state)}`);
    restAfter(go, name);
    // (Forty in: those past the end, flicked, end with it.)
    rolls = 0;
    ride(go, 'wheel-out', gap, () => rolls >= 40 || (go.mark().t <= 0 && go.state.galaxy.visit === visit), name);
    for (let n = 0; n < 300 && go.mark().t > 0; n += 1) go.step();
    told.ways += 1;
    if (go.state.galaxy.visit !== visit) bad('2. rolled back out, not in the visit it began in', name);
    const last = go.state.galaxy.camera;
    if (place === 'a world') continue; // (It has gone on round its sun meanwhile, and the view with it.)
    if (!same(first, last)) bad('2. rolled in and out, not the first camera', `${name}: off by ${off(first, last)} and ${turned(first, last)}`);
  }
  // In a system, a star straight past its own sun: the way goes round.
  for (const kind of ['spiral', 'dwarf']) {
    const go = to(journey(kind), 'a system');
    const { galaxy } = go.state;
    const all = galaxy.systems.map((_, k) => k).filter((k) => k !== galaxy.visit.system && k < 60);
    for (const k of all.slice(0, 4)) {
      const [sun, star] = [sunOf(galaxy, galaxy.visit.system), sunOf(galaxy, k)];
      // (Its own slow turn stopped, or the star would be aside of the sun by the time of the roll.)
      Object.assign(galaxy.visit, { yaw: Math.atan2(star.x - sun.x, star.z - sun.z), pitch: Math.atan2(star.y - sun.y, Math.hypot(star.x - sun.x, star.z - sun.z)) });
      if (Math.abs(galaxy.visit.pitch) > 1.2) continue;
      Object.assign(galaxy.visit, { aside: 0, heading: galaxy.visit.yaw, lean: galaxy.visit.pitch });
      go.step(2);
      go.draw();
      const at = go.camera();
      if (off(at, star) < off(at, sun)) continue;
      const p = { sx: 0, sy: 0, depth: 0 };
      q('starfieldplus/universe.js').project(at, star.x, star.y, star.z, go.w, go.h, p);
      // (Its own sun stands before it, so a hand would click beside it: the click is made on the star alone.)
      const own = DL.scratch.kind;
      let n = -1;
      for (let m = 0; m < DL.drawnLast.is; m += 1) if (own[m] === 0 && DL.scratch.system[m] === k) n = m;
      if (n < 0) continue;
      for (let m = 0; m < DL.drawnLast.is; m += 1) if (m !== n) DL.scratch.sx[m] += 1e6;
      go.press(DL.scratch.sx[n], DL.scratch.sy[n]);
      go.lift();
      go.step();
      if (go.mark().star !== k) continue;
      told.rounds += 1;
      ride(go, 'wheel-in', 4, () => go.mark().arrived, `${kind}, straight past its own sun`);
      ride(go, 'wheel-out', 4, () => go.mark().t <= 0, `${kind}, back past its own sun`);
      go.act('wide');
      go.step(20);
    }
  }
});

/* ---- 5: let go on the way */
part('letgo', inFour(() => {
  for (const at of [0.5, 0.9, 1.6, 4, 6]) for (const how of ['wide', 'drag', 'left']) {
    const go = to(inHere(), 'a system');
    const all = stars(go);
    const star = all[0];
    go.click(star.x, star.y);
    // (A star behind him: the turn is long, so it can be let go in it.)
    Object.assign(go.state.galaxy.visit, { yaw: go.state.galaxy.visit.yaw + 2 });
    go.step(2);
    go.act('wheel-in');
    const turn = 2;
    for (let n = 0; n < 400 && go.mark().t < at * turn; n += 1) { if (n % 5 === 0 && go.mark().t + 1 < at * turn + 1) go.act('wheel-in'); go.step(); }
    const was = go.camera();
    if (how === 'drag') { go.press(200, 100); go.env.pointer = { x: 204, y: 100, down: true }; } else go.act(how);
    go.step();
    const now = go.camera();
    // (The drag's own 4 cells, or the arrow's own turn, are his.)
    const own = how === 'wide' ? 0.002 : 0.35;
    const g = go.state.galaxy;
    // (Once on its way what is followed is the star, and it is turned round.)
    const gap = off(was, now) / (how !== 'wide' && g.visit.system === star.k ? off(now, sunOf(g, star.k)) : Math.min(...g.systems.map((_, k) => off(now, sunOf(g, k)))));
    if (turned(was, now) > own || gap > own) bad('5. let go on the way, the view did not stay', `${how} at ${at * turn}: turned ${turned(was, now).toFixed(3)}, moved ${gap.toFixed(3)} of the way to the nearest sun`);
    if ((go.mark().star === -1) !== (how === 'wide')) bad(`5. ${how} ${how === 'wide' ? 'did not let go of' : 'let go of'} the mark`, '');
    go.lift();
    const rest = go.camera();
    go.step(60);
    if (how === 'wide' && turned(rest, go.camera()) > 0.09) bad('5. let go on the way, the view went on by itself', `at ${at * turn}: ${turned(rest, go.camera()).toFixed(3)} radians in a second`);
    // And the wheel is the sky's again, with no step too large.
    let last = go.camera();
    for (let n = 0; n < 120; n += 1) { if (n % 6 === 0) go.act(how === 'wide' ? 'wheel-out' : 'wheel-in'); go.step(); const c = go.camera(); if (turned(last, c) > TURN * 2.2) bad('5. let go on the way, the next roll threw the view', `${how} at ${at * turn}: ${((turned(last, c) * 180) / Math.PI).toFixed(1)} degrees`); last = c; }
  }
}));

/* ---- 6: what did not change */
part('today', inFour(() => {
  const run = (on, script) => {
    ML.MARK_LIVE.on = on;
    const go = to(inHere(), 'a system');
    const out = [];
    script(go, () => { const c = go.state.galaxy?.camera; const visit = go.state.galaxy?.visit; out.push(JSON.stringify([c && [c.x, c.y, c.z, c.fx, c.fy], visit && [visit.system, visit.planet, visit.zoom], (go.draw(), print(go.pixels))])); });
    ML.MARK_LIVE.on = true;
    return out;
  };
  const rolls = (go, keep) => { for (let n = 0; n < 160; n += 1) { if (n % 4 === 0) go.act(n < 90 ? 'wheel-out' : 'wheel-in'); go.step(); if (n % 20 === 0) keep(); } };
  const world = (go, keep) => {
    go.draw();
    const s = DL.scratch;
    for (let n = 0; n < DL.drawnLast.is; n += 1) if (s.kind[n] === 1 && s.system[n] === go.state.galaxy.visit.system && s.sx[n] > 0 && s.sx[n] < go.w && s.sy[n] > 0 && s.sy[n] < go.h) { go.click(s.sx[n], s.sy[n]); break; }
    if (go.state.galaxy.visit.planet < 0) bad('6. a click on a world of his own system did not follow it', '');
    for (let n = 0; n < 8; n += 1) { go.step(20); keep(); }
  };
  const sun = (go, keep) => { go.act('follow'); go.step(400); go.draw(); const s = DL.scratch; for (let n = 0; n < DL.drawnLast.is; n += 1) if (s.kind[n] === 0 && s.system[n] === go.state.galaxy.visit.system) { go.click(s.sx[n], s.sy[n]); break; } for (let n = 0; n < 6; n += 1) { go.step(20); keep(); } };
  const drag = (go, keep) => { go.press(200, 100); for (let n = 0; n < 12; n += 1) { go.env.pointer = { x: 200 + n * 4, y: 100 + n, down: true }; go.step(); } go.lift(); go.step(3); keep(); };
  const scripts = { 'the wheel with nothing marked': rolls, 'a click on a world': world, 'a click on his own sun': sun, 'a drag': drag };
  // (Switched on and off, each in a process of its own, the same things in the same order: what one sky leaves behind, clouds made, is drawn in the next.)
  const side = process.env.OMEGA_MARK_SIDE;
  if (side !== undefined) {
    console.log(`SIDE ${JSON.stringify(Object.values(scripts).map((script) => run(side === 'on', script)))}`);
    return;
  }
  const [off_, on_] = ['off', 'on'].map((which) => {
    const { stdout } = spawnSync(process.execPath, [__filename], { encoding: 'utf8', maxBuffer: 1 << 26, env: { ...process.env, OMEGA_MARK_SIDE: which, OMEGA_MARK_ONLY: 'today', OMEGA_MARK_KIND: hereName } });
    const line = stdout.split('\n').find((l) => l.startsWith('SIDE '));
    if (line === undefined) throw new Error(`the side switched ${which} said nothing`);
    return JSON.parse(line.slice(5));
  });
  Object.keys(scripts).forEach((what, k) => {
    if (off_[k].length === 0) bad(`6. ${what}: nothing was looked at`, '');
    off_[k].forEach((one, n) => { if (one !== on_[k][n]) bad(`6. ${what} is not as it was`, `picture ${n}`); });
  });
  // Switched off: a click on another star flies there, as it did.
  ML.MARK_LIVE.on = false;
  const go = to(inHere(), 'a system');
  const star = stars(go)[0];
  go.click(star.x, star.y);
  if (go.state.galaxy.visit.system !== star.k || go.state.galaxy.visit.arrive >= 1) bad('6. switched off, a click does not fly', '');
  ML.MARK_LIVE.on = true;
}));

/* ---- 7: who takes it away */
part('taken', inFour(() => {
  for (const rolled of [0, 3, 8]) for (const how of [TO_HEART, 'follow', 'next', 'the web']) {
    const go = to(inHere(), 'a system');
    const all = stars(go);
    go.click(all[0].x, all[0].y);
    for (let n = 0; n < rolled * 5; n += 1) { if (n % 5 === 0) go.act('wheel-in'); go.step(); }
    // (Under way, not still turning to it: three rolls made as quickly as this are there a few pictures later since EVEN WHEEL. NOT ASKED HERE, and wrong with the wheel even or not: a key that flies, pressed IN the turn, turns the view by up to
    // 4.8 degrees in its first picture, the flight's own 2.4 and what is given back of the turn on top (`live.back`). Seen 2026-12-26, for whoever has `mark-live.ts` next: `Temp/even-wheel/why.cjs mark off turn`.)
    for (let n = 0; n < 60 && rolled > 0 && go.mark().t < 1.25; n += 1) go.step();
    if (how === 'the web') {
      for (let n = 0; n < 900 && go.state.rung === 'galaxy'; n += 1) { if (n % 4 === 0) go.act('wheel-out'); go.step(); }
      if (go.state.rung === 'galaxy') { bad('7. rolled out and out and never got to the web', `after ${rolled} rolls`); continue; }
      go.step(2);
      // Back in it: nothing is marked.
      for (let n = 0; n < 500 && go.state.rung !== 'galaxy'; n += 1) { const p = S.dotAt(go.state.cosmos, go.state.dot, go.env); go.env.pointer = { x: p.x, y: p.y, down: false }; if (n % 5 === 0) go.act('wheel-in'); go.step(); }
    } else {
      const was = go.camera();
      go.act(how);
      go.step();
      const now = go.camera();
      if (turned(was, now) > TURN * 1.5) bad('7. a key that flies threw the view', `${how} after ${rolled} rolls: ${((turned(was, now) * 180) / Math.PI).toFixed(1)} degrees`);
      if (rolled < 8) go.step(30);
    }
    go.draw();
    if (go.mark().star !== -1 || lit(go) !== 0) bad('7. the mark was left behind', `${how} after ${rolled} rolls: star ${go.mark().star}, ${lit(go)} cells`);
  }
}));

part('hands', inFour(() => {
  // Somebody else's camera, whoever it is, ends the mark and is not written over; and the visit it hung on turns by itself again.
  const FATED = q('cyclical/fated-hookup.js');
  const own = FATED.fatedFollowing;
  const others = {
    'a followed comet': () => { FATED.fatedFollowing = () => true; },
    RUSH: (go) => { go.state.galaxy.rushing = true; },
    'a loaded scene\'s held body': (go) => { go.state.held = { on: { alive: false }, hold: {} }; },
    'the star gone': (go) => { go.state.galaxy.sb.how[go.mark().star] = q('starfieldplus/powers.js').GONE; },
  };
  for (const rolled of [0, 1, 6]) for (const [how, take] of Object.entries(others)) {
    const go = to(inHere(), 'a system');
    const { visit } = go.state.galaxy;
    const [star] = stars(go);
    go.click(star.x, star.y);
    for (let n = 0; n < rolled * 6; n += 1) { if (n % 6 === 0) go.act('wheel-in'); go.step(); }
    take(go);
    go.step(2);
    if (go.mark().star !== -1 || go.mark().rolls !== 0) bad('7. somebody else has the camera, and the mark still had it', `${how} after ${rolled} rolls`);
    if (visit.aside !== undefined || visit.heading !== undefined) bad('7. the visit it hung on was left held still', `${how} after ${rolled} rolls`);
    FATED.fatedFollowing = own;
  }
  // A sun edited off its rails (BODY EDITOR) is drawn as itself: its card shut (an open one holds the view), it is marked and gone to like any other.
  {
    const { GONE } = q('starfieldplus/powers.js');
    let go = null;
    let sb = null;
    let loose = -1;
    // (Some a tenth as heavy are no sun any more: the first that still is.)
    for (let n = 0; n < 6 && loose < 0; n += 1) {
      go = to(inHere(), 'a system');
      ({ sb } = go.state.galaxy);
      const all = stars(go);
      const star = all[n % all.length];
      if (star === undefined) break;
      go.click(star.x, star.y);
      if (go.mark().star !== star.k) bad('1. a click on a star did not mark it', `star ${star.k}, to be set loose`);
      // (The second click on it opens its card.)
      go.draw();
      const [x, y] = drawnAtNow(star);
      go.click(x, y);
      if (go.state.edit?.id !== `s${star.k}`) bad('11. a second click on the marked star opened no card', `star ${star.k}`);
      go.act(`edit|s${star.k}|mass|${n % 2 === 0 ? 0.1 : 2}`);
      go.step(2);
      if (sb.loose?.has(star.k)) loose = star.k;
    }
    if (loose < 0 || sb.how[loose] !== GONE) bad('7. no sun was set loose to mark', String(loose));
    else {
      go.act('edit-close');
      // (The card held the view, so nothing is marked: ESC would go out.)
      if (go.mark().star >= 0) go.act('wide');
      go.step(60);
      const at = stars(go).find((one) => one.k === loose);
      if (at === undefined) bad('7. a sun set loose is nowhere to be clicked', `star ${loose}`);
      else go.click(at.x, at.y);
      go.step(60);
      if (go.mark().star !== loose) bad('7. a sun set loose and drawn as itself lost its mark', `star ${loose}`);
      for (let n = 0; n < 150 && !go.mark().arrived; n += 1) { if (n % 6 === 0) go.act('wheel-in'); go.step(); }
      go.step(200);
      if (!go.mark().arrived || go.state.galaxy.visit?.system !== loose) bad('7. the way to a sun set loose does not end there', JSON.stringify(go.mark()));
    }
  }
  // Let go in the turn, then a world of his own system clicked: it is come to in the middle, as from a view never turned.
  for (const rolled of [0, 1, 2]) {
    const go = to(inHere(), 'a system');
    const { galaxy } = go.state;
    const all = stars(go);
    const star = all.reduce((a, b) => (Math.hypot(b.x - 240, b.y - 135) > Math.hypot(a.x - 240, a.y - 135) ? b : a));
    go.click(star.x, star.y);
    for (let n = 0; n < rolled; n += 1) go.act('wheel-in');
    go.step(4 * rolled);
    go.act('wide');
    ST.goTo(galaxy, galaxy.visit.system, O.galaxyValues(go.state, go.v), 0);
    let last = go.camera();
    for (let n = 0; n < 500; n += 1) { go.step(); const c = go.camera(); if (turned(last, c) > TURN * 2.1) bad('7. off to a world from a view let go, a frame threw the view', `${rolled} rolls`); last = c; }
    const w = worlds(galaxy, galaxy.visit.system)[0];
    const c = go.camera();
    if (Math.acos(Math.min(1, ((w.x - c.x) * c.fx + (w.y - c.y) * c.fy + (w.z - c.z) * c.fz) / off(w, c))) > 0.05) bad('7. off to a world from a view let go, it is not in the middle there', `${rolled} rolls`);
  }
  // Motion off: each roll is there in its one still picture, to the end.
  {
    const go = to(inHere(), 'a system');
    const [star] = stars(go);
    go.click(star.x, star.y);
    go.env.still = true;
    for (let n = 0; n < 20 && !go.mark().arrived; n += 1) {
      go.act('wheel-in');
      go.step();
      const first = go.camera();
      const { t, rolls } = go.mark();
      if (!go.mark().arrived && t !== Math.min(rolls, n + 1)) bad('3. motion off, a roll was not there in its one picture', `${t}, not ${n + 1}`);
      go.step();
      if (turned(first, go.camera()) > 0.002) bad('3. motion off, a picture on the way to somewhere', `roll ${n}`);
    }
    if (!go.mark().arrived) bad('3. motion off, never got there', '');
  }
}));

/* ---- 12: let go, and a world flown to, in galaxies nobody chose */
part('flown', () => {
  for (const one of OTHERS.filter((name) => process.env.OMEGA_MARK_KIND === undefined || process.env.OMEGA_MARK_KIND === name)) {
    hereName = one;
    const [, drawnBy, n, at] = /^(drawn )?(\d+) at (.*)$/.exec(one);
    for (const rolled of [0, 2, 5, 9]) {
      const go = to(journey('spiral', { hour: Number(at), ...(drawnBy ? { drawn: Number(n) } : { dot: Number(n) }) }), 'a system');
      const { galaxy } = go.state;
      const all = stars(go);
      if (all.length === 0) continue;
      const star = all.reduce((a, b) => (Math.hypot(b.x - 240, b.y - 135) > Math.hypot(a.x - 240, a.y - 135) ? b : a));
      go.click(star.x, star.y);
      for (let k = 0; k < rolled; k += 1) go.act('wheel-in');
      go.step(4 * rolled);
      go.act('wide');
      if (galaxy.systems[galaxy.visit.system].planets.length === 0) continue;
      ST.goTo(galaxy, galaxy.visit.system, O.galaxyValues(go.state, go.v), 0);
      const visit = galaxy.visit;
      let last = go.camera();
      // (Where the flight has it, in the camera's own numbers: the picture draws it there once its system has opened, which it does only as it is drawn, `gearOfSystem`.)
      const offMiddle = () => {
        const [p, c] = [WH.visitTarget(galaxy, visit, { x: 0, y: 0, z: 0 }), galaxy.camera];
        return Math.acos(Math.min(1, ((p.x - c.x) * c.fx + (p.y - c.y) * c.fy + (p.z - c.z) * c.fz) / off(p, c)));
      };
      let frames = 0;
      for (; frames < 1200 && galaxy.visit === visit && visit.arrive < 1; frames += 1) {
        go.step();
        const c = go.camera();
        if (turned(last, c) > TURN * 2.1) bad('12. off to a world from a star let go, a frame threw the view', `${rolled} rolls, frame ${frames}: ${((turned(last, c) * 180) / Math.PI).toFixed(1)} degrees`);
        last = c;
        if (galaxy.visit === visit && visit.arrive > 0.4 && visit.arrive < 1 && offMiddle() > 0.1) bad('12. off to a world from a star let go, it left the middle on the way', `${rolled} rolls, frame ${frames}: ${((offMiddle() * 180) / Math.PI).toFixed(0)} degrees`);
      }
      // (Its sun has it: the sky goes to the sun, or lets go.)
      if (galaxy.visit !== visit) continue;
      told.flown += 1;
      if (visit.arrive < 1) bad('12. off to a world from a star let go, it never got there', `${rolled} rolls`);
      if (offMiddle() > 0.05) bad('12. off to a world from a star let go, it is not in the middle as he arrives', `${rolled} rolls: ${((offMiddle() * 180) / Math.PI).toFixed(0)} degrees`);
      // And as it is drawn: the cell the picture puts it at.
      go.draw();
      go.step();
      go.draw();
      const w = worlds(galaxy, visit.system)[0];
      const c = go.camera();
      if (Math.acos(Math.min(1, ((w.x - c.x) * c.fx + (w.y - c.y) * c.fy + (w.z - c.z) * c.fz) / off(w, c))) > 0.05) bad('12. off to a world from a star let go, it is not drawn in the middle there', `${rolled} rolls`);
    }
  }
  hereName = 'spiral';
});

/* ---- 13: whatever waits, ends */
part('ends', () => {
  const PX = q('starfieldplus/universe.js');
  const RD = q('cyclical/road.js');
  hereName = process.env.OMEGA_MARK_KIND ?? '2015 at 0.35';
  const hour = Number(hereName.split(' at ')[1]);
  {
    // (TIME at its most. The years as they are: the fastest worlds of this galaxy, by how far round their sun a picture takes them.)
    const go = journey('spiral', { dot: 2015, hour, more: { time: O.TIME_MOST } });
    const { galaxy } = go.state;
    const [a, b] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
    const round = (p) => { PX.placeOnOrbit(p, 0, a); PX.placeOnOrbit(p, O.TIME_MOST / 60, b); return Math.abs(Math.atan2(b.x * a.z - b.z * a.x, a.x * b.x + a.z * b.z)); };
    const worlds = galaxy.systems.slice(0, 200).flatMap((s, k) => s.planets.map((p, n) => [round(p), k, n])).sort((x, y) => y[0] - x[0]);
    for (const [by, k, n] of worlds.slice(0, 5)) {
      ST.goTo(galaxy, k, O.galaxyValues(go.state, go.v), n);
      const visit = galaxy.visit;
      const own = Math.ceil(visit.seconds * 60);
      const name = `world ${k}/${n}, ${((by * 180) / Math.PI).toFixed(1)} degrees round in a picture`;
      let last = null;
      let frames = 0;
      let after = 0;
      for (; frames < own + 400 && after < 60 && galaxy.visit === visit; frames += 1) {
        go.step();
        const c = go.camera();
        // (Setting off, what was left of the last view's own turn may add to it.)
        if (last !== null && turned(last, c) > (visit.arrive < 0.3 ? 2 : 1.01) * TURN) bad('13. to a world of a short year, a frame threw the view', `${name}: ${((turned(last, c) * 180) / Math.PI).toFixed(1)} degrees`);
        last = c;
        if (visit.arrive >= 1) after += 1;
      }
      if (galaxy.visit !== visit) continue;
      told.short += 1;
      if (visit.arrive < 1) bad('13. to a world of a short year, he never got there', name);
      else if (frames - after > own + 121) bad('13. to a world of a short year, he got there late', `${name}: ${frames - after - own} pictures`);
    }
  }
  // Out of open flight, turned back, and flicked out: the star flown to is off the picture, and the web waits till it has come.
  for (const k of [2, 8, 16, 30]) for (const x of [120, 360]) {
    const go = to(journey('spiral', { dot: 2015, hour }), 'a system');
    const { state } = go;
    ST.leaveVisit(state.galaxy);
    go.step(30);
    go.env.pointer = { x, y: 135, down: false };
    go.act('wheel-out');
    go.step(k);
    go.act('wheel-in');
    go.step(2);
    let held = 0;
    let n = 0;
    for (; n < 700 && state.rung === 'galaxy'; n += 1) {
      if (n < 40) go.act('wheel-out');
      const { visit } = state.galaxy;
      if (visit !== null && (RD.comingRound(visit) || ST.stillSettling(visit))) held += 1;
      go.step();
    }
    if (held > 0) told.waited += 1;
    told.longest = Math.max(told.longest, held);
    if (state.rung === 'galaxy') bad('13. flicked out while the view still came round, he never got to the web', `after ${k} pictures`);
    if (held > 140) bad('13. the way out waited too long', `${held} pictures`);
  }
  hereName = 'spiral';
});

/* ---- 8, 9: the mark itself */
part('mark', inFour(() => {
  for (const [cell, w, h, layer] of [[3, 640, 360, 'off'], [4, 480, 270, 'off'], [5, 384, 216, 'natural'], [6, 320, 180, 'gases'], [4, 480, 270, 'heat'], [4, 480, 270, 'weight'], [4, 200, 150, 'off']]) {
    let go = to(inHere({ cell, w, h, more: { layer } }), 'a system');
    for (let skip = 1; skip < 4 && stars(go, 3).length === 0; skip += 1) go = to(inHere({ cell, w, h, more: { layer }, skip }), 'a system');
    const name = `DOT ${cell}, ${w} by ${h}, ${layer}`;
    const all = stars(go, 3);
    for (const star of [all[0], all[Math.floor(all.length / 2)], [...all].sort((a, b) => b.x - a.x)[0], [...all].sort((a, b) => a.y - b.y)[0]]) {
      if (star === undefined) { bad('8. no star to mark', name); continue; }
      go.draw();
      go.click(...drawnAtNow(star));
      if (go.mark().star !== star.k) { if (go.mark().star >= 0) go.act('wide'); continue; }
      go.draw();
      [star.x, star.y] = drawnAtNow(star);
      const put = [];
      for (let i = 0; i < go.pixels.length; i += 1) if (go.pixels[i] !== under[i]) put.push([i % w, Math.floor(i / w)]);
      const at = [Math.round(star.x), Math.round(star.y)];
      // (Wider round a star whose system is open already.)
      const open = go.state.galaxy.stageShown[star.k];
      const corner = Math.min(Math.max(ML.MARK_LIVE.corner, Number.isFinite(open) ? Math.round(open) + 3 : 0), Math.floor(Math.min(w, h) * 0.4));
      const round = put.filter(([x, y]) => Math.abs(Math.max(Math.abs(x - at[0]), Math.abs(y - at[1])) - corner) <= 2);
      const fits = at[0] > corner + 2 && at[1] > corner + 2 && at[0] < w - corner - 2 && at[1] < h - corner - 2;
      if (fits && round.length < 20) bad('8. no corners round the star', `${name}: ${round.length} cells`);
      // Its words, whole: as many cells as the letters have, drawn on a sky with room.
      const count = (text) => [...text].reduce((n, ch) => n + (ch === ',' ? 2 : (q('cyclical/map-words.js').FACE[ch] ?? []).join('').split('1').length - 1), 0);
      const size = cell < 5 && w >= 240 ? 2 : 1;
      const system = go.state.galaxy.systems[star.k];
      const want = count(system.name.toUpperCase()) * size * size;
      const words = put.filter(([x, y]) => Math.max(Math.abs(x - at[0]), Math.abs(y - at[1])) > ML.MARK_LIVE.corner + 1 || y < 1).length;
      told.words += 1;
      if (words < want) bad('8. its words are not whole on the screen', `${name}, star at ${at}: ${words} cells, its name alone has ${want}`);
      go.act('wide');
      go.step(2);
    }
    // Behind him: the arrow, on its side.
    const star = stars(go, 3)[0];
    if (star === undefined) continue;
    go.click(star.x, star.y);
    if (go.mark().star !== star.k) continue;
    for (const by of [2.4, 3.9]) {
      go.state.galaxy.visit.yaw += by;
      go.step(2);
      go.draw();
      const c = go.camera();
      const s = sunOf(go.state.galaxy, star.k);
      const right = (s.x - c.x) * c.rx + (s.y - c.y) * c.ry + (s.z - c.z) * c.rz;
      const ahead = (s.x - c.x) * c.fx + (s.y - c.y) * c.fy + (s.z - c.z) * c.fz;
      if (ahead > 0) continue;
      const put = [];
      for (let i = 0; i < go.pixels.length; i += 1) if (go.pixels[i] !== under[i]) put.push([i % w, Math.floor(i / w)]);
      told.arrows += 1;
      const mid = put.reduce((n, [x]) => n + x, 0) / Math.max(1, put.length);
      if (put.length < 5 || put.length > 160) bad('8. no small arrow to a star behind him', `${name}: ${put.length} cells`);
      if (Math.abs(right) > Math.abs(ahead) * 0.2 && (mid > w / 2) !== right > 0) bad('8. the arrow is on the wrong side', `${name}: at ${mid.toFixed(0)}, the star ${right > 0 ? 'right' : 'left'}`);
    }
  }
  // 9. Its light, all the way.
  for (const kind of [hereName]) {
    const go = to(inHere(), 'a system');
    const all = stars(go, 40);
    const star = all[all.length - 1];
    go.click(star.x, star.y);
    const { galaxy } = go.state;
    const system = galaxy.systems[star.k];
    const most = Math.ceil(B.glareOf(system.radius / galaxy.span, V.kelvinOf(system.heat), 1).arm);
    for (let n = 0; n < 200 && !go.mark().arrived; n += 1) {
      if (n % 5 === 0) go.act('wheel-in');
      go.step();
      if (n % 3 !== 0) continue;
      const d = (go.draw(), drawn());
      const at = d.get(`0/${star.k}/${star.k}`);
      if (at === undefined || at[2] >= 1.5 || go.mark().arrived) continue;
      const [cx, cy] = [Math.round(at[0] - 0.5), Math.round(at[1] - 0.5)];
      told.lights += 1;
      const i = cy * go.w + cx;
      let night = 0;
      for (let m = 0; m < DL.drawnLast.is; m += 1) if (DL.scratch.kind[m] === 0 && DL.scratch.system[m] === star.k) night = DL.scratch.night[m];
      const white = E.dye({}, 'white');
      for (const shift of [0, 8, 16]) {
        const own = (((night >>> shift) & 255) - 0.6 * ((white >>> shift) & 255)) / 0.4;
        if (((go.pixels[i] >>> shift) & 255) < own * 0.85 - 5) bad('9. the chosen one is under 0.85 of its colour', `${kind}: ${(go.pixels[i] >>> shift) & 255} of ${own.toFixed(0)}, ${n} frames on`);
      }
      // (Its arms: cells the mark changed on the star's own row, inside the corners.)
      for (let x = 1; x < ML.MARK_LIVE.corner - 1; x += 1) for (const j of [i + x, i - x]) if (go.pixels[j] !== under[j] && x > most) bad('9. a cross longer than it has', `${kind}: ${x} cells, it has ${most}`);
    }
  }
}));

/* ---- 10: every star a hand can point at, from everywhere */
/** The big card as the page lays it on the desk (`OmegaInspect.tsx`): the bare desk is what it leaves, and the view goes to its middle. */
const desk = (go) => { go.env.solids = go.state.edit ? go.card : go.bare; };
const withDesk = (go) => Object.assign(go, { bare: [], card: [{ x0: go.w * 0.7, y0: go.h * 0.1, x1: go.w - 4, y1: go.h * 0.9 }] });
part('walk', () => {
  const wrong = [];
  const sizes = [[480, 270], [200, 150]].filter(([w]) => process.env.OMEGA_MARK_WIDE === undefined || Number(process.env.OMEGA_MARK_WIDE) === w);
  const at = {};
  const LY = 9.4607e15;
  for (const [kind, [of, how]] of four()) for (const [w, h] of sizes) {
    const go = withDesk(to(journey(of, { ...how, w, h }), 'a system'));
    const { galaxy } = go.state;
    // (All of them take longer than some galaxies last: the web's clock goes slower meanwhile.)
    if (process.env.OMEGA_MARK_WALK === 'all') go.pace = 0.02;
    const values = O.galaxyValues(go.state, go.v);
    const own = galaxy.systems.map((_, k) => k).filter((k) => galaxy.sb.how[k] === 0);
    const froms = Array.from({ length: 12 }, (_, n) => own[Math.floor((n * own.length) / 12)]);
    for (const from of froms) {
      const stand = (zoom) => {
        go.state.edit = null;
        desk(go);
        // (ESC with nothing marked goes out to the web.)
        if (go.mark().star >= 0) go.act('wide');
        ST.goTo(galaxy, from, values, -1, true);
        const far = Math.min(zoom, ST.zoomMost(galaxy, galaxy.visit, values) * 0.9);
        Object.assign(galaxy.visit, { arrive: 1, zoom: far, shown: far, swing: 0 });
        go.step(12);
        go.draw();
        if (go.state.rung !== 'galaxy') throw new Error('out of the galaxy');
      };
      stand(1);
      const wide = ruler(go) * LY;
      // (By the corner's own bands, `RULER_BANDS`: a system, just out of it, between the suns, the galaxy.)
      for (const [name, zoom] of [['SYSTEM', 1], ['just out of a system', 14], ['BETWEEN SUNS', 1e17 / wide], ['GALAXY', 2.5e19 / wide]]) {
        stand(zoom);
        if (galaxy.visit === null || galaxy.visit.system !== from) continue;
        const spots = new Map();
        const add = (k, x, y) => { if (k >= 0 && !spots.has(k)) spots.set(k, [x, y]); };
        for (let n = 0; n < DL.drawnLast.is; n += 1) if (DL.scratch.kind[n] <= 1) add(DL.scratch.system[n], DL.scratch.sx[n], DL.scratch.sy[n]);
        for (let n = 0; n < DL.farPick.n; n += 1) add(DL.farPick.k[n], DL.farPick.sx[n], DL.farPick.sy[n]);
        // (OMEGA_MARK_WALK=all: every one of them, some minutes a galaxy; else some of them from each place, others from the next.)
        const each = process.env.OMEGA_MARK_WALK === 'all' ? 1 : Math.ceil(spots.size / 12);
        let turn = 0;
        for (const [k, [px, py]] of [...spots].filter((_, n) => (n + from) % each === 0)) {
          // (A hand is a cell or two off: each star by a spot of its own round it.)
          const [dx, dy] = [[0, 0], [1.5, 0], [0, -1.5], [-2, 1], [1, 2]][(turn += 1) % 5];
          const [x, y] = [px + dx, py + dy];
          if (x < 1 || y < 1 || x > w - 1 || y > h - 1) continue;
          const hit = ST.bodyUnder(galaxy, x, y);
          if (hit === null || hit[0] === from) continue;
          const said = engine.probe(go.state, x, y, go.v, go.env);
          const { visit } = galaxy;
          told.walked += 1;
          if (hit[1] >= 0) told.worlds += 1;
          (at[name] ??= [0, 0])[1] += 1;
          // A tenth of a second under the finger, a picture each frame or so, the page's card laid when there is one.
          go.press(x, y);
          // (In a system a sinking moon or world under the finger is held, as ever, star or no star behind it.)
          const sinking = galaxy.pending === null && zoom <= 14 && q('cyclical/fated-hookup.js').fatedHolding(galaxy);
          for (let n = 0; n < 3; n += 1) { desk(go); go.step(2); }
          go.draw();
          go.lift();
          go.step();
          const m = go.mark().star;
          const flew = galaxy.visit !== visit;
          if (sinking && !flew) told.sinking += 1;
          else if (m !== hit[0] || flew) {
            at[name][0] += 1;
            wrong.push(`${kind}, ${w} by ${h}: from ${from} at ${name}, on ${hit} (${said}), marked ${m}${flew ? `, flew to ${galaxy.visit === null ? 'the open sky' : `${galaxy.visit.system}/${galaxy.visit.planet}`}` : ''}`);
          } else if (go.state.edit) bad('11. the click that marks opened the big card', `${kind}, ${name}`);
          if (flew || go.state.edit) stand(zoom);
          else { go.act('wide'); go.step(); go.draw(); }
        }
      }
    }
  }
  if (process.env.OMEGA_MARK_TIMES) { for (const line of wrong.slice(0, 12)) console.log(line); console.log(`${wrong.length} of ${told.walked} wrong: ${JSON.stringify(at)}; flew ${wrong.filter((l) => /, flew/.test(l)).length}`); }
  for (const line of wrong) bad(/, flew to/.test(line) ? '10. a click on a star flew' : '10. the click marked another star than the hover names', line);
});

for (const line of lengths) console.log(line);
console.log(`${told.ways} ways there and back, ${told.frames} frames, ${told.handed} hand-overs drawn, ${told.rounds} ways past his own sun, ${told.words} words, ${told.arrows} arrows, ${told.lights} pictures of its light`);
for (const [what, { n, first }] of [...problems].sort()) console.error(`FAIL ${what}: ${n} times. The first: ${first}`);
console.log(`TOLD ${JSON.stringify(told)}`);
console.log(problems.size === 0 ? 'every claim of this part holds' : `${problems.size} kinds of fault`);
process.exit(problems.size === 0 ? 0 : 1);
