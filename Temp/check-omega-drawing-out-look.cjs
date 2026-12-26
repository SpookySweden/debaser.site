/**
 * THE DRAWING OUT, how it looks (`mass-draw.ts`, `drawing-out.ts`; docs/lanes/drawing-out/BRIEF.md, "Proof"; the law itself: `check-omega-drawing-out.cjs`).
 * Read off the site's own pictures of universe 456, drawn by its own engine:
 *   SAME: switched off every picture is main's; switched on every one before 36:00 and from 51:00 to the end of the opening is, cell for cell: whole
 *         view and resting view, 3 universes, 2 sizes, and a sky taken through the whole of it (needs origin/main; else said so);
 *   STRAIGHT: at 47:48 the edge's place in no two rows is more than a cell apart (holes left out), and what stood side by side stands side by side;
 *   ONE SIDE: at 47:48 no galaxy of the map's far third has begun to change;
 *   ROUND: at 42:00, 46:00, 47:48 every hole by itself and off the edge is as wide as it is high;
 *   NOTHING LAID ON: with no galaxy and no dust there, not one cell is lit from 40:00 to 50:42: no line on the dark, no ring on a hole, no strand;
 *   BEHIND: only what stands behind a hole is bent, never what stands at it: just round a hole there is dark, so none wears an even circle;
 *   RECORD: the pale dust where a hole went in lies along the edge as far as its hole was born early, in as many grains as it was heavy, no longer than
 *         a minute, and none at 51:00;
 *   FLARE: how much brighter a galaxy is goes with how many stand near it (rank for rank, 0.8), one by itself is under a tenth brighter, and the
 *         brightest cells of 47:28 and 47:48 (holes and the edge left out) are the flare's;
 *   STEPS: along the band gold, then strokes red, then dull strokes, then dull specks, then one pale dot at its own place, to the cell;
 *   NO CUT: from 47:48 to 50:36 something is there at every 5 seconds besides the edge; at 51:00 nothing;
 *   POINT: a galaxy is pointed at, and gone to, where it is drawn, and a hole says it is one.
 * Plants (each must fail its own claim). Run: node Temp/check-omega-drawing-out-look.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFile, execFileSync } = require('node:child_process');
const { engine, random, REPO } = require('./THE-VIEW/load.cjs');

const PLANTS = {
  'the fall by the straight way': ['drawing-out.ts', 'drawnOut(X, t);\n  return', 'drawnOut(Math.hypot(X, 4 * (y - H / 2)), t);\n  return', /STRAIGHT/],
  'the shortest way round': ['drawing-in.ts', '(side === 1 ? x : W - x)', 'Math.min(x, W - x)', /ONE SIDE/],
  'holes drawn out as places are': ['mass-draw.ts', 'const half = Math.sqrt(Math.max(0, r * r - (y + 0.5 - cy) ** 2));', 'const half = 0.7 * Math.sqrt(Math.max(0, r * r - (y + 0.5 - cy) ** 2));', /ROUND/],
'far and many swapped': ['mass-draw.ts', 'const early = 1 - (born[k] - first) / Math.max(1e-6, last - first);', 'const early = heavy;', /RECORD/],
  'a line on the dark': ['mass-draw.ts', 'if (all <= 0) lay(x, y, BLACK);', 'if (all <= 0) lay(x, y, BLACK);\n      else if (all < 1) lay(x, y, inks.place, 0.5);', /NOTHING LAID ON/],
  'what stands at a hole bent too': ['mass-draw.ts', 'round(d, d.r + 0.7, (i) => (pixels[i] = 0));', '', /BEHIND/],
  'the same flare for all': ['mass-draw.ts', 'soft((together - 0.12) / 1.1)', '(0.8 + 0 * together)', /FLARE/],
  'red and dull swapped': ['mass-holes.ts', 'red: 0.2, light: 0.42', 'red: 0.42, light: 0.2', /STEPS/],
  'its form gone last': ['mass-holes.ts', 'form: 0.6, was: 0.8', 'form: 0.8, was: 0.6', /STEPS/],
  'the pale dot beside its place': ['mass-draw.ts', 'lay(a, b, inks.place, 0.95);', 'lay(a + 1, b, inks.place, 0.95);', /STEPS/],
  'nothing comes in from behind': ['mass-draw.ts', 'X <= MASS.end - THINS ||', 'X > 5.6 ? false : X <= MASS.end - THINS ||', /NO CUT/],
  'pointed at where it stood': ['drawing-out.ts', 'toX[i] = W / 2 + side * (r - middle);', 'toX[i] = fromX[i];', /POINT/],
  'who meets whom by the new dates': ['rails.ts', 'railsBy(cycle, MEET_RAILS, false)', 'patchRailsOf(cycle)', /SAME/],
};
const plant = PLANTS[process.env.LOOK_PLANT ?? ''];
const SAME_PARTS = 12;

if (process.env.LOOK_CHILD !== '1') {
  const run = (name, part) => new Promise((done) => {
    execFile(process.execPath, [__filename], { env: { ...process.env, LOOK_CHILD: '1', LOOK_PLANT: name, LOOK_PART: String(part) }, encoding: 'utf8', maxBuffer: 1 << 26 }, (error, out, err) => done({ name, part, code: error ? 1 : 0, out: `${out}${err}` }));
  });
  (async () => {
    // (Part 0: the pictures of 456; the others: SAME, a universe each. Four at a time, each a process of its own.)
    const jobs = [['', 0], ...Array.from({ length: SAME_PARTS }, (_, k) => ['', k + 1]), ...Object.entries(PLANTS).map(([name, p]) => [name, p[3].test('SAME') ? 1 : 0])];
    const all = [];
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (jobs.length > 0) all.push(await run(...jobs.shift()));
    }));
    let missed = 0;
    for (const one of all.filter(({ name }) => name === '').sort((a, b) => a.part - b.part)) {
      process.stdout.write(one.out);
      missed += one.code;
    }
    for (const [name, [, , , want]] of Object.entries(PLANTS)) {
      const { out } = all.find((one) => one.name === name);
      const failed = out.split('\n').filter((l) => l.includes('FAIL'));
      const red = failed.some((l) => want.test(l));
      if (!red) missed += 1;
      console.log(`  ${red ? 'red ' : 'MISS'} plant ${name}: ${failed.map((l) => l.trim().slice(5, 110)).join(' | ') || out.slice(-400)}`);
    }
    if (missed === 0) console.log(`check-omega-drawing-out-look: green, and ${Object.keys(PLANTS).length} plants red`);
    process.exit(missed === 0 ? 0 : 1);
  })();
  return;
}

let failed = 0;
const claim = (name, fn) => {
  // (A planted run is asked for its own claim alone.)
  if (plant !== undefined && !plant[3].test(name)) return;
  try {
    const said = fn();
    console.log(`  ok   ${name}${said ? `: ${said}` : ''}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}: ${String(error.message).split('\n')[0]}`);
  }
};
const planted = (file, source) => {
  if (plant === undefined || !file.replace(/\\/g, '/').endsWith(`cyclical/${plant[0]}`)) return source;
  assert.equal(source.split(plant[1]).length, 2, 'the plant finds its place');
  return source.replace(plant[1], plant[2]);
};
/** The site's engine with a switch. */
function site(on, edit = planted) {
  const e = engine(edit);
  const law = e.lib('cyclical/drawing-in.ts');
  if (law.MASS !== undefined) law.MASS.on = on;
  e.GROUND = e.lib('theme.ts').themeGround('signal', true);
  return e;
}
/** A sky of `e`'s at minute `m` of cycle `n`, some pictures into it; `go(m)` takes it on. */
function sky(e, n, m, { w = 588, h = 330, whole = true, frames = 2 } = {}) {
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.GROUND };
  const values = e.values({ minutes: 60 });
  const px = new Uint32Array(w * h);
  // (The clock the work is timed by goes the same in both.)
  e.clock.tick = 0;
  e.clock.now = e.moment(n, m / 60, 60) - frames * 33;
  const state = e.V.surveyEngine.init(env, values);
  if (whole) e.V.surveyEngine.action(state, 'survey', values, { ...env, still: true });
  const go = (to) => {
    e.clock.now = e.moment(n, to / 60, 60);
    e.V.surveyEngine.step(state, values, env);
    px.fill(0);
    e.V.surveyEngine.render(state, values, px, e.palette, env);
    return px;
  };
  for (let k = frames - 1; k >= 0; k -= 1) go(m - (k * 33) / 60000);
  return { state, env, values, px, go };
}

/** An engine without what SAME FOR ALL changed on the map; main's own too, once it is there (before, it has no such switch). */
const asItWas = (e) => {
  try { e.lib('starfieldplus/same-for-all.ts').SAME_FOR_ALL.on = false; } catch { /* (a main from before it) */ }
  const [{ RESTS }, { STAYS }] = [e.lib('cyclical/sim.ts'), e.lib('cyclical/light-way.ts')];
  if (RESTS !== undefined) RESTS.on = false;
  if (STAYS !== undefined) Object.assign(STAYS, { right: 0, least: 0 }); // (A name at once, as then.)
  return e;
};
const PART = Number(process.env.LOOK_PART);
if (PART > 0) {
  // (What SAME FOR ALL changed on the map, 2026-12-26, is not this law's: `check-same-for-all.cjs`. The dark matter's light left out on every side; on this one the map's size, a feeding ring's colour and when a name comes as they were.)
  const bare = (file, source) => (file.replace(/\\/g, '/').endsWith('cyclical/darkmatter.ts') ? source.replace(/\r\n/g, '\n').replace("DREW.vaults = 0;\n  if (DARK.look === 'goo') return;", 'DREW.vaults = 0;\n  if (rails.f >= 0) return;') : source);
  const git = (...args) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
  claim(`SAME: universe ${456 + ((PART - 1) % 3)}`, () => {
    let base = '';
    try {
      base = process.env.LOOK_BASE || git('merge-base', 'HEAD', 'origin/main').trim();
      git('show', `${base}:app/lib/backdrops/cyclical/sim.ts`);
    } catch {
      return 'NOT LOOKED AT: there is no origin/main here';
    }
    const changed = new Set(git('diff', '--name-only', base, '--', 'app').split('\n').filter(Boolean));
    const old = site(false, (file, source) => {
      const name = path.relative(REPO, file).replace(/\\/g, '/');
      return bare(file, changed.has(name) ? git('show', `${base}:${name}`) : source);
    });
    asItWas(old);
    const [off, on] = [false, true].map((mass) => {
      return asItWas(site(mass, (file, source) => bare(file, planted(file, source))));
    });
    const n = 456 + ((PART - 1) % 3);
    const same = (a, b, what) => {
      let k = 0;
      for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) k += 1;
      assert.equal(k, 0, `${what}: ${k} cells differ`);
    };
    let pictures = 0;
    const [w, h] = [[480, 270], [600, 323]][Math.floor((PART - 1) / 3) % 2];
    const whole = PART <= 6;
    // One sky of each, taken through the hour: nothing of the drawing out may stay behind after it either.
    const [a, b, c] = [old, off, on].map((e) => sky(e, n, 19.99, { w, h, whole }));
    for (const m of [20, 35.98, 35.99, 37, 44, 47.8, 50.99, 51.001, 51.01, 52, 54, 55.9, 56, 57.5, 59.2, 61, 62.9]) {
      const was = a.go(m);
      same(was, b.go(m), `switched off at ${m}`);
      const now = c.go(m);
      pictures += 1;
      if (m > 36 && m < 51) continue;
      same(was, now, `switched on at ${m}`);
      pictures += 1;
    }
    return `${w} by ${h}, ${whole ? 'whole' : 'resting'}: ${pictures} pictures`;
  });
  process.exit(failed > 0 ? 1 : 0);
}

const N = 456;
const e = site(true);
const [D, O, M, R] = ['drawing-in', 'drawing-out', 'mass-draw', 'rails'].map((f) => e.lib(`cyclical/${f}.ts`));
const w = 588;
const h = 330;
const rgb = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
const luma = (p) => {
  const [r, g, b] = rgb(p || e.GROUND);
  return 0.3 * r + 0.59 * g + 0.11 * b;
};
const pictures = new Map();
/** A moment's picture, what stood in its band, and its holes. */
const plainly = (ask) => {
  const G = M.GREAT_DARK;
  const { bend, glow, grains } = G;
  Object.assign(G, { bend: 0, glow: 0, grains: -1e6 });
  try {
    return ask();
  } finally {
    Object.assign(G, { bend, glow, grains });
  }
};
function at(m, holes = true) {
  return plainly(() => atPlain(m, holes));
}
function atPlain(m, holes) {
  const key = `${m} ${holes}`;
  if (pictures.has(key)) return pictures.get(key);
  const one = sky(e, N, m);
  const { state } = one;
  const { cycle } = state.cosmos;
  if (!holes) {
    // (The same universe with its holes not drawn.)
    const list = cycle.holes;
    cycle.holes = [];
    one.go(m);
    cycle.holes = list;
  }
  // (Where each galaxy is drawn is looked at with nothing bending it, and no other light there than its own.)
  const { cam } = state.cosmos.root;
  const { x0, y0, bw, bh } = e.V.fitBox(w, h, []);
  const s = bw;
  const view = { s, ox: (cam.x - (x0 + bw / 2 - w / 2) / s) * s - w / 2, oy: (cam.y - (y0 + bh / 2 - h / 2) / s) * s - h / 2 };
  const now = M.nowOf(cycle, m / 60, w, view);
  const raw = O.trueRails(state.cosmos.rails);
  const side = now.side;
  const out = { ...one, px: Uint32Array.from(one.px), band: M.bandSeen(), cycle, raw, view, now, side, cell: (x, y) => y * w + (side === 1 ? x : w - 1 - x) };
  out.rim = (t = m / 60) => M.darksOf(cycle, M.nowOf(cycle, t, w, view), w, h, raw.holeX, raw.holeY, { disc: (k, mass) => M.greatDark(mass) * s }, 1);
  out.ex = now.edge * now.s + now.at;
  pictures.set(key, out);
  return out;
}

claim('STRAIGHT: the edge at 47:48, holes left out', () => {
  const { px, cell, ex, cycle } = at(47.8, false);
  const rows = Array.from({ length: h }, (_, y) => {
    let x = Math.floor(ex) - 6;
    while (x < w && px[cell(x, y)] === 0xff000000) x += 1;
    return x;
  });
  assert.ok(Math.max(...rows) - Math.min(...rows) <= 1 && Math.abs(Math.max(...rows) - ex) <= 1.5, `the black ends between ${Math.min(...rows)} and ${Math.max(...rows)}, the edge is at ${ex.toFixed(1)}`);
  const X = D.shellAt(47.8 / 60 - 0.6) + 0.002;
  const x = D.massSide(cycle) === 1 ? X - D.MASS.far + 0.5 : D.MASS.far + 0.5 - X;
  const [top, mid, foot] = [0.001, 0.25, 0.499].map((y) => O.massPlace(cycle, x, y, 47.8 / 60).x * w);
  assert.ok(Math.max(top, mid, foot) - Math.min(top, mid, foot) <= 1, `side by side at the turn, now at ${top.toFixed(1)}, ${mid.toFixed(1)}, ${foot.toFixed(1)}`);
});

claim('ONE SIDE: the far third at 47:48', () => {
  const { band, raw, side } = at(47.8);
  const { cycle, now } = at(47.8);
  let [looked, wrong] = [0, 0];
  for (let i = 0; i < cycle.matter.n; i += 1) {
    // (What the edge has is changed too; what a hole has is gone by the hole's own law.)
    if ((raw.matterIn[i] === 1 && cycle.by[i] === 0) || (side === 1 ? raw.matterX[i] : 1 - raw.matterX[i]) < 0.7) continue;
    const p = O.massPlace(cycle, raw.matterX[i], raw.matterY[i], 47.8 / 60);
    const off = side * (p.x - 0.5) + O.massMiddle(now.t);
    looked += 1;
    if (off < now.edge + now.wide * 1.26) wrong += 1;
  }
  assert.ok(looked > 100 && wrong === 0, `${wrong} of ${looked} galaxies of the far side are changing or gone`);
  const late = band.filter(({ x, s }) => s > 0.04 && x > (w * 2) / 3);
  assert.equal(late.length, 0, `${late.length} in the picture's far third are changing`);
});

claim('ROUND: a hole off the edge is as wide as it is high', () => {
  let seen = 0;
  for (const m of [42, 46, 47.8]) {
    const { px, cell, rim } = at(m);
    const { darks } = rim();
    for (const d of darks) {
      const r = d.r;
      if (d.near > 0 || d.x < r + 6 || d.x > w - r - 6 || d.y < r + 6 || d.y > h - r - 6) continue;
      if (darks.some((o) => o !== d && Math.hypot(o.x - d.x, o.y - d.y) < o.r + r + 5)) continue;
      const black = (x, y) => px[cell(x, y)] === 0xff000000;
      const [cx, cy] = [Math.floor(d.x), Math.floor(d.y)];
      if (!black(cx, cy)) continue;
      const run = (dx, dy) => {
        let k = 0;
        while (black(cx + dx * (k + 1), cy + dy * (k + 1))) k += 1;
        return k;
      };
      const [wide, high] = [run(1, 0) + run(-1, 0) + 1, run(0, 1) + run(0, -1) + 1];
      assert.ok(Math.abs(wide - high) <= 1, `at ${m}: ${wide} wide and ${high} high`);
      seen += 1;
    }
  }
  assert.ok(seen >= 15, `only ${seen} were looked at`);
  return `${seen} holes`;
});

/** The sky at `m` with every galaxy and grain that `gone` says taken away (as if by a hole, so that no copy is left either). */
function without(m, gone, change = {}) {
  const was = { ...M.GREAT_DARK };
  Object.assign(M.GREAT_DARK, change);
  const one = sky(e, N, m);
  const { cycle, rails } = one.state.cosmos;
  const raw = O.trueRails(rails);
  for (const [n, places, taken, by] of [[cycle.matter.n, [raw.matterX, raw.matterY], raw.matterIn, cycle.by], [cycle.goo.n, [raw.gooX, raw.gooY], raw.gooIn, cycle.gooBy]]) {
    for (let i = 0; i < n; i += 1) if (gone(places[0][i], places[1][i], raw)) [taken[i], by[i]] = [1, 0];
  }
  one.px.fill(0);
  // (Told it is a still picture, all its dust is counted again.)
  e.V.surveyEngine.render(one.state, one.values, one.px, e.palette, { ...one.env, still: true });
  Object.assign(M.GREAT_DARK, was);
  return one;
}
claim('NOTHING LAID ON: with no matter there no cell is lit', () => {
  // (The glow of a meal is matter too, and so is the record's dust: both left out.)
  for (const m of [40, 46, 47 + 28 / 60, 47.55, 47.8, 49, 50.2, 50.6, 50.7]) {
    const { px } = without(m, () => true, { glow: 0, grains: -1e6 });
    const lit = px.reduce((sum, p) => sum + (p !== 0 && luma(p) > luma(e.GROUND) + 1 ? 1 : 0), 0);
    assert.equal(lit, 0, `${lit} cells are lit at ${m.toFixed(2)} by nothing`);
  }
});
claim('BEHIND: what stands at a hole is not bent round it', () => {
  let looked = 0;
  // (From 44:00 on, when the holes are as wide as they will be.)
  for (const m of [44, 45, 46, 46.5]) {
    const { rim, cell } = at(m);
    const { darks } = rim();
    const { px } = without(m, () => false, { glow: 0, grains: -1e6 });
    for (const d of darks) {
      if (d.r < 6 || d.x < d.r * 2 || d.x > w - d.r * 2 || d.y < d.r * 2 || d.y > h - d.r * 2) continue;
      if (darks.some((o) => o !== d && Math.hypot(o.x - d.x, o.y - d.y) < o.r * 5.6 + d.r * 2)) continue;
      looked += 1;
      let lit = 0;
      // (From the inner image's outer side to the outer one's inner side: what stands within a disc of the middle would be seen there.)
      for (let a = 0; a < 360; a += 2) for (const far of [1.6, 1.75, 1.9]) {
        const p = px[cell(Math.floor(d.x + d.r * far * Math.cos((a * Math.PI) / 180)), Math.floor(d.y + d.r * far * Math.sin((a * Math.PI) / 180)))];
        if (p !== 0 && luma(p) > luma(e.GROUND) + 1) lit += 1;
      }
      assert.equal(lit, 0, `at ${m} a hole of ${d.r.toFixed(1)} cells has ${lit} lit places close round it`);
    }
  }
  assert.ok(looked >= 3, `only ${looked} holes stand by themselves`);
  return `${looked} holes by themselves`;
});
claim('RECORD: earlier is farther, heavier is more, and then gone', () => {
  const { cycle, rim } = at(47.8);
  const first = new Map();
  for (let m = 46.5; m < 51; m += 0.02) for (const mark of rim(m / 60).marks) {
    if (!first.has(mark.k)) first.set(mark.k, { half: mark.half, grains: mark.grains });
    assert.ok(mark.gone < 1, 'none past its time');
  }
  const list = [...first].map(([k, v]) => ({ k, born: cycle.holes[k].born, mass: cycle.holes[k].mass0 + cycle.feeds[k].length * cycle.unit, ...v }));
  assert.ok(list.length >= 20, `${list.length} records seen`);
  for (const [key, by, sign] of [['born', 'half', -1], ['mass', 'grains', 1]]) {
    const sorted = [...list].sort((a, b) => sign * (a[key] - b[key]));
    for (let k = 1; k < sorted.length; k += 1) assert.ok(sorted[k][by] >= sorted[k - 1][by] - 1e-9, `${by} goes by ${key}: hole ${sorted[k].k} after ${sorted[k - 1].k}`);
  }
  assert.equal(rim(0.85 - 1e-7).marks.length, 0, 'none left at 51:00');
  const of = (key) => `${Math.min(...list.map((v) => v[key])).toFixed(0)} to ${Math.max(...list.map((v) => v[key])).toFixed(0)}`;
  return `${list.length} holes, ${of('half')} cells each way, ${of('grains')} grains`;
});

/** Ranks, ties shared. */
const ranks = (list) => {
  const order = list.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const out = new Array(list.length);
  for (let a = 0; a < order.length; ) {
    let b = a;
    while (b < order.length && order[b][0] === order[a][0]) b += 1;
    for (let k = a; k < b; k += 1) out[order[k][1]] = (a + b - 1) / 2;
    a = b;
  }
  return out;
};
const alike = (a, b) => {
  const [x, y] = [ranks(a), ranks(b)];
  const mean = (l) => l.reduce((s, v) => s + v, 0) / l.length;
  const [mx, my] = [mean(x), mean(y)];
  let [xy, xx, yy] = [0, 0, 0];
  x.forEach((v, k) => {
    xy += (v - mx) * (y[k] - my);
    xx += (v - mx) ** 2;
    yy += (y[k] - my) ** 2;
  });
  return xy / Math.sqrt(xx * yy);
};
claim('FLARE: it goes by how much comes together, and is the brightest thing there', () => {
  const said = [];
  for (const m of [47 + 28 / 60, 47.8]) {
    const { px, band, cell, rim, ex, now } = at(m);
    // The same picture with no flare in it: what it adds is the difference.
    M.BAND_OUT.flare = 0;
    const plain = plainly(() => sky(e, N, m).px);
    M.BAND_OUT.flare = 1;
    const by = [];
    for (const g of band) {
      if (!(g.flare > 0.8 && g.s < 0.04 && g.x > 4 && g.x < w - 4 && g.y > 4 && g.y < h - 4)) continue;
      const here = cell(Math.floor(g.x), Math.floor(g.y));
      if (plain[here] === 0xff000000) continue;
      // How many stand near, softly out to 6 cells (counted here, another way than the picture does).
      let near = 0;
      for (const o of band) {
        const [dx, dy] = [Math.abs(o.x - g.x), Math.abs(o.y - g.y)];
        if (dx < 7 && dy < 7) near += (1 - dx / 7) * (1 - dy / 7);
      }
      by.push({ near, more: luma(px[here]) / luma(plain[here]), was: luma(plain[here]) });
    }
    // (One already as bright as the flare can't be made brighter: left out of the ranks.)
    const dim = by.filter((g) => g.was < 120);
    const like = alike(dim.map((g) => g.near), dim.map((g) => g.more * g.was));
    if (process.env.LOOK_SAY) console.log(m, dim.length, like.toFixed(3), alike(dim.map((g) => g.near), dim.map((g) => g.more)).toFixed(3));
    assert.ok(dim.length > 30 && like >= 0.8, `at ${m.toFixed(2)}: ${like.toFixed(2)} alike over ${dim.length}`);
    const alone = by.filter((g) => g.near < 1.02);
    for (const g of alone) assert.ok(g.more < 1.1, `at ${m.toFixed(2)}: one by itself is ${g.more.toFixed(2)} times as bright`);
    const { darks } = rim();
    const cells = [];
    for (let y = 0; y < h; y += 1) for (let x = Math.max(0, Math.ceil(ex) + 24); x < w; x += 1) {
      if (darks.some((d) => Math.hypot(x - d.x, y - d.y) < d.r + 6)) continue;
      cells.push([luma(px[cell(x, y)]), x]);
    }
    cells.sort((a, b) => b[0] - a[0]);
    const q = (x) => 1 - ((x - ex) / now.s) / now.wide;
    // (The band is narrower since 2026-12-25, 0.2 of the map's width where it was 0.32 then: as much smaller is the flare, and as many fewer cells are asked for; and more of the picture is the map as it was, whose single bright galaxies are among them.)
    const most = Math.round(200 * Math.min(1, now.wide / 0.322));
    const bright = cells.slice(0, most).filter(([, x]) => q(x) > -0.3 && q(x) < 0.32).length;
    if (process.env.LOOK_SAY) console.log(cells.slice(0, 200).map(([v, x]) => (q(x) > -0.3 && q(x) < 0.32 ? `${v.toFixed(0)}` : `[${v.toFixed(0)}]`)).join(' '));
    assert.ok(bright >= most * 0.7, `at ${m.toFixed(2)}: only ${bright} of the ${most} brightest cells are the flare's`);
    said.push(`${like.toFixed(2)} over ${dim.length}, ${alone.length} by themselves, ${bright} of the ${most} brightest`);
  }
  return said.join('; ');
});

claim('STEPS: gold, red, dull, fallen apart, one dot', () => {
  const said = [];
  for (const m of [47.8, 49.5]) {
    const { px, band, cell, ex, now, rim } = at(m);
    const { darks } = rim();
    const kinds = { gold: [], red: [], dull: [], pale: [] };
    const runs = [];
    for (let y = 0; y < h; y += 1) {
      let run = 0;
      for (let x = Math.max(0, Math.ceil(ex) + 14); x < w; x += 1) {
        const s = 1 - ((x - ex) / now.s) / now.wide;
        const clear = s > -0.3 && !darks.some((d) => Math.hypot(x - d.x, y - d.y) < d.r * 2.1 + 2);
        const [r, g, b] = clear ? rgb(px[cell(x, y)]) : [0, 0, 0];
        const kind = r > 200 && g > 120 && b < 0.6 * r ? 'gold' : r > 90 && g < 0.35 * r ? 'red' : r > 55 && r < 135 && g > 0.6 * r && g < 0.78 * r ? 'dull' : b > 150 && b > r && g > 150 ? 'pale' : '';
        if (kind !== '') kinds[kind].push(s);
        if (kind === 'dull') run += 1;
        else if (run > 0) {
          runs.push([s, run]);
          run = 0;
        }
      }
    }
    const middle = (list) => list.sort((a, b) => a - b)[Math.floor(list.length / 2)];
    const [gold, red, dull, pale] = ['gold', 'red', 'dull', 'pale'].map((k) => {
      assert.ok(kinds[k].length > 20, `at ${m}: ${k} is seen (${kinds[k].length} cells)`);
      return middle(kinds[k]);
    });
    assert.ok(gold < red && red < dull && dull < pale, `at ${m}: gold ${gold.toFixed(2)}, red ${red.toFixed(2)}, dull ${dull.toFixed(2)}, pale ${pale.toFixed(2)}`);
    const mean = (from, to) => {
      const l = runs.filter(([s]) => s >= from && s < to).map(([, n]) => n);
      return l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
    };
    const [strokes, specks] = [mean(0.46, 0.58), mean(0.7, 0.8)];
    assert.ok(strokes > 2 * specks && specks > 0 && specks < 2, `at ${m}: dull strokes ${strokes.toFixed(1)} long, specks ${specks.toFixed(1)}`);
    // (The band's last tenth is ten cells wide here: only the edge's own cells are left out.)
    const last = band.filter((g) => g.s > 0.86 && g.s < 1 && g.x > ex + 3 && g.x < w && g.y >= 0 && g.y < h && !darks.some((d) => Math.hypot(g.x - d.x, g.y - d.y) < d.r * 2.1 + 4));
    const there = last.filter((g) => rgb(px[cell(Math.floor(g.x), Math.floor(g.y))])[2] > 200).length;
    assert.ok(last.length > 10 && there >= last.length * 0.97, `at ${m}: ${there} of ${last.length} pale dots are at their own place`);
    said.push(`gold ${gold.toFixed(2)}, red ${red.toFixed(2)}, dull ${dull.toFixed(2)}, pale ${pale.toFixed(2)}; strokes ${strokes.toFixed(1)}, specks ${specks.toFixed(1)}; ${there} of ${last.length} dots`);
  }
  return said.join(' | ');
});

claim('NO CUT: something at every 5 seconds, then nothing', () => {
  const one = sky(e, N, 47.8);
  let least = Infinity;
  for (let s = 0; s <= 168; s += 5) {
    one.go(47.8 + s / 60);
    const there = M.bandSeen().filter((g) => g.x >= 0 && g.x < w && g.y >= 0 && g.y < h).length;
    assert.ok(there >= 20, `${there} galaxies left ${s} seconds after 47:48`);
    least = Math.min(least, there);
  }
  one.go(51.0001);
  assert.ok(one.px.every((p) => p === 0), 'nothing at 51:00');
  return `never fewer than ${least} galaxies`;
});

claim('POINT: pointed at and gone to where it is drawn', () => {
  const S = e.lib('cyclical/sim.ts');
  for (const m of [40, 46]) {
    // (Near a hole its light is bent and it is seen beside its place, as on the map of today: so with nothing bent.)
    const { state, env, px, values } = plainly(() => sky(e, N, m, { whole: false, w: 480, h: 270 }));
    const { cosmos } = state;
    let [seen, right] = [0, 0];
    for (let i = 0; i < cosmos.cycle.matter.n; i += 7) {
      if (cosmos.rails.matterIn[i] === 1) continue;
      const p = S.dotAt(cosmos, i, env);
      if (!(p.x >= 0 && p.x < 480 && p.y >= 0 && p.y < 270)) continue;
      const there = px[Math.floor(p.y) * 480 + Math.floor(p.x)];
      seen += 1;
      if (there !== 0) right += 1;
    }
    assert.ok(seen > 300 && right > seen * 0.98, `at ${m}: ${right} of ${seen} galaxies are where they are pointed at`);
    const hole = S.holesShown(cosmos, env).find((d) => d.x > 0 && d.x < 480 && d.y > 0 && d.y < 270);
    assert.match(String(e.V.surveyEngine.probe(state, hole.x, hole.y, values, env)), /BLACK HOLE/);
    // A click's glide, all the way: it ends with that galaxy in the middle of the screen.
    let dot = -1;
    for (let i = 0; dot < 0 && i < cosmos.cycle.matter.n; i += 1) {
      const p = S.dotAt(cosmos, i, env);
      if (cosmos.rails.matterIn[i] !== 1 && cosmos.cycle.swallow[i] > 0.8 && Math.abs(p.x - 330) < 60 && Math.abs(p.y - 100) < 60) dot = i;
    }
    assert.ok(dot >= 0, 'there is a galaxy to go to');
    cosmos.root.camTo = S.camForDot(cosmos, dot, 6, 240, 135, env);
    cosmos.root.cam = { ...cosmos.root.camTo };
    cosmos.root.roamed = true;
    const p = S.dotAt(cosmos, dot, env);
    assert.ok(Math.hypot(p.x - 240, p.y - 135) < 1, `gone to, it is at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}`);
    px.fill(0);
    plainly(() => e.V.surveyEngine.render(state, values, px, e.palette, env));
    let lit = 0;
    for (let y = 132; y < 139; y += 1) for (let x = 237; x < 244; x += 1) if (px[y * 480 + x] !== 0) lit += 1;
    assert.ok(lit > 0, 'and is drawn there');
  }
});
process.exit(failed > 0 ? 1 : 0);
