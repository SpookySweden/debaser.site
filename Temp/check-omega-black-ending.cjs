/**
 * THE BLACK ENDING (docs/lanes/drawing-in-fates-2/BRIEF.md, and -3's), by the site's own code: in a cycle that is drawn in, the holes stay gone and the crunch comes out of the black.
 *   1. every picture from f 0.978 to the end of the flight out is the old one, cell for cell: 3 universes, 2 sizes, WHOLE and the resting view, each asked for afresh and
 *      come to by running on through the black and the rise;
 *   2. from POINT B to ENDS.rise not one cell is lit, at 20 moments in each of 3 universes, both views, and no hole stands;
 *   3. between the last galaxy's end and POINT B the heaviest's disc only shrinks, to nothing, and no hole pops out at any time from the turn on;
 *   4. in the rise the lit cells of each picture are among the next one's, each in the ink it has as the crunch begins; none is lit at ENDS.rise, about a fifth by the
 *      middle, most in the last third, all at 0.978; in WHOLE between tall bars too, where the shrink would move them;
 *   5. a cycle before DRAWN.from is the old one from 0.8 to the turn; and its POINT B says the old line, a drawn-in one's the new;
 *   6. calm (reduced motion, or time faster than 100): black to ENDS.still, then the small universe's still picture, as ever; WEIGHT goes black and rises too;
 *   7. the next opening is made while the screen is black: ready before the lights rise;
 *   8. the rise's lights are gathered once and kept, and gathered anew when the place looked at or the screen's ground changes: then as a sky that comes to it afresh has them.
 * Broken on purpose at the end of every run (PLANTS): each must fail, at the claim named.
 *   node Temp/check-omega-black-ending.cjs [--only 1] [--no-plants] [--against <a checkout of main>] (then the old pictures are that checkout's own)
 */
'use strict';
const path = require('node:path');
const { spawn } = require('node:child_process');
const { engine, random } = require('./THE-VIEW/load.cjs');

const PLANTS = {
  'no hole comes back': [1, 'rim-look.ts', '!(f > WIDTH.turn) || f >= ENDS.rise) return 1;', '!(f > WIDTH.turn)) return 1;\n  if (f >= ENDS.rise) return goesOf(cycle) === null ? 1 : 0;'],
  'the heaviest left drawn': [2, 'rim-look.ts', '1 - ease((f - LAST_SWALLOW) / (STILL_FROM - LAST_SWALLOW))', '1'],
  'the heaviest goes at a stroke': [3, 'rim-look.ts', '1 - ease((f - LAST_SWALLOW) / (STILL_FROM - LAST_SWALLOW))', 'f < STILL_FROM ? 1 : 0'],
  'a turn that changes with the hour': [4, 'darkmatter.ts', 'if (turns[k] < risen)', 'if ((turns[k] + f * 997) % 1 < risen)'],
  'the rise in colours of its own': [4, 'darkmatter.ts', '< risen) pixels[cells[k]] = inks[k];', '< risen) pixels[cells[k]] = 0xffffffff;'],
  'the lights move as they come': [4, 'sim.ts', 'laid: rises ? ENDING.from : f,', 'laid: f,'],
  'the map fitted as the shrink is': [4, 'survey.ts', 'const { black, laid: f } = endingAt(cosmos, env);', 'const { black } = endingAt(cosmos, env);\n  const f = cosmos.rails.f;'],
  'the lights come evenly': [4, 'rim-look.ts', 'slow: 2.32', 'slow: 1'],
  'the new line in an old cycle': [5, 'cosmology.ts', "act.id === 'point-b' && drawnFrom(n)", "act.id === 'point-b'"],
  'the corner goes on asking for a click': [5, 'readout.ts', 'drawnFrom(n) && f >= LAST_SWALLOW', 'false'],
  'the corner silent in an old cycle': [5, 'readout.ts', 'drawnFrom(n) && f >= LAST_SWALLOW', 'f >= LAST_SWALLOW'],
  'the black in an old cycle': [5, 'rim-look.ts', '|| goesOf(cycle) === null) return 1;\n  return 1 - ease', ') return 1;\n  return 1 - ease'],
  'the lights rise when it is calm': [6, 'sim.ts', 'const rises = comes && !calm;', 'const rises = comes;'],
  'the opening not made in the black': [7, 'sim.ts', '    if (sigma < 1) ending();\n', ''],
  'the still picture back with the rise': [6, 'rim-look.ts', 'still: 0.968', 'still: 0.93'],
  'gathered for every picture': [8, 'sim.ts', 'const kept = riseFor !== null &&', 'const kept = false && riseFor !== null &&'],
  'kept when the view has moved': [8, 'sim.ts', 'smallView.s, cam.x, cam.y, state.lenses]', 'smallView.s, state.lenses]'],
};

// (The opening's making is given so many ms a frame by the machine's own clock: counted here, so that a busy machine doesn't decide how far it has got.)
let ticks = 0;
performance.now = () => (ticks += 0.25);

const NS = [420, 431, 9];
const SIZES = [[300, 160], [440, 248]];
const RISE = 0.93;
const STILL = 0.968;
const FALL = 0.978;

function claims(e, old, only, say) {
  const wrong = [];
  const claim = (n, ok, what) => { if (!ok && !wrong.some((w) => w[0] === n)) wrong.push([n, what]); };
  const lib = (name) => e.lib(`cyclical/${name}.ts`);
  const GROUND = e.lib('theme.ts').themeGround('signal', true);
  const lit = (p) => p !== 0 && p !== GROUND;
  const count = (px) => px.reduce((k, p) => k + (lit(p) ? 1 : 0), 0);
  const apart = (a, b) => a.reduce((k, p, i) => k + (p !== b[i] ? 1 : 0), 0);
  /** A sky on the page's own engine, brought to share after share of cycle `n`: `at(f)` its picture there, after `frames` steps. */
  const sky = (g, on, n, [w, h], view, { from = 0, over = {}, still = false, layer = 'off', first = 0.8, bars = [9, 11] } = {}) => {
    const law = () => { const D = g.lib('cyclical/drawing-in.ts'); if (D.DRAWN) Object.assign(D.DRAWN, { on, from }); g.lib('seeing/layers.ts').SEEING.layer = layer; };
    law();
    const V = g.V.surveyEngine;
    const values = g.values({ minutes: 60, detail: 'high', ...over });
    const env = { w, h, pointer: null, solids: [{ x0: 0, x1: w, y0: 0, y1: bars[0] }, { x0: 0, x1: w, y0: h - bars[1], y1: h }], random: random(7), ground: GROUND, ...(still ? { still: true } : {}) };
    g.clock.now = g.moment(n, first, 60);
    const state = V.init(env, values);
    const px = new Uint32Array(w * h);
    const run = (k) => { for (let j = 0; j < k; j += 1) { g.clock.now += 1000 / 60; V.step(state, values, env); px.fill(0); V.render(state, values, px, g.palette, env); } };
    if (view === 'whole') { V.action(state, 'survey', values, env); run(90); }
    return { state, env, at: (f, frames = 3) => { law(); g.clock.now = g.moment(n, f, 60) - (frames * 1000) / 60; run(frames); return px.slice(); } };
  };
  const views = ['whole', 'rest'];
  const does = (n) => only === null || only === n;

  if (does(1)) {
    let pictures = 0;
    for (const n of NS) for (const size of SIZES) for (const view of views) {
      const [a, b] = [sky(old, false, n, size, view), sky(e, true, n, size, view)];
      // (`b` goes through the black and the rise first, and `a` through its own holes.)
      const [ha, hb] = [a.at(0.86), b.at(0.86)];
      claim(1, count(hb) === 0 && count(ha) > 0, `cycle ${n}, ${view}: at 0.86 nothing has changed: these pictures prove nothing`);
      for (const f of [0.93, 0.971, 0.9775]) { a.at(f); b.at(f); }
      const [c, d] = [sky(old, false, n, size, view, { first: 0.985 }), sky(e, true, n, size, view, { first: 0.985 })];
      for (const [x, y, fs] of [[a, b, [FALL, 0.9785, 0.983, 0.99, 0.9955, 0.998, 0.9996, 1.0004, 1.002, 1.0039]], [c, d, [0.988, 1.0035]]]) for (const f of fs) {
        // (The very first picture of the fall: at 0.978 and a hair, on the last of the three steps.)
        const [p, q] = [x.at(f + 1e-9, 3), y.at(f + 1e-9, 3)];
        pictures += 1;
        claim(1, count(p) > 0 && apart(p, q) === 0, `cycle ${n}, ${view}, ${size.join(' by ')}, at ${f}: ${apart(p, q)} cells differ, ${count(p)} lit`);
      }
    }
    say(`${pictures} pairs of pictures alike`);
  }
  if (does(2)) {
    const L = lib('rim-look');
    let looked = 0;
    for (const n of NS) for (const view of views) {
      const b = sky(e, true, n, SIZES[0], view);
      for (let k = 0; k < 20; k += 1) {
        const f = 0.85 + ((RISE - 0.85) * (k + 0.05)) / 20;
        const px = b.at(f, 2);
        looked += 1;
        claim(2, count(px) === 0, `cycle ${n}, ${view} at ${f.toFixed(4)}: ${count(px)} cells lit`);
        const { cosmos } = b.state;
        claim(2, cosmos.cycle.holes.every((_, h) => L.holeThere(cosmos.cycle, f, h) === 0) && e.S.holesShown(cosmos, { w: 300, h: 160 }).length === 0, `cycle ${n} at ${f}: a hole stands`);
      }
    }
    say(`${looked} pictures without a lit cell`);
  }
  if (does(3)) {
    const [L, R, D] = ['rim-look', 'rails', 'drawing-in'].map(lib);
    for (let n = 420; n < 440; n += 1) {
      Object.assign(D.DRAWN, { on: true, from: 0 });
      const c = R.makeCycle(0, n, { detail: 'low' });
      const { heaviest } = D.drawnIn(c);
      const sizes = Array.from({ length: 41 }, (_, k) => e.S.grownOf(c, 0.845 + (0.005 * k) / 40, heaviest));
      claim(3, sizes[0] > 0.9 && sizes[40] === 0 && sizes.every((v, k) => k === 0 || v < sizes[k - 1]), `cycle ${n}: the heaviest does not only shrink: ${sizes.filter((_, k) => k % 8 === 0).map((v) => v.toFixed(2))}`);
      // (A step of 0.0005 is under two seconds of the hour: nothing goes by more than a sixth of itself in it, and nothing comes.)
      c.holes.forEach((_, h) => { for (let f = 0.601, was = 1; f < RISE - 0.001; f += 0.0005) { const now = L.holeThere(c, f, h); claim(3, now <= was && was - now < 0.17, `cycle ${n}, hole ${h} at ${f.toFixed(4)}: from ${was.toFixed(2)} to ${now.toFixed(2)}`); was = now; } });
    }
  }
  if (does(4)) {
    const seen = [];
    for (const [n, view, bars] of [...NS.flatMap((n) => views.map((view) => [n, view])), [420, 'whole', [44, 60]]]) {
      const b = sky(e, true, n, SIZES[1], view, { bars });
      const full = b.at(FALL, 1);
      const dark = b.at(RISE, 1);
      claim(4, count(dark) === 0, `cycle ${n}, ${view}: ${count(dark)} lit at ENDS.rise`);
      let was = dark;
      const lots = [];
      for (let k = 1; k <= 20; k += 1) {
        const px = b.at(RISE + ((FALL - RISE) * k) / 20 - 1e-7, 1);
        const [gone, other] = [px.reduce((t, p, i) => t + (lit(was[i]) && !lit(p) ? 1 : 0), 0), px.reduce((t, p, i) => t + (lit(p) && p !== full[i] ? 1 : 0), 0)];
        claim(4, gone === 0, `cycle ${n}, ${view}, step ${k} of the rise: ${gone} lights went out`);
        claim(4, other === 0, `cycle ${n}, ${view}, step ${k} of the rise: ${other} lights not as they start their fall`);
        lots.push(count(px));
        was = px;
      }
      claim(4, lots[0] < lots[9] && lots[9] < lots[19] && lots[19] >= count(full) * 0.999 && lots[19] > 100, `cycle ${n}, ${view}: ${lots} of ${count(full)}`);
      const [middle, last] = [lots[9] / count(full), 1 - lots[12] / count(full)];
      claim(4, middle > 0.15 && middle < 0.25 && last > 0.5, `cycle ${n}, ${view}: ${middle.toFixed(2)} of them by the middle, ${last.toFixed(2)} in the last third`);
      seen.push(`${lots[4]}, ${lots[9]}, ${lots[14]} of ${count(full)}`);
    }
    say(`lit at a quarter, half and three quarters: ${seen.join('; ')}`);
  }
  if (does(5)) {
    for (const [n, view] of [[420, 'whole'], [431, 'rest']]) {
      const [a, b] = [sky(old, false, n, SIZES[0], view, { first: 0.795 }), sky(e, true, n, SIZES[0], view, { first: 0.795, from: n + 1 })];
      for (const f of [0.8, 0.82, 0.846, 0.849, 0.8501, 0.853, 0.88, 0.919, 0.93, 0.95, 0.9675, 0.9685, 0.973, 0.9779, 0.985, 0.9999]) {
        const [p, q] = [a.at(f), b.at(f)];
        claim(5, count(p) > 0 && apart(p, q) === 0, `cycle ${n} (before DRAWN.from), ${view} at ${f}: ${apart(p, q)} cells differ`);
      }
    }
    const K = lib('cosmology');
    Object.assign(lib('drawing-in').DRAWN, { on: true, from: 456 });
    const said = (n) => K.lineAt({ n, f: 0.8499 }, { n, f: 0.8501 });
    claim(5, said(455) === 'POINT B: ONLY THE HOLES ARE LEFT. NOTHING LEAKS' && said(456) === 'POINT B: ONE HORIZON HOLDS EVERYTHING', `said: ${said(455)} / ${said(456)}`);
    // (With nothing left to click or to stand on, the corner says neither; before the last galaxy goes, in the next cycle, and in a cycle before the law, both.)
    const R = e.lib('cyclical/readout.ts');
    const web = [{ id: 'scale', value: 0 }, { id: 'view-ly', value: 28e9 }, { id: 'place', value: 1 }];
    const both = (n, f) => { const { where, way } = R.webWords(web, { n, f }, false); return [where !== null, way !== null]; };
    for (const [n, f, want] of [[456, 0.8449, true], [456, 0.8451, false], [456, 0.86, false], [456, 0.92, false], [457, 0.001, true], [455, 0.86, true]]) claim(5, both(n, f).every((yes) => yes === want), `cycle ${n} at ${f}: the corner's place and way in are ${both(n, f)}, not ${want}`);
    claim(5, R.webWords([{ id: 'scale', value: 1 }], { n: 456, f: 0.86 }, false).where === R.whereLine([{ id: 'scale', value: 1 }], 0.86), 'inside a galaxy its own words stand');
    // (SHOW VIEW's large words, all through POINT B.)
    const shows = (n) => K.actOf({ n, f: 0.9 }).line;
    claim(5, shows(455) === said(455) && shows(456) === said(456) && K.actOf({ n: 456, f: 0.5 }).line === K.actAt(0.5).line, `SHOW says: ${shows(455)} / ${shows(456)}`);
    claim(5, K.lineStands({ line: said(456), at: 0 }, 9000, { n: 456, f: 0.851 }) && !K.lineStands({ line: said(456), at: 0 }, 9000, { n: 455, f: 0.851 }), 'the new line does not stand its twelve seconds');
  }
  if (does(6)) {
    for (const n of [420, 431]) {
      const [a, b] = [sky(old, false, n, SIZES[0], 'rest', { still: true }), sky(e, true, n, SIZES[0], 'rest', { still: true })];
      for (const f of [0.851, 0.9, 0.931, 0.95, STILL - 1e-4]) claim(6, count(b.at(f)) === 0, `still, cycle ${n} at ${f}: not black`);
      for (const f of [STILL + 1e-4, 0.973, 0.98, 0.995]) { const [p, q] = [a.at(f), b.at(f)]; claim(6, count(p) > 0 && apart(p, q) === 0, `still, cycle ${n} at ${f}: ${apart(p, q)} cells differ`); }
    }
    const w = sky(e, true, 420, SIZES[0], 'rest', { layer: 'weight' });
    const o = sky(old, false, 420, SIZES[0], 'rest', { layer: 'weight' });
    for (const f of [0.86, 0.929]) claim(6, count(w.at(f)) === 0, `WEIGHT at ${f}: ${count(w.at(f))} cells lit`);
    const half = count(w.at(0.973));
    claim(6, half > 20 && half < count(w.at(0.9779)), `WEIGHT in the rise: ${half} lit`);
    for (const f of [0.979, 0.99]) claim(6, apart(o.at(f), w.at(f)) === 0, `WEIGHT at ${f}: not the old picture`);
  }
  if (does(7)) {
    const b = sky(e, true, 420, SIZES[0], 'rest');
    b.at(0.921, 1);
    const next = b.state.cosmos.next?.cycle;
    claim(7, next !== undefined, 'no next cycle is under way at 0.921');
    // (Its making is given 1.5 ms a frame by the counted clock; asked for with none to spare, a made one is handed over and an unmade one is not.)
    b.at(0.9285, 900);
    if (next !== undefined) claim(7, lib('darkmatter').pourOf(b.state.cosmos.next.cycle, 0) !== null, 'after 15 seconds of black the opening is not made');
  }
  if (does(8)) {
    const b = sky(e, true, 420, SIZES[0], 'rest');
    b.at(0.94);
    const first = b.state.cosmos.rise?.lights;
    claim(8, first !== undefined && first.cells.length > 100, 'no lights are gathered at 0.94');
    for (const f of [0.95, 0.96, 0.97]) { b.at(f); claim(8, b.state.cosmos.rise?.lights === first, `gathered again by ${f}, with nothing changed`); }
    // (Looked at from a little to the side, and on another ground: the kept ones will not do.)
    const { root } = b.state.cosmos;
    const c = sky(e, true, 420, SIZES[0], 'rest', { first: 0.96 });
    for (const s of [root, c.state.cosmos.root]) { s.cam = { ...s.cam, x: 0.31 }; s.camTo = { ...s.cam }; s.roamed = true; }
    const [p, q] = [b.at(0.972), c.at(0.972)];
    claim(8, b.state.cosmos.rise?.lights !== first && count(p) > 100 && apart(p, q) === 0, `after a move: ${apart(p, q)} cells differ from a fresh sky's`);
    const moved = b.state.cosmos.rise?.lights;
    b.env.ground = GROUND ^ 0x010101;
    b.at(0.973);
    claim(8, b.state.cosmos.rise?.lights !== moved, 'the ground changed and the lights were not gathered again');
    b.at(0.979);
    claim(8, b.state.cosmos.rise === undefined, 'the lights are still kept in the crunch');
  }
  return wrong;
}

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const AGAINST = arg('--against');
const run = (args) => new Promise((done) => {
  const child = spawn(process.execPath, [__filename, ...args, ...(AGAINST === null ? [] : ['--against', AGAINST])], { stdio: ['ignore', 'pipe', 'pipe'] });
  let said = '';
  for (const s of [child.stdout, child.stderr]) s.on('data', (d) => { said += d; });
  child.on('close', (code) => done({ code, said }));
});

async function main() {
  const only = arg('--only') === null ? null : Number(arg('--only'));
  if (arg('--plant') !== null || only !== null) {
    const plant = PLANTS[arg('--plant')];
    let found = 0;
    const e = engine(plant === undefined ? null : (file, source) => {
      if (!file.replace(/\\/g, '/').endsWith(`cyclical/${plant[1]}`)) return source;
      if (!source.includes(plant[2])) throw new Error(`plant text not found: ${plant[2]}`);
      found += 1;
      return source.replace(plant[2], () => plant[3]);
    });
    // (The old pictures: another checkout's own code, else this one's with the law off.)
    const old = AGAINST === null ? e : require(path.join(path.resolve(AGAINST), 'Temp/THE-VIEW/load.cjs')).engine();
    const wrong = claims(e, old, plant?.[0] ?? only, (line) => console.log(line));
    if (plant !== undefined && found === 0) throw new Error('the plant was never loaded');
    for (const [n, what] of wrong) console.log(`FAILED ${n}: ${what}`);
    process.exit(wrong.length > 0 ? 3 : 0);
  }
  let bad = 0;
  const jobs = Array.from({ length: 8 }, (_, k) => [`claim ${k + 1}`, ['--only', String(k + 1)], 0]);
  if (!process.argv.includes('--no-plants')) for (const name of Object.keys(PLANTS)) jobs.push([name, ['--plant', name], 3]);
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let job = jobs.shift(); job !== undefined; job = jobs.shift()) {
      const [name, args, want] = job;
      const from = Date.now();
      const { code, said } = await run(args);
      const ok = code === want;
      if (!ok) bad += 1;
      console.log(`${want === 0 ? (ok ? 'ok' : 'FAILED') : ok ? 'caught' : 'NOT CAUGHT'}: ${name} (${Math.round((Date.now() - from) / 1000)} s)${said.trim() ? `: ${said.trim().split('\n').slice(0, ok ? 2 : 12).join(' | ').slice(0, ok ? 320 : 1500)}` : ''}`);
    }
  }));
  if (bad > 0) process.exit(1);
  console.log(`ok: 8 claims, ${Object.keys(PLANTS).length} breaks caught`);
}
main().catch((err) => { console.error(err); process.exit(1); });
