/**
 * THE DRAWING IN, the fates and the edge's look (docs/lanes/drawing-in-fates/BRIEF.md), by the site's own code. The law itself: check-omega-drawing-in.cjs.
 *   1. no galaxy stands or lights differently before it is taken: all 18,050 of 20 universes, against the same cycle with the law off;
 *   2. every hole ends as heavy as it ever did, and a cycle before DRAWN.from is the old one to the last number;
 *   3. MEDIUM, LOW and HIGH agree on every galaxy's date and on what takes it: its patch's;
 *   4. a hole's light, pull and words go by what falls into it alone; what the edge takes adds to its weight never before it joined;
 *   5. what the edge takes stands where the web has it to its date, and its hole's dots still fall;
 *   6. nothing dims before the turn; a galaxy goes to a quarter of its light at its date and is gone a moment after; the dust to none at it;
 *   7. a hole the edge has reached goes and is quiet; the heaviest and its twin stay till the last galaxy has gone, then go too; every hole is there again from ENDS.rise (check-omega-black-ending);
 *   8. every picture from 58:41 to the next opening is the old one, cell for cell, by three layers, and at 46:00 it is not;
 *   9. the edge is soft and no circle, at 42:00, 43:00 and 44:00 in three universes, along 72 lines: the light climbs from a tenth to nine tenths
 *      over at least 12 cells; the count of lit cells does over the nine together (three of them are 8 to 11: none is under 8); the rim's distance differs by a quarter of its mean;
 *  10. the words are true: no hole is named for what the edge takes, no crash mark, and you are put out over where your galaxy stood.
 * Broken on purpose at the end of every run (PLANTS): each must fail, at the claim named.
 *   node Temp/check-omega-drawn-fates.cjs [--only 8] [--no-plants]
 */
'use strict';
const { spawn } = require('node:child_process');
const { engine, random } = require('./THE-VIEW/load.cjs');

/** Each: the claim that must fail, the file, and the edit. */
const PLANTS = {
  'a galaxy lights late': [1, 'rails.ts', "rails = { ...rails, swallow: drawn.date.slice(),", "rails = { ...rails, ignite: rails.ignite.map((v) => v + 0.001), swallow: drawn.date.slice(),"],
  'one hole a hundredth heavier at POINT B': [2, 'rails.ts', 'cycle.holes[h].mass0 + counted * cycle.unit;\n  }\n  state.f = f;\n  state.t = t;\n  state.settled = t;', '(cycle.holes[h].mass0 + counted * cycle.unit) * (h === 3 && cycle.feeds !== cycle.takes ? 1.01 : 1);\n  }\n  state.f = f;\n  state.t = t;\n  state.settled = t;'],
  'the law in the cycles before it too': [2, 'drawing-in.ts', 'DRAWN.on && n >= DRAWN.from', 'DRAWN.on'],
  'a date read from the dot, not its patch': [3, 'rails.ts', '    swallow[i] = lives.swallow[patch];\n', '    swallow[i] = lives.swallow[patchAt(matter.qx[i] + 0.004, matter.qy[i])];\n'],
  "takes at the dot's own date": [4, 'rails.ts', '(joins < Infinity ? Math.max(date, joins) : date)', 'date'],
  'a hole feeds on what the edge takes': [4, 'rails.ts', 'joins, true);', 'joins, false);'],
  'what the edge takes falls into its hole': [5, 'rails.ts', 'const falls = cycle.by[i] === BY_HOLE;', 'const falls = true;'],
  'it dims before the turn': [6, 'rim-look.ts', 'Math.min(lead, date - WIDTH.turn)', 'lead'],
  'the dust goes at a stroke': [6, 'rim-look.ts', "cycle.gooBy[i] === BY_EDGE && f > WIDTH.turn ?", 'false ?'],
  'a joined hole stays on the map': [7, 'rim-look.ts', '  return f < goes[k] ? left', '  return f < 1 ? left'],
  'a joined hole still flares': [7, 'hole-look.ts', '|| f >= cycle.joins[k]) return QUIET_LOOK;', ') return QUIET_LOOK;'],
  'the twin goes': [7, 'rim-look.ts', 'discAcross(mass[h]) + discAcross(mass[heaviest]) ?', '-1 ?'],
  'the holes back late': [8, 'rim-look.ts', 'rise: 0.93,', 'rise: 0.9795,'],
  'a hole lighter in the crunch': [8, 'rails.ts', "  for (const list of lists) list.sort();", "  for (const list of lists) list.sort();\n  if (!fed && joins.some((v) => v < Infinity)) lists[lists.reduce((m, l, k) => (l.length > lists[m].length ? k : m), 0)].fill(9, 0);"],
  'a sharp rim': [9, 'rim-look.ts', "BAND = { lead: 0.06, /** THE ONE CENTRE's (`ending.ts`): what it takes comes to it, so it goes in little time. */ centre: 0.016, after: 0.005,", "BAND = { lead: 0.0001, /** THE ONE CENTRE's (`ending.ts`): what it takes comes to it, so it goes in little time. */ centre: 0.016, after: 0.00001,"],
  'a clean circle': [9, 'drawing-in.ts', 'REACH_OUT = { share: 1 }', 'REACH_OUT = { share: 0 }'],
  'a hole lit by what the edge takes': [4, 'hole-look.ts', '  const list = cycle.feeds[k];\n  const upTo', '  const list = cycle.takes[k];\n  const upTo'],
  'NEXT IN counts what the edge takes': [4, 'hole-look.ts', '  const list = cycle.feeds[k];\n  const at =', '  const list = cycle.takes[k];\n  const at ='],
  'a stream from what the edge takes': [4, 'stream-look.ts', 'if (cycle.by[i] !== BY_HOLE) continue;', ''],
  'the corner says its hole has it': [10, 'surroundings.ts', '(s.byEdge ? 4 : 3)', '3'],
  'the hover names a hole': [10, 'sim.ts', "by[patch] === BY_EDGE ? null : `KNOT", "by[patch] === 9 ? null : `KNOT"],
  'a crash mark on it': [10, 'web-crash-marks.ts', " || state.cycle.by[i] !== BY_HOLE) continue;", ") continue;"],
  'put out over a hole that has not got it': [10, 'dive.ts', "why === 'edge' && life?.edge ?", "why === 'turned' && life?.edge ?"],
};

function claims(e, only, say) {
  const lib = (name) => e.lib(`cyclical/${name}.ts`);
  const [D, R, L, C, S, H, B] = ['drawing-in', 'rails', 'rim-look', 'cycle', 'sim', 'hole-look', 'web-bend'].map(lib);
  const { WIDTH } = lib('cosmology');
  const wrong = [];
  const claim = (n, ok, what) => { if (!ok && !wrong.some((w) => w[0] === n)) wrong.push([n, what]); };
  const does = (n) => only === null || only === n;
  const set = (on, from = 0) => Object.assign(D.DRAWN, { on, from });
  const make = (on, n, detail = 'low', from = 0) => { set(on, from); return R.makeCycle(0, n, { detail }); };
  const alike = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const FROM = 420;

  if (does(1) || does(2)) for (let n = FROM; n < FROM + 20; n += 1) {
    const [was, now] = [make(false, n), make(true, n)];
    const [a, b] = [R.patchRailsOf(was), R.patchRailsOf(now)];
    claim(1, ['ignite', 'tau', 'owner'].every((k) => alike(a[k], b[k])), `cycle ${n}: a galaxy's life differs`);
    if (does(1)) for (const f of [0.3, 0.5, 0.62, 0.7, 0.78]) {
      const [x, y] = [R.patchesAt(was, a, f), R.patchesAt(now, b, f)];
      let seen = 0;
      for (let i = 0; i < a.n; i += 1) {
        // (In its last fall a galaxy goes in by its own date: until then it stands where it always did.)
        if (a.swallow[i] - f < R.FALL || b.swallow[i] - f < (b.by[i] ? 0 : R.FALL)) continue;
        seen += 1;
        claim(1, x.x[i] === y.x[i] && x.y[i] === y.y[i], `cycle ${n} at ${f}: galaxy ${i} moved`);
      }
      claim(1, seen > 50, `cycle ${n} at ${f}: only ${seen} looked at`);
    }
    for (const f of [0.85, 0.9]) claim(2, alike(R.stateAt(was, f).holeMass, R.stateAt(now, f).holeMass) && R.stateAt(now, f).matterIn.every((v) => v === 1) && R.stateAt(now, f).gooIn.every((v) => v === 1), `cycle ${n} at ${f}: the holes' weights`);
    claim(2, alike(R.patchesAt(was, a, 0.85).holeMass, R.patchesAt(now, b, 0.85).holeMass), `cycle ${n}: the weights by patches`);
  }
  if (does(2)) {
    const [was, before] = [make(false, FROM, 'high'), make(true, FROM, 'high', FROM + 1)];
    claim(2, ['ignite', 'tau', 'owner', 'swallow', 'gooOwner', 'gooSwallow', 'by', 'joins'].every((k) => alike(was[k], before[k])) && was.takes.every((l, k) => alike(l, before.takes[k])) && was.frictionMost === before.frictionMost, 'a cycle before DRAWN.from has changed');
    claim(2, !alike(was.swallow, make(true, FROM, 'high', FROM).swallow), 'DRAWN.from itself has not');
  }
  if (does(3)) for (const n of [FROM, 431]) {
    const high = R.patchRailsOf(make(true, n, 'high'));
    for (const detail of ['high', 'medium', 'low']) {
      const cycle = make(true, n, detail);
      const own = R.patchRailsOf(cycle);
      claim(3, alike(own.swallow, high.swallow) && alike(own.by, high.by), `cycle ${n}: ${detail}'s patches`);
      for (let i = 0; i < cycle.matter.n; i += 1) {
        const p = R.patchAt(cycle.matter.qx[i], cycle.matter.qy[i]);
        claim(3, cycle.swallow[i] === high.swallow[p] && cycle.by[i] === high.by[p], `cycle ${n}, ${detail}: dot ${i} is not its patch's`);
      }
      claim(3, alike(L.goesOf(cycle), L.goesOf(make(true, n, 'high'))), `cycle ${n}, ${detail}: which holes go`);
    }
  }
  if (does(4)) for (let n = FROM; n < FROM + 6; n += 1) {
    const c = make(true, n);
    const { heaviest } = D.drawnIn(c);
    let fed = 0;
    c.holes.forEach((_, k) => {
      const dates = [];
      const early = [];
      for (const [owner, date, by] of [[c.owner, c.swallow, c.by], [c.gooOwner, c.gooSwallow, c.gooBy]]) for (let i = 0; i < owner.length; i += 1) if (owner[i] === k) (by[i] === 0 ? dates : early).push(date[i]);
      fed += dates.length;
      claim(4, alike(Float32Array.from(dates).sort(), c.feeds[k]), `cycle ${n}, hole ${k}: what it feeds on`);
      claim(4, dates.every((d) => d <= c.joins[k]), `cycle ${n}, hole ${k}: fed after it joined`);
      const late = Float32Array.from([...dates, ...early.map((d) => (k === heaviest ? d : Math.max(d, c.joins[k])))]).sort();
      claim(4, alike(late, c.takes[k]), `cycle ${n}, hole ${k}: its weight comes at the wrong time`);
    });
    // What is seen of a hole, asked of the code that draws it, against a count of our own.
    c.holes.forEach((_, k) => {
      for (const t of [0.55, 0.61, 0.64, 0.68]) {
        const falls = [];
        for (const [owner, date, by] of [[c.owner, c.swallow, c.by], [c.gooOwner, c.gooSwallow, c.gooBy]]) for (let i = 0; i < owner.length; i += 1) if (owner[i] === k && by[i] === 0) falls.push(date[i]);
        const inside = t >= c.joins[k] ? 0 : falls.filter((d) => d <= t && d > t - H.WINDOW).length;
        const next = falls.filter((d) => d > t).reduce((least, d) => Math.min(least, d), Infinity) - t;
        claim(4, H.holeLookOf(c, k, t, t).taken === inside, `cycle ${n}, hole ${k} at ${t}: lit by ${H.holeLookOf(c, k, t, t).taken}, ${inside} fall in`);
        claim(4, Math.abs(B.pullOf(c, k, t, t) - (inside > 0 ? 1 - Math.exp(-inside / B.TAKES) : 0)) < 1e-9, `cycle ${n}, hole ${k} at ${t}: its pull`);
        claim(4, H.nextTakeIn(c, k, t) === next || Math.abs(H.nextTakeIn(c, k, t) - next) < 1e-6, `cycle ${n}, hole ${k} at ${t}: NEXT IN ${H.nextTakeIn(c, k, t)}, not ${next}`);
      }
    });
    const streamed = new Set();
    const rails = R.stateAt(c, 0.64);
    const { drawStreams } = lib('stream-look');
    drawStreams(new Uint32Array(600 * 300), 600, 300, { cycle: c, rails, s: 600, ox: 0, oy: 0, ws: 600, hs: 300, free: true, discOf: S.discOf, copiesOf: (v) => [v] }, (i) => { streamed.add(i); return 0xffffffff; }, 0xffffffff);
    claim(4, streamed.size > 5 && [...streamed].every((i) => c.by[i] === 0), `cycle ${n}: a stream into a hole from a galaxy the edge takes (${streamed.size} streams)`);
    claim(4, fed > 0 && fed < c.matter.n + c.goo.n, `cycle ${n}: ${fed} fall into holes`);
  }
  if (does(5)) for (const n of [FROM, 433]) {
    const c = make(true, n);
    let [edge, fell] = [0, 0];
    for (const f of [0.68, 0.72, 0.76]) {
      const st = R.stateAt(c, f);
      for (let i = 0; i < c.matter.n; i += 1) {
        const left = c.swallow[i] - f;
        if (left < -0.004 || left > R.FALL * 0.9) continue;
        const at = R.webPlaceAt(c, c.matter.qx[i], c.matter.qy[i], f - R.LAG);
        const off = D.apart(at.x, at.y, st.matterX[i], st.matterY[i]);
        if (c.by[i] === 1) {
          edge += 1;
          // (A hundredth of a cell of the whole map: the web's place is kept in fewer figures.)
          claim(5, off < 1.6e-5, `cycle ${n} at ${f}: galaxy ${i} is ${off} off the web`);
        } else if (left > 0 && off > 1e-3) fell += 1;
      }
    }
    claim(5, edge > 20 && fell > 5, `cycle ${n}: ${edge} by the edge, ${fell} falling`);
  }
  if (does(6)) for (const n of [FROM, 430]) {
    const c = make(true, n);
    const f0 = WIDTH.turn + 1e-6;
    const early = L.bandAt(c, f0);
    claim(6, L.bandAt(c, WIDTH.turn) === null && L.bandAt(c, C.STILL_FROM) === null, 'a band before the turn, or at POINT B');
    let looked = 0;
    for (let i = 0; i < c.matter.n; i += 1) {
      const going = (f) => L.goingOf(c, early, i, f);
      claim(6, L.goingOf(c, early, i, WIDTH.turn).light === 1, `cycle ${n}: galaxy ${i} dims by the turn`);
      if (c.by[i] === 0) { claim(6, going(c.swallow[i] - 1e-4).light === 1, `cycle ${n}: one a hole takes dims`); continue; }
      looked += 1;
      const [date, from] = [c.swallow[i], early.from[i]];
      claim(6, from >= WIDTH.turn - 1e-6 && going(from).light === 1, `cycle ${n}: galaxy ${i} dims from ${from}`);
      claim(6, Math.abs(going(date).light - 0.25) < 0.01 && Math.abs(going((from + date) / 2).light - 0.625) < 0.01, `cycle ${n}: galaxy ${i} at its date: ${going(date).light}`);
      claim(6, going(date + 0.0025).light < 0.14 && going(date + 0.0025).light > 0.1 && going(date + 0.00501).light === 0, `cycle ${n}: galaxy ${i} after its date`);
    }
    for (let i = 0; i < c.goo.n; i += 1) if (c.gooBy[i] === 1) {
      const [date, lead] = [c.gooSwallow[i], Math.min(0.06, c.gooSwallow[i] - WIDTH.turn)];
      claim(6, L.dustShown(c, i, WIDTH.turn) === 1 && L.dustShown(c, i, date) === 0 && Math.abs(L.dustShown(c, i, date - lead / 2) - 0.5) < 1e-3, `cycle ${n}: dust ${i}`);
    }
    claim(6, looked > 500, `${looked} by the edge`);
  }
  // (A cycle with a hole so near the heaviest that it is drawn with it. Gathering gently the holes stand elsewhere, so it is another cycle's.)
  const TWIN = R.gentleFrom(9) ? 431 : 9;
  if (does(7)) for (const n of [FROM, 430, TWIN]) {
    const c = make(true, n);
    const { heaviest, joins, coast } = D.drawnIn(c);
    const goes = L.goesOf(c);
    const st = R.stateAt(c, 0.7);
    let twins = 0;
    c.holes.forEach((_, k) => {
      const flares = [H.holeLookOf(c, k, joins[k] + 1e-4, joins[k] + 1e-4).state, B.pullOf(c, k, joins[k] + 1e-4, joins[k] + 1e-4), H.bubbleOf(c, k, joins[k] + 1e-4, joins[k] + 1e-4)];
      if (k !== heaviest) claim(7, flares[0] === 0 && flares[1] === 0 && flares[2] === null, `cycle ${n}: hole ${k} flares once it has joined`);
      if (k !== heaviest && goes[k] === Infinity) twins += 1;
      // The twin by the picture's own discs, at the end.
      const mass = R.stateAt(c, 0.85).holeMass;
      const near = D.apart(coast.x[k], coast.y[k], coast.x[heaviest], coast.y[heaviest]) - (S.discOf(mass[k], 1) + S.discOf(mass[heaviest], 1));
      if (Math.abs(near) > 1e-3) claim(7, (near < 0) === (goes[k] === Infinity), `cycle ${n}: hole ${k} is ${near} from being the heaviest one's twin`);
      const there = [joins[k] - 1e-4, joins[k] + 0.005, Math.min(0.85, joins[k] + 0.0101), 0.8521, 0.92, 0.93].map((f) => L.holeThere(c, f, k));
      if (goes[k] === Infinity) claim(7, [0.61, 0.7, 0.8, 0.845, 0.93].every((f) => L.holeThere(c, f, k) === 1) && [0.85, 0.9, 0.929].every((f) => L.holeThere(c, f, k) === 0), `cycle ${n}: hole ${k} goes`);
      else claim(7, there[0] === 1 && Math.abs(there[1] - 0.5) < 0.02 && there[2] < 0.05 && there[3] === 0 && there[4] === 0 && there[5] === 1, `cycle ${n}: hole ${k} is there: ${there}`);
      claim(7, k === heaviest || joins[k] > 0.69 || S.grownOf(c, 0.7, k) === (goes[k] === Infinity ? S.grownOf(c, 0.6, k) : 0), `cycle ${n}: hole ${k}'s disc at 42:00`);
    });
    void st;
    if (n === TWIN) claim(7, twins === 1, `cycle ${n} has ${twins} twins`);
  }
  const GROUND = e.lib('theme.ts').themeGround('signal', true);
  /** The web as the site draws it at share `f`, the whole of it, after a few steps. */
  const web = (on, n, f, w, h, { frames = 8, over = {}, cam = null } = {}) => {
    set(on);
    const values = e.values({ minutes: 60, detail: 'high', ...over });
    const env = { w, h, pointer: null, solids: [], random: random(7), ground: GROUND };
    e.clock.now = e.moment(n, f, 60) - (frames * 1000) / 60;
    const state = S.cyclicalEngine.init(env, values);
    const { root } = state;
    Object.assign(root, { cam: cam ?? { x: 0.5, y: 0.25, z: 1 / e.spreadAt(f), lift: 0 }, roamed: true });
    root.camTo = { ...root.cam };
    const px = new Uint32Array(w * h);
    for (let k = 0; k < frames; k += 1) {
      e.clock.now += 1000 / 60;
      S.cyclicalEngine.step(state, values, env);
      px.fill(0);
      S.cyclicalEngine.render(state, values, px, e.palette, env);
    }
    return { px, state, env };
  };
  if (does(8)) {
    const { SEEING } = e.lib('seeing/layers.ts');
    let pictures = 0;
    for (const layer of ['off', 'heat', 'weight']) for (const m of layer === 'off' ? [46, 58.7, 58.9, 59.2, 59.5, 59.7, 59.9, 60.4, 63] : [58.7, 59, 59.5]) {
      SEEING.layer = layer;
      const [n, f] = m >= 60 ? [FROM + 1, (m - 60) / 60] : [FROM, m / 60];
      const [a, b] = [web(false, n, f, 300, 160), web(true, n, f, 300, 160)];
      const same = alike(a.px, b.px);
      pictures += 1;
      if (m === 46) claim(8, !same, 'at 46:00 nothing has changed: these pictures prove nothing');
      else claim(8, same && a.px.some((p) => p !== 0 && p !== GROUND), `${layer} at ${m} minutes: ${a.px.reduce((k, p, i) => k + (p !== b.px[i] ? 1 : 0), 0)} cells differ`);
    }
    SEEING.layer = 'off';
    say(`${pictures} pairs of pictures`);
  }
  if (does(9)) {
    const luma = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
    const [w, h, IN, OUT] = [600, 300, 30, 60];
    const counts = [];
    const lights = [];
    for (const n of [420, 430, 436]) for (const m of [42, 43, 44]) {
      const { px, state } = web(true, n, m / 60, w, h);
      const near = (v, span) => v - span * Math.round(v / span);
      const rings = lib('one-hole-map').LAST.shown.flatMap(({ discs }) => discs.map((disc) => [disc.x, disc.y, disc.r * 4 + 4]));
      const { coast, heaviest } = D.drawnIn(state.cycle);
      const [hx, hy] = [coast.x[heaviest], coast.y[heaviest]];
      const [lit, light, all] = [0, 1, 2].map(() => new Float64Array(IN + OUT));
      const rims = [];
      for (let a = 0; a < 72; a += 1) {
        const [c, s] = [Math.cos((a / 36) * Math.PI), Math.sin((a / 36) * Math.PI)];
        const most = Math.min(w / 2 / Math.max(1e-9, Math.abs(c)), h / 2 / Math.max(1e-9, Math.abs(s)));
        const dark = (d) => D.insideAt(coast, hx + (d * c) / w, hy + (d * s) / w, m / 60);
        let rim = 0;
        while (rim < most && dark(rim)) rim += 1;
        if (rim >= most) continue;
        rims.push(rim);
        // Five cells across each line, from inside the rim to well outside it, or to where another arm of the dark begins.
        for (let o = -IN; o < OUT; o += 1) {
          const d = rim + o;
          if (d < 12 || d > most) continue;
          if (o >= 0 && dark(d)) break;
          for (let q = -2; q <= 2; q += 1) {
            const [cx, cy] = [((Math.floor(hx * w + d * c - q * s) % w) + w) % w, ((Math.floor(hy * w + d * s + q * c) % h) + h) % h];
            // (Nor the ring of a hole beside it, ONE BLACK HOLE, 1 January 2027: that is no light of the web's.)
            if (rings.some(([x, y, r]) => Math.hypot(near(cx + 0.5 - x, w), near(cy + 0.5 - y, h)) < r)) continue;
            const p = px[cy * w + cx];
            all[o + IN] += 1;
            if (p !== 0 && p !== GROUND) { lit[o + IN] += 1; light[o + IN] += luma(p); }
          }
        }
      }
      const climb = (of) => {
        const p = Array.from(of, (_, i) => { let [x, y] = [0, 0]; for (let j = Math.max(0, i - 3); j <= Math.min(of.length - 1, i + 3); j += 1) { x += of[j]; y += all[j]; } return y > 0 ? x / y : 0; });
        const full = p.slice(-20).reduce((x, y) => x + y) / 20;
        return p.findIndex((v) => v >= 0.9 * full) - p.findIndex((v) => v >= 0.1 * full);
      };
      const mean = rims.reduce((x, y) => x + y) / rims.length;
      const uneven = (Math.max(...rims) - Math.min(...rims)) / mean;
      counts.push(climb(lit));
      lights.push(climb(light));
      claim(9, lights.at(-1) >= 12, `cycle ${n} at ${m}:00: the light climbs over ${lights.at(-1)} cells`);
      // (The count goes by which specks happen to be lit: 436 at 42:00 has 7, 8 or 9 as the web's grid is a hundredth wider or narrower, measured on nine grids, 2 January 2027; the light there has 29 to 31 on all. So it is asked of a cycle's three moments together. A sharp rim has 4 to 7 at every moment.)
      if (m === 44) { const three = counts.slice(-3).reduce((x, y) => x + y) / 3; claim(9, three >= 8, `cycle ${n}: the count of lit cells climbs over ${three.toFixed(1)}, its three moments together`); }
      claim(9, uneven >= 0.25, `cycle ${n} at ${m}:00: the rim differs by ${uneven.toFixed(2)} of its mean`);
    }
    const mean = counts.reduce((x, y) => x + y) / counts.length;
    claim(9, mean >= 12, `the count of lit cells climbs over ${mean.toFixed(1)}`);
    say(`the light climbs over ${lights.join(', ')} cells; the count of lit ones over ${counts.join(', ')}`);
  }
  if (does(10)) {
    const f = 0.69;
    const { state, env } = web(true, FROM, f, 300, 160, { cam: { x: 0.6, y: 0.3, z: 6, lift: 0 } });
    const { cycle } = state;
    const [N, names] = [cycle.matter.n, { edge: 0, hole: 0 }];
    for (let i = 0; i < N && Math.min(names.edge, names.hole) < 12; i += 1) {
      if (!(cycle.swallow[i] > f + 0.002)) continue;
      const kind = cycle.by[i] === 1 ? 'edge' : 'hole';
      if (names[kind] >= 12) continue;
      names[kind] += 1;
      const line = S.galaxyLine(state, i);
      claim(10, kind === 'edge' ? /TAKEN AT MINUTE \d+/.test(line) && !line.includes("'S HOLE") && !line.includes('ITS HOLE') : /TAKEN BY KNOT \d+'S HOLE AT MINUTE \d+/.test(line), `${kind}: ${line}`);
    }
    claim(10, names.edge === 12 && names.hole === 12, `looked at ${JSON.stringify(names)}`);
    // The corner's words, of galaxies taken and to be taken.
    const { surroundingsOf, placeCode } = lib('surroundings');
    const { placeWords } = lib('readout');
    const patches = R.patchRailsOf(cycle);
    const { joins } = D.drawnIn(cycle);
    let [gone, pulled] = [0, 0];
    for (let i = 0; i < patches.n && gone + pulled < 300; i += 23) {
      const here = surroundingsOf(cycle, f, i);
      const edge = patches.by[i] === 1;
      if (here.gone) { gone += 1; claim(10, placeWords(placeCode(here), here.count) === (edge ? 'TAKEN' : 'TAKEN BY ITS HOLE'), `galaxy ${i}: ${placeWords(placeCode(here), here.count)}`); }
      else if (here.pull !== null && /hole/.test(here.pull.from)) { pulled += 1; claim(10, !(edge && here.pull.from === 'own-hole') && !(joins[here.pull.index] <= f - 0.0025), `galaxy ${i} is pulled by ${here.pull.from} ${here.pull.index}`); }
    }
    claim(10, gone > 20 && pulled > 20, `${gone} gone and ${pulled} pulled were looked at`);
    const { webMarksOf } = lib('web-crash-marks');
    let marks = 0;
    for (const x of [0.1, 0.3, 0.5, 0.7, 0.9]) for (const y of [0.1, 0.3]) {
      state.root.cam = state.root.camTo = { x, y, z: 3.2, lift: 0 };
      for (const m of webMarksOf(state, env, 60)) { marks += 1; claim(10, cycle.by[m.dot] === 0 && m.knot !== '', `a crash mark on galaxy ${m.dot}, which no hole takes`); }
    }
    claim(10, marks > 0, 'no crash marks at all');
    // Inside one the edge takes: dark, then out over where it stood.
    const { O, E } = e;
    void E;
    const values = e.values({ minutes: 10, detail: 'high' });
    const places = lib('places').placesOf(cycle);
    const dot = cycle.swallow.findIndex((v, i) => cycle.by[i] === 1 && v > 0.7 && v < 0.75 && cycle.ignite[i] < 0.4 && places.kind[lib('places').patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i])] === 1);
    const inside = { ...env, w: 200, h: 112 };
    e.clock.now = e.moment(FROM, cycle.swallow[dot] - 0.004, 10);
    const om = O.omegaEngine.init(inside, values);
    const step = (k) => { for (let j = 0; j < k; j += 1) { e.clock.now += 1000 / 60; O.omegaEngine.step(om, values, inside); } };
    O.omegaEngine.step(om, values, inside);
    O.dive(om, dot, values, inside);
    for (let k = 0; k < 140 && om.rung !== 'galaxy'; k += 1) step(1);
    claim(10, om.rung === 'galaxy' && O.goneNow(om, values) === null, 'never got in');
    e.clock.now = e.moment(FROM, cycle.swallow[dot] + 1e-5, 10);
    claim(10, O.goneNow(om, values) === 'edge', `why: ${O.goneNow(om, values)}`);
    step(200);
    const cam = om.cosmos.root.cam;
    const at = R.webPlaceAt(cycle, cycle.matter.qx[dot], cycle.matter.qy[dot], cycle.swallow[dot] - R.LAG);
    const off = D.apart(cam.x, cam.y, at.x, at.y) * 200 * cam.z;
    claim(10, om.rung === 'cosmos' && off < 4, `put out ${off.toFixed(1)} cells from where it stood, on the ${om.rung}`);
  }
  return wrong;
}

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const run = (args) => new Promise((done) => {
  const child = spawn(process.execPath, [__filename, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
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
    const wrong = claims(e, plant?.[0] ?? only, (line) => console.log(line));
    if (plant !== undefined && found === 0) throw new Error('the plant was never loaded');
    for (const [n, what] of wrong) console.log(`FAILED ${n}: ${what}`);
    process.exit(wrong.length > 0 ? 3 : 0);
  }
  let bad = 0;
  // Every claim and every break in a process of its own, four at a time.
  const jobs = Array.from({ length: 10 }, (_, k) => [`claim ${k + 1}`, ['--only', String(k + 1)], 0]);
  if (!process.argv.includes('--no-plants')) for (const name of Object.keys(PLANTS)) jobs.push([name, ['--plant', name], 3]);
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let job = jobs.shift(); job !== undefined; job = jobs.shift()) {
      const [name, args, want] = job;
      const { code, said } = await run(args);
      const ok = code === want;
      if (!ok) bad += 1;
      console.log(`${want === 0 ? (ok ? 'ok' : 'FAILED') : ok ? 'caught' : 'NOT CAUGHT'}: ${name}${said.trim() ? `: ${said.trim().split('\n').slice(0, ok ? 2 : 12).join(' | ').slice(0, ok ? 260 : 1500)}` : ''}`);
    }
  }));
  if (bad > 0) process.exit(1);
  console.log(`ok: 10 claims, ${Object.keys(PLANTS).length} breaks caught`);
}
main().catch((err) => { console.error(err); process.exit(1); });
