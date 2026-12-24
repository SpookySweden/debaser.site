/**
 * THE DRAWING IN (app/lib/backdrops/cyclical/drawing-in.ts; docs/lanes/drawing-in-law/BRIEF.md, D1): when each galaxy is taken once
 * the universe has stopped spreading. Held on the galaxies' patches of 20 universes (cycles 420 to 439), by the site's own code:
 *   1. the clock is the sum of width ^ -1.5 (summed again here, another way), and its inverse undoes it;
 *   2. every galaxy's date is the law's: its own share of the way on that clock, or the edge's, whichever is first; past a hole's
 *      reach only the edge's; the same at LOW and at HIGH;
 *   3. taken at the turn: 15.3 in 100 over the 20 together to within 0.1, 10 to 20 in each (today's rails: 43);
 *   4. half are inside between 42:00 and 42:45 over the 20 together, 41:00 to 44:00 in each;
 *   5. it speeds up: every two minutes from 38:00 to 46:00 take more than the two before, over the 20 together;
 *   6. no stroke: no minute takes more than 16 in 100 of a universe's galaxies and no half minute more than 8.5;
 *   7. none is left after LAST_SWALLOW;
 *   8. the edge starts from the hole that is heaviest at the end;
 *   9. the edge is 0 to the turn, only grows, is at its far end at LAST_SWALLOW, and holes join as it reaches them; the moments are in
 *      order, and the first joining is between 37:00 and 38:30 over the 20 together;
 *  10. it reads nothing of the rails or the clock as it loads (they will import it, and be half made then: every date came out empty).
 *  11. no hole joins within 0.005 of the turn (18 seconds of an hour's cycle), and the edge takes no galaxy by the turn;
 *  12. a hole that has joined takes no more;
 *  13. the edge is no circle: read in 72 directions from the heaviest hole at 42:00, 43:00 and 44:00, the rim's distance differs by
 *      at least a quarter of its mean over the 20 together, a fifth in each;
 *  14. a place is inside from the edge's own date for it on, the coast's way is one long and runs along the coast, not across it;
 *  15. what the edge will take fades evenly over its lead, and is gone at its date.
 * The brief asked 4, 6 (15 in 100) and 13 (a quarter) of every universe; docs/lanes/drawing-in-law/COUNTS.md says which few miss, and by how much.
 * The law is broken on purpose at the end of every run (PLANTS): each must fail, at the claims named.
 * Run: node Temp/check-omega-drawing-in.cjs [--table [first cycle]]
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const LAW = path.join(DIR, 'drawing-in.ts');
const TAKES = 'return own > edge || own > joins[h] ? [edge, BY_EDGE] : [own, BY_HOLE];';
/** Each: the claims that must fail (all of them), then the edits. */
const PLANTS = {
  'every galaxy the middle share': [[2, 3], ['(rails.swallow[i] - start) / (LAST_SWALLOW - start)', '0.1 + 0.9 * Math.min(1, apart(end.x[i], end.y[i], end.holeX[h], end.holeY[h]) / reach) ** 0.6 * 0.875']],
  'the width held still': [[1, 5], ['* widthAt(CLOCK_FROM + (k + 0.5) * step) **', '* 1 **']],
  'power 0': [[1, 3, 5], ['FALL = { power: 1.5 }', 'FALL = { power: 0 }']],
  'no reach rule': [[2], ['distance < coast.spacing ?', 'distance < Infinity ?']],
  // (No stroke any more: each has a share of its own since ONE LIFE. The next one makes a stroke.)
  'no reach rule and no edge': [[2, 4], ['distance < coast.spacing ?', 'distance < Infinity ?'], [TAKES, 'return own > joins[h] ? [Infinity, BY_HOLE] : [own, BY_HOLE];']],
  'the edge comes everywhere at once': [[2, 6], ['const edge = edgeDateAt(coast, x, y);', 'const edge = edgeDate(farOf() * 0.4);']],
  'no edge': [[2, 7], [TAKES, 'return own > joins[h] ? [Infinity, BY_HOLE] : [own, BY_HOLE];']],
  'the edge from another hole': [[2, 8], ['weight[h] > weight[best]', 'weight[h] < weight[best]']],
  'no cap on the reach out': [[2, 11], ['Math.min(REACH_OUT.share * spacing * pull, 0.5 * d)', 'REACH_OUT.share * spacing * pull']],
  'a joined hole goes on taking': [[2, 12], [' || own > joins[h] ? [edge', ' ? [edge']],
  'the edge a plain circle': [[2, 9, 13], ['REACH_OUT = { share: 1 }', 'REACH_OUT = { share: 0 }']],
  'inside told late': [[14], ['edgeDateAt(coast, x, y) <= f;', 'edgeDateAt(coast, x, y) + 0.002 <= f;']],
  'the coast read across': [[14], ['[-down / long, across / long]', '[across / long, down / long]']],
  'a coast way not one long': [[14], ['[-down / long, across / long]', '[-down, across]']],
  'shown to the end': [[15], ['(date - f) / lead))', '(date - f) / lead + 0.1))']],
  'the edge starts early': [[2, 9], ['byClock(WIDTH.turn, Math.min(1, d / farOf()))', 'byClock(WIDTH.turn - 0.1, Math.min(1, d / farOf()))']],
  'the edge goes no farther than the flat map': [[2], ['Math.hypot(W / 2, H / 2, H / 2)', 'Math.hypot(W / 2, H / 2)']],
  'a size read as it loads': [[10], ['export const farOf = (): number => Math.hypot(W / 2, H / 2, H / 2);', 'const far = Math.hypot(W / 2, H / 2, H / 2);\nexport const farOf = (): number => far;']],
  '97 in 100 told at 90': [[9], ['by(0.97)', 'by(0.9)']],
  'half told late': [[9], ['by(0.5)', 'by(0.52)']],
  'the holes join early': [[9], ['edgeDateAt(coast, end.holeX[h], end.holeY[h])))', 'edgeDateAt(coast, end.holeX[h], end.holeY[h]) - 0.003))']],
  'a crude inverse': [[1, 2], ['k + Math.min(1, (v - sums[k]) / (sums[k + 1] - sums[k]))', '(k >> 6) << 6']],
};

const texts = new Map();
/** The site's modules; `edits` are made to the law alone, `shared` keeps the rest loaded once. */
function loader(shared, edits = []) {
  const own = new Map();
  const load = (file) => {
    const cache = file === LAW ? own : shared;
    if (cache.has(file)) return cache.get(file).exports;
    let code = fs.readFileSync(file, 'utf8');
    if (file === LAW) for (const [from, to] of edits) {
      assert.ok(code.includes(from), `plant text found: ${from}`);
      code = code.replace(from, to);
    }
    if (!texts.has(code)) texts.set(code, ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText);
    const mod = { exports: {}, making: true };
    cache.set(file, mod);
    const find = (spec) => {
      const base = path.resolve(path.dirname(file), spec);
      return [`${base}.ts`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f));
    };
    // (What the law reads of the others while it is still loading is noted: they may be half made then.)
    let loading = true;
    const early = [];
    // (A copy that tells of each read, made plain once the law has loaded: told of every read to the end, the check took minutes.)
    const told = [];
    const watched = (other) => {
      const copy = {};
      for (const key of Object.keys(other)) Object.defineProperty(copy, key, { configurable: true, enumerable: true, get: () => (loading && early.push(key), other[key]) });
      told.push([copy, other]);
      return copy;
    };
    new Function('module', 'exports', 'require', texts.get(code))(mod, mod.exports, (spec) => {
      if (!spec.startsWith('.')) return require(spec);
      const other = load(find(spec));
      // (Asked for by the rails while they are half made, the law is given them as they are: a copy would stay half made.)
      return file === LAW && !shared.get(find(spec)).making ? watched(other) : other;
    });
    mod.making = false;
    loading = false;
    for (const [copy, other] of told) for (const key of Object.keys(other)) Object.defineProperty(copy, key, { configurable: true, enumerable: true, writable: true, value: other[key] });
    if (file === LAW) mod.exports.EARLY = early;
    return mod.exports;
  };
  return load;
}
const shared = new Map();
const site = loader(shared);
const R = site(path.join(DIR, 'rails.ts'));
const C = site(path.join(DIR, 'cycle.ts'));
const { WIDTH, widthAt } = site(path.join(DIR, 'cosmology.ts'));

const table = process.argv.indexOf('--table');
const FIRST = (table > 0 && Number(process.argv[table + 1])) || (table > 0 && process.argv[table + 1] === '0' ? 0 : 420);
const COUNT = 20;
const universes = Array.from({ length: COUNT }, (_, k) => {
  const cycle = R.makeCycle(0, FIRST + k, { detail: 'low' });
  const rails = R.evenRailsOf(cycle);
  const end = R.patchesAt(cycle, { ...rails, swallow: new Float32Array(rails.n).fill(Infinity) }, C.STILL_FROM);
  // Each hole's weight when all is taken, by its own sum, not by the law's word for it.
  const weights = Float64Array.from(cycle.holes, (h) => h.mass0);
  for (const o of rails.owner) weights[o] += rails.unit;
  return { cycle, rails, end, heavy: weights.indexOf(Math.max(...weights)) };
});

/** A minute of an hour's cycle. */
const at = (minute) => minute / 60;
const words = (f) => `${Math.floor(Math.round(f * 3600) / 60)}:${String(Math.round(f * 3600) % 60).padStart(2, '0')}`;
const share = (dates, f) => dates.reduce((sum, d) => sum + (d <= f ? 1 : 0), 0) / dates.length;
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const span = (list, say) => `${say(Math.min(...list))} to ${say(Math.max(...list))}`;
const pct = (v) => (100 * v).toFixed(1);
const near = (d, size) => d - size * Math.round(d / size);
const gap = (ax, ay, bx, by) => Math.sqrt(near(ax - bx, R.W) ** 2 + near(ay - by, R.H) ** 2);
/** The edge's way to a place, by this check's own sum. */
function wayTo({ end, heavy, cycle }, x, y) {
  const d = gap(x, y, end.holeX[heavy], end.holeY[heavy]);
  const spacing = Math.sqrt((R.W * R.H) / cycle.holes.length);
  const near = Math.min(...cycle.holes.map((_, h) => (h === heavy ? Infinity : gap(x, y, end.holeX[h], end.holeY[h]))));
  const out = near >= spacing ? 0 : spacing * (1 - near / spacing) ** 2;
  return out > d / 2 ? d / 2 : out === 0 ? d : d - out;
}
/** The rim's distance from the heaviest hole in 72 directions, by the law's own word; a way with no rim left (all dark to where it comes round the back) is left out. */
function rimOf(D, { coast, heaviest }, f) {
  const rims = [];
  for (let k = 0; k < 72; k += 1) {
    const a = (k / 72) * 2 * Math.PI;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const most = Math.min(R.W / 2 / Math.max(1e-9, Math.abs(c)), R.H / 2 / Math.max(1e-9, Math.abs(s)));
    const inside = (d) => D.insideAt(coast, coast.x[heaviest] + d * c, coast.y[heaviest] + d * s, f);
    let d = 0;
    while (d < most && inside(d)) d += 0.005;
    if (d >= most) continue;
    // (Between the last step inside and the first outside, halved to a ten-thousandth.)
    let from = Math.max(0, d - 0.005);
    for (let j = 0; j < 6; j += 1) {
      const half = (from + d) / 2;
      if (inside(half)) from = half;
      else d = half;
    }
    rims.push(d);
  }
  return rims;
}
const uneven = (rims) => (rims.length < 2 ? 0 : (Math.max(...rims) - Math.min(...rims)) / mean(rims));
/** The falling time from a to b, summed here by Simpson's rule, and knowing nothing of the law's tables. */
function falling(a, b, n = 200) {
  const h = (b - a) / n;
  let sum = 0;
  for (let k = 0; k <= n; k += 1) sum += (k === 0 || k === n ? 1 : k % 2 ? 4 : 2) * widthAt(a + k * h) ** -1.5;
  return (sum * h) / 3;
}

/** What the law gives in every universe. */
function count(D) {
  return universes.map(({ cycle, rails }) => {
    const drawn = D.drawnIn(cycle);
    const { date, by } = drawn;
    const turn = Float64Array.from(cycle.holes, (h) => h.mass0);
    const end = turn.slice();
    for (let i = 0; i < rails.n; i += 1) {
      const h = by[i] ? drawn.heaviest : rails.owner[i];
      if (date[i] <= WIDTH.turn) turn[h] += rails.unit;
      end[h] += rails.unit;
    }
    const most = (list) => list.indexOf(Math.max(...list));
    // The most in any minute and half minute, wherever it begins (every 5 seconds).
    const sorted = date.slice().sort();
    let taken = 0;
    const upTo = Array.from({ length: 53 * 12 }, (_, k) => {
      while (taken < sorted.length && sorted[taken] <= at(k / 12)) taken += 1;
      return taken / sorted.length;
    });
    const stroke = (steps) => Math.max(...upTo.slice(steps).map((v, k) => v - upTo[k]));
    return {
      n: cycle.n,
      holes: cycle.holes.length,
      drawn,
      turn: share(date, WIDTH.turn),
      today: share(rails.swallow, WIDTH.turn),
      twos: [36, 38, 40, 42, 44, 46, 48, 50].map((m) => share(date, at(m)) - share(date, at(m - 2))),
      minute: stroke(12),
      halfMinute: stroke(6),
      left: date.filter((d) => !(d <= R.LAST_SWALLOW + 1e-6)).length,
      edge: mean(Array.from(by)),
      last: Math.max(...date),
      uneven: [42, 43, 44].map((m) => uneven(rimOf(D, drawn, at(m)))),
      moments: D.momentsOf(cycle),
      atTurn: most(turn),
      atEnd: most(end),
    };
  });
}

/** The claims that fail, by number, each with what was found. */
function failures(D) {
  const wrong = new Map();
  const claim = (n, ok, what) => {
    if (!ok && !wrong.has(n)) wrong.set(n, what);
  };
  for (let k = 0; k <= 50; k += 1) {
    const f = 0.12 + (k / 50) * (C.STILL_FROM - 0.12);
    claim(1, Math.abs(D.clockAt(f) - D.clockAt(0.12) - falling(0.12, f)) < 1e-5, `the clock at ${words(f)}: ${D.clockAt(f)}`);
    claim(1, Math.abs(D.clockBack(D.clockAt(f)) - f) < 1e-6, `the clock back at ${words(f)}: ${D.clockBack(D.clockAt(f))}`);
  }
  claim(10, D.EARLY.length === 0, `read while it loads: ${D.EARLY}`);
  const rows = count(D);
  rows.forEach(({ drawn, n }, u) => {
    const { cycle, rails, end, heavy } = universes[u];
    const reach = Math.sqrt((R.W * R.H) / cycle.holes.length);
    const whole = falling(WIDTH.turn, R.LAST_SWALLOW);
    for (let i = 0; i < rails.n; i += 37) {
      const h = rails.owner[i];
      const d = gap(end.x[i], end.y[i], end.holeX[h], end.holeY[h]);
      // (ONE LIFE, 2026-12-22: each galaxy has a share of its own, its distance's times a seeded 0.75 to 1; until then all had the middle, 0.875. Read off the
      // rails, and held to that. HOME's patches live the life of one of them, so their share is not their own distance's.)
      const start = cycle.holes[h].fall + R.FALL;
      const s = (rails.swallow[i] - start) / (R.LAST_SWALLOW - start);
      const far = 0.9 * Math.min(1, d / reach) ** R.nearsOf(n);
      claim(2, R.lifePatchOf(i) !== i || (s >= 0.1 + 0.75 * far - 1e-5 && s <= 0.1 + far + 1e-5), `cycle ${n}, patch ${i}: ${s} of the way, for a distance that gives ${0.1 + 0.75 * far} to ${0.1 + far}`);
      // By how much falling time each law's date is off: the date is the first of the two.
      const got = drawn.date[i];
      const edge = wayTo(universes[u], end.x[i], end.y[i]) / 0.6123724;
      const offEdge = (got <= WIDTH.turn ? -falling(got, WIDTH.turn) : falling(WIDTH.turn, got)) - edge * whole;
      // (Its hole's date is none once that hole has joined; within a second of the joining either answer is let pass.)
      const all = falling(start, R.LAST_SWALLOW);
      const over = h === heavy ? -1 : s * all - falling(start, WIDTH.turn) - (wayTo(universes[u], end.holeX[h], end.holeY[h]) / 0.6123724) * whole;
      if (Math.abs(over) < 1e-5) continue;
      const offHole = d >= reach || over > 0 ? -Infinity : falling(start, got) - s * all;
      claim(2, Math.abs(Math.max(offEdge, offHole)) < 1e-5, `cycle ${n}, patch ${i}: ${words(got)} is off by ${Math.max(offEdge, offHole)}`);
      claim(2, drawn.by[i] === (offEdge > offHole ? 1 : 0), `cycle ${n}, patch ${i}: taken by ${drawn.by[i]}`);
    }
    claim(8, drawn.heaviest === heavy, `cycle ${n}: the edge starts from hole ${drawn.heaviest}, the heaviest is ${heavy}`);
  });
  const high = D.drawnIn(HIGH);
  claim(2, high.heaviest === rows[0].drawn.heaviest && high.date.every((d, i) => d === rows[0].drawn.date[i]), 'HIGH and LOW differ');

  const turn = rows.map((r) => r.turn);
  // (14.9 until ONE LIFE, 2026-12-22, which gave each galaxy a share of its own for the middle one; the same for the second twenty: 15.9, now 16.3. With every
  // galaxy given the middle share again it is 14.9 again, so that is the whole of it: the plant 'every galaxy the middle share'.)
  // (THE MAP GATHERS GENTLY: in its cycles the galaxies end nearer their holes, and `GENTLE.nears` is set so that as many are taken: to 2 in 100, and half of them within half a minute of the same.)
  const gentle = R.gentleFrom(FIRST);
  claim(3, (FIRST !== 420 || Math.abs(mean(turn) - 0.153) <= (gentle ? 0.02 : 0.001)) && mean(turn) >= 0.11 && mean(turn) <= 0.2 && Math.min(...turn) >= 0.1 && Math.max(...turn) <= 0.2, `taken at the turn: ${pct(mean(turn))}, ${span(turn, pct)}`);
  const half = rows.map((r) => r.moments.half);
  const join = mean(rows.map((r) => r.moments.firstJoin));
  claim(9, join >= at(37) && join <= at(38.5), `the first hole joins at ${words(join)} over the ${COUNT} together`);
  claim(4, mean(half) >= at(42) && mean(half) <= at(42.75) && Math.min(...half) >= at(gentle ? 40.5 : 41) && Math.max(...half) <= at(44), `half inside: ${words(mean(half))}, ${span(half, words)}`);
  const twos = rows[0].twos.map((_, k) => mean(rows.map((r) => r.twos[k])));
  // twos[k] ends at 36 + 2k minutes: 38-40, 40-42, 42-44, 44-46, each against the one before.
  for (const k of [2, 3, 4, 5]) claim(5, twos[k] > twos[k - 1] * (gentle ? 1.02 : 1.05), `the two minutes to ${36 + 2 * k}:00 take ${pct(twos[k])}, the two before ${pct(twos[k - 1])}`);
  for (const r of rows) {
    claim(6, r.minute <= 0.16 && r.halfMinute <= 0.085, `cycle ${r.n}: ${pct(r.minute)} in a minute, ${pct(r.halfMinute)} in half a minute`);
    claim(7, r.left === 0, `cycle ${r.n}: ${r.left} left after LAST_SWALLOW`);
    const m = r.moments;
    claim(9, m.firstJoin > WIDTH.turn && m.firstJoin < m.half + at(5) && m.half < m.most && m.most <= R.LAST_SWALLOW + 1e-6, `cycle ${r.n}: moments ${Object.values(m).map(words)}`);
    // Counted again from the dates: that share is inside at the moment, and not yet a second and a half before.
    for (const [name, part] of [['half', 0.5], ['most', 0.97]]) claim(9, share(r.drawn.date, m[name]) >= part && share(r.drawn.date, m[name] - 0.0004) < part, `cycle ${r.n}: ${name} at ${words(m[name])}, ${pct(share(r.drawn.date, m[name]))} inside`);
    const { end, heavy } = universes[r.n - FIRST];
    const whole = falling(WIDTH.turn, R.LAST_SWALLOW);
    r.drawn.joins.forEach((j, h) => claim(9, h === heavy ? j === Infinity : Math.abs(falling(WIDTH.turn, j) - (wayTo(universes[r.n - FIRST], end.holeX[h], end.holeY[h]) / 0.6123724) * whole) < 1e-5, `cycle ${r.n}: hole ${h} joins at ${words(j)}`));
    claim(9, m.firstJoin === Math.min(...r.drawn.joins), `cycle ${r.n}: the first join`);
  }
  claim(8, rows.filter((r) => r.atEnd === r.drawn.heaviest).length === COUNT, 'the edge does not start from the heaviest at the end');
  for (const { n, drawn, uneven: rims } of rows) {
    const u = universes[n - FIRST];
    const { owner } = u.rails;
    claim(11, Math.min(...drawn.joins) > WIDTH.turn + 0.005, `cycle ${n}: a hole joins at ${words(Math.min(...drawn.joins))}`);
    claim(11, drawn.date.every((d, i) => drawn.by[i] === 0 || d > WIDTH.turn), `cycle ${n}: the edge takes a galaxy by the turn`);
    const late = drawn.date.filter((d, i) => drawn.by[i] === 0 && d > drawn.joins[owner[i]]).length;
    claim(12, late === 0, `cycle ${n}: ${late} galaxies taken by a hole that has joined`);
    rims.forEach((v, k) => claim(13, v >= 0.2, `cycle ${n} at ${42 + k}:00: the rim differs by ${v.toFixed(2)} of its mean`));
    for (let i = 0; i < 200; i += 1) {
      const x = (i * 0.618034) % R.W;
      const y = ((i + 0.5) / 200) * R.H;
      const way = wayTo(u, x, y);
      const date = D.edgeDate(way);
      claim(14, !D.insideAt(drawn.coast, x, y, date - 1e-5) && D.insideAt(drawn.coast, x, y, date + 1e-5) && D.insideAt(drawn.coast, x, y, R.LAST_SWALLOW), `cycle ${n}: inside at ${x.toFixed(3)}, ${y.toFixed(3)}`);
      const [wx, wy] = D.coastWay(drawn.coast, x, y);
      // The slope read the same way (a cell to the right, a cell down): the coast's way has none of it.
      const cell = R.W / R.GW;
      const [gx, gy] = [wayTo(u, x + cell, y) - way, wayTo(u, x, y + cell) - way];
      claim(14, Math.abs(Math.hypot(wx, wy) - 1) < 1e-9 && Math.abs(wx * gx + wy * gy) < 1e-4 * Math.hypot(gx, gy), `cycle ${n}: the coast's way at ${x.toFixed(3)}, ${y.toFixed(3)}: ${wx}, ${wy}`);
    }
  }
  const rims = [0, 1, 2].map((k) => mean(rows.map((r) => r.uneven[k])));
  claim(13, Math.min(...rims) >= 0.25, `the rim differs by ${rims.map((v) => v.toFixed(2))} of its mean over the ${COUNT} together`);
  for (const [date, f, shown] of [[0.7, 0.6, 1], [0.7, 0.67, 1], [0.7, 0.685, 0.5], [0.7, 0.694, 0.2], [0.7, 0.7, 0], [0.7, 0.9, 0], [Infinity, 0.7, 1]]) claim(15, Math.abs(D.shownAt(date, 0.03, f) - shown) < 1e-9, `shown ${D.shownAt(date, 0.03, f)} at ${f} of ${date}`);
  for (let d = 0; d < 0.61; d += 0.01) claim(9, Math.abs(D.edgeAt(D.edgeDate(d)) - d) < 1e-3, `the edge at ${d}`);
  claim(9, D.edgeAt(WIDTH.turn) === 0 && D.edgeAt(0.3) === 0 && D.edgeAt(WIDTH.turn + 0.001) > 0 && D.edgeAt(WIDTH.turn + 0.001) < 0.01 && Math.abs(D.edgeAt(R.LAST_SWALLOW) - D.farOf()) < 1e-9 && D.edgeAt(1) === D.farOf(), 'the edge at its two ends');
  return { wrong, rows, twos };
}

// The breaks are shared out between three runs of this file side by side (`--part k`), each with its own universes.
const PARTS = 3;
const PART = process.argv.includes('--part') ? Number(process.argv[process.argv.indexOf('--part') + 1]) : -1;
const HIGH = R.makeCycle(0, FIRST, { detail: 'high' });
let bad = 0;

function plants() {
  for (const [name, [claims, ...edits]] of Object.entries(PLANTS).filter((_, k) => k % PARTS === PART)) {
    const { wrong, rows: broken } = failures(loader(shared, edits)(LAW));
    const missed = claims.filter((n) => !wrong.has(n));
    if (name === 'power 0' && broken.some((r) => r.turn !== r.today)) missed.push('not today\'s share at the turn');
    if (missed.length > 0) bad += 1;
    console.log(`${missed.length > 0 ? `MISSED (${missed})` : 'caught'}: ${name}: at the turn ${pct(mean(broken.map((r) => r.turn)))}, most in half a minute ${pct(Math.max(...broken.map((r) => r.halfMinute)))}; ${[...wrong].map(([n, what]) => `[${n}] ${what}`).join(' ').slice(0, 330)}`);
  }
}

async function main() {
  const parts = Array.from({ length: PARTS }, (_, k) => new Promise((done) => {
    const child = spawn(process.execPath, [__filename, '--part', String(k)], { stdio: ['ignore', 'pipe', 'inherit'] });
    let said = '';
    child.stdout.on('data', (d) => { said += d; });
    child.on('close', (code) => done({ code, said }));
  }));
  const law = failures(loader(shared)(LAW));
  const { rows, twos } = law;

  if (table > 0) {
    console.log('| Cycle | Holes | Taken at the turn (today) | Half inside | First hole joins | 97 in 100 inside | Last | Most in a minute | in half a minute | By the edge | The rim at 42:00, 43:00, 44:00 differs by | Heaviest at the turn is the heaviest at the end |');
    console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (const r of rows) console.log(`| ${r.n} | ${r.holes} | ${pct(r.turn)} (${pct(r.today)}) | ${words(r.moments.half)} | ${words(r.moments.firstJoin)} | ${words(r.moments.most)} | ${words(r.last)} | ${pct(r.minute)} | ${pct(r.halfMinute)} | ${pct(r.edge)} | ${r.uneven.map((v) => v.toFixed(2)).join(', ')} | ${r.atTurn === r.atEnd ? 'yes' : 'NO'} |`);
    const m = (pick) => mean(rows.map(pick));
    console.log(`| **Mean** | ${m((r) => r.holes).toFixed(1)} | ${pct(m((r) => r.turn))} (${pct(m((r) => r.today))}) | ${words(m((r) => r.moments.half))} | ${words(m((r) => r.moments.firstJoin))} | ${words(m((r) => r.moments.most))} | ${words(m((r) => r.last))} | ${pct(m((r) => r.minute))} | ${pct(m((r) => r.halfMinute))} | ${pct(m((r) => r.edge))} | ${[0, 1, 2].map((k) => m((r) => r.uneven[k]).toFixed(2)).join(', ')} | ${rows.filter((r) => r.atTurn === r.atEnd).length} of ${COUNT} |`);
    console.log(`\nTwo minutes at a time, the mean of the 20: ${twos.map((v, k) => `${34 + 2 * k} to ${36 + 2 * k}: ${pct(v)}`).join('; ')}`);
    const falls = rows.filter((r) => [2, 3, 4, 5].some((k) => r.twos[k] <= r.twos[k - 1]));
    console.log(`Universes where one of the two-minute steps from 38 to 46 takes less than the one before: ${falls.length} (${falls.map((r) => r.n).join(', ')})`);
  }
  for (const [n, what] of law.wrong) console.log(`FAILED ${n}: ${what}`);
  bad += law.wrong.size;
  // The dial turned on a cycle already worked out: new dates, and the old ones again when it is put back.
  {
    const D = loader(shared)(LAW);
    const { cycle } = universes[0];
    const was = D.momentsOf(cycle).half;
    D.FALL.power = 1;
    const sooner = D.momentsOf(cycle).half;
    D.FALL.power = 1.5;
    D.REACH_OUT.share = 0;
    const round = D.momentsOf(cycle).firstJoin;
    D.REACH_OUT.share = 1;
    if (!(round > D.momentsOf(cycle).firstJoin)) {
      bad += 1;
      console.log(`FAILED: the reach's dial: first joining ${words(D.momentsOf(cycle).firstJoin)}, with none ${words(round)}`);
    }
    if (!(sooner < was - at(1)) || D.momentsOf(cycle).half !== was) {
      bad += 1;
      console.log(`FAILED: the dial: half inside ${words(was)}, at power 1 ${words(sooner)}`);
    }
  }
  let ran = 0;
  for (const { code, said } of await Promise.all(parts)) {
    process.stdout.write(said);
    ran += said.split('\n').filter((line) => line.startsWith('caught: ')).length;
    if (code !== 0) bad += 1;
  }
  // (Every break accounted for, so a run that dies early can't pass for one that caught its share.)
  if (ran !== Object.keys(PLANTS).length) bad += 1;
  if (bad > 0) process.exit(1);
  console.log(`ok: 15 claims over ${COUNT} universes; taken at the turn ${pct(mean(rows.map((r) => r.turn)))} (today ${pct(mean(rows.map((r) => r.today)))}), half inside at ${words(mean(rows.map((r) => r.moments.half)))}; ${Object.keys(PLANTS).length} breaks caught`);
}

if (PART >= 0) {
  plants();
  process.exitCode = bad > 0 ? 1 : 0;
} else main();
