/*
 * GL2a2 THE SECOND COUNT (GALAXY-LIFE.md section 18.7, THINK OMEGA-STRUCTURE 2026-12-13; Luke: "keep the late rush for now
 * but put a thinker session on this"). A variant of count.cjs; nothing in the site. The same 20 cycles, with:
 *  1. the corrected hold rule: a pair comes in at `reach`, leaves only beyond 1.5 x reach, and a meeting holds for its OWN
 *     length (8 minutes; 4 from the turn, f 0.6), not until one is taken; it must still fit (end before either is taken).
 *     Once it holds, the lighter (by pull) has merged: it meets nobody again. At reaches 1 and 2.
 *  2. each lit meeting's pair of kinds, and how long each galaxy had been lit, before and after the turn;
 *  3. how many galaxies are alive and lit each minute at knots, threads and voids;
 *  4. the rate of lit meetings per living galaxy at knots, threads and voids;
 *  5. how many pass 18.5's rule each minute (the lighter at least a spiral, one of the two lit for under G minutes, G 6, 10,
 *     14; every B passes);
 *  6. one line each for WIDEST 1 and 2: the share of lit meetings begun before the turn, and the peak minute.
 * Proof: the same list at LOW and HIGH. Plant: a count that differs by DETAIL (`--plants`).
 *   node Temp/cyclical/gl2/count2.cjs [--cycles 20]   (writes Temp/cyclical/gl2/count2-sheet.md)
 */
const path = require('path');
const fs = require('fs');
const assert = require('assert');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..', '..');
const OUT = path.join(ROOT, 'Temp', 'cyclical', 'gl2', 'out2');
const arg = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at >= 0 ? Number(process.argv[at + 1]) : fallback;
};
const CYCLES = arg('--cycles', 20);
const PLANT = process.env.COUNT2_PLANT;

if (process.argv.includes('--plants')) {
  const run = spawnSync(process.execPath, [__filename, '--detail-only'], { env: { ...process.env, COUNT2_PLANT: 'detail' }, encoding: 'utf8' });
  const said = `${run.stdout}${run.stderr}`.split('\n').find((l) => l.includes('AssertionError')) ?? '';
  const caught = run.status !== 0 && `${run.stdout}${run.stderr}`.includes('the count at LOW is the count at HIGH');
  console.log(`${caught ? 'caught' : 'MISSED'}: detail (a count that reads the detail's own dots) ${said.trim().slice(0, 160)}`);
  process.exit(caught ? 0 : 1);
}

if (require.main === module && !process.argv.includes('--no-build')) {
  fs.rmSync(OUT, { recursive: true, force: true });
  execFileSync(process.execPath, [
    path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/surroundings.ts', 'app/lib/backdrops/cyclical/cosmology.ts',
    '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node',
  ], { cwd: ROOT, stdio: 'inherit' });
}
const C = path.join(OUT, 'backdrops', 'cyclical');
const rails = require(path.join(C, 'rails.js'));
const places = require(path.join(C, 'places.js'));
const cosmo = require(path.join(C, 'cosmology.js'));
const sur = require(path.join(C, 'surroundings.js'));

const [COLS, ROWS] = rails.LATTICES.high.matter;
const N = COLS * ROWS;
const { W, H } = rails;
const SPACING = Math.sqrt((W * H) / N);
const STEPS = 240; // four a minute
const FROM = 0.08;
const UNTIL = 0.85;
const TURN = 0.6;
const OUT_AT = 1.5;
const LONG = 8 / 60;
const SHORT = 4 / 60;
const lengthAt = (f) => (f >= TURN ? SHORT : LONG);
const WEIGHT = [sur.SURROUND.weights.dwarf, sur.SURROUND.weights.spiral, sur.SURROUND.weights.giant];
const KIND = ['dwarf', 'spiral', 'giant'];
const PLACE = ['void', 'thread', 'knot'];
const GAS = [6, 10, 14];
const near = (d, span) => (d > span / 2 ? d - span : d < -span / 2 ? d + span : d);

/** Every meeting of one cycle at the given reaches (patch widths), with the corrected hold rule, plus the living tallies. */
function countCycle(cycle, reaches) {
  const pr = rails.patchRailsOf(cycle);
  const pl = places.placesOf(cycle);
  const ignite = pr.ignite;
  if (PLANT === 'detail') {
    // The plant: a lighting time read from the detail's own dots (differs by DETAIL).
    for (let i = 0; i < N; i += 1) if (i % cycle.matter.n === 3) ignite[i] = Infinity;
  }
  const state = reaches.map(() => ({ open: new Map(), done: [], before: new Set(), busy: new Uint8Array(N), merged: new Uint8Array(N), unfit: 0, flyby: 0 }));
  const living = []; // per step: [void, thread, knot] alive and lit (and not merged at reach 1)
  const most = Math.max(...reaches) * OUT_AT * SPACING;
  for (let s = Math.ceil(FROM * STEPS); s <= Math.floor(UNTIL * STEPS); s += 1) {
    const f = s / STEPS;
    const P = rails.patchesAt(cycle, pr, f);
    const width = cosmo.widthAt(f);
    const cell = most / width;
    const gc = Math.max(1, Math.floor(W / cell));
    const gr = Math.max(1, Math.floor(H / cell));
    // Counting sort into cells.
    const cellOf = new Int32Array(N).fill(-1);
    const count = new Int32Array(gc * gr + 1);
    for (let i = 0; i < N; i += 1) {
      if (P.gone[i] === 1) continue;
      const cx = Math.floor((((P.x[i] % W) + W) % W) / (W / gc)) % gc;
      const cy = Math.floor((((P.y[i] % H) + H) % H) / (H / gr)) % gr;
      cellOf[i] = cx * gr + cy;
      count[cellOf[i] + 1] += 1;
    }
    for (let k = 1; k <= gc * gr; k += 1) count[k] += count[k - 1];
    const order = new Int32Array(count[gc * gr]);
    const fill = count.slice();
    for (let i = 0; i < N; i += 1) if (cellOf[i] >= 0) order[fill[cellOf[i]]++] = i;
    // Distances (true) of every pair within the widest hold.
    const dist = new Map();
    for (let bx = 0; bx < gc; bx += 1) {
      for (let by = 0; by < gr; by += 1) {
        const a = bx * gr + by;
        for (let ox = -1; ox <= 1; ox += 1) {
          for (let oy = -1; oy <= 1; oy += 1) {
            const b = ((((bx + ox) % gc) + gc) % gc) * gr + ((((by + oy) % gr) + gr) % gr);
            if (b < a) continue;
            for (let p = count[a]; p < count[a + 1]; p += 1) {
              const i = order[p];
              for (let q = b === a ? p + 1 : count[b]; q < count[b + 1]; q += 1) {
                const j = order[q];
                const lo = i < j ? i : j;
                const hi = i < j ? j : i;
                const d = Math.hypot(near(P.x[hi] - P.x[lo], W), near(P.y[hi] - P.y[lo], H)) * width;
                if (d <= most) dist.set(lo * N + hi, d);
              }
            }
          }
        }
      }
    }
    // The living, by place (merged at the first reach taken out).
    const live = [0, 0, 0];
    for (let i = 0; i < N; i += 1) if (P.gone[i] === 0 && ignite[i] <= f && state[0].merged[i] === 0) live[pl.place[i]] += 1;
    living.push({ f, live });
    for (let r = 0; r < reaches.length; r += 1) {
      const st = state[r];
      const reach = reaches[r] * SPACING;
      // The open ones: held to their own length (done), left beyond 1.5 x reach (a flyby), or taken (cannot be: fit).
      for (const [key, m] of st.open) {
        const d = dist.get(key);
        const gone = P.gone[m.i] === 1 || P.gone[m.j] === 1;
        if (!gone && d !== undefined && d <= OUT_AT * reach) {
          if (f >= m.start + m.length) {
            st.open.delete(key);
            st.busy[m.i] = 0;
            st.busy[m.j] = 0;
            st.merged[WEIGHT[pl.kind[m.i]] < WEIGHT[pl.kind[m.j]] ? m.i : m.j] = 1;
            st.done.push(m);
          }
          continue;
        }
        st.open.delete(key);
        st.busy[m.i] = 0;
        st.busy[m.j] = 0;
        st.flyby += 1;
      }
      // Newly within reach, nearest first, each free unmerged galaxy into one meeting, if it fits.
      const nowIn = new Set();
      const fresh = [];
      for (const [key, d] of dist) {
        if (d > reach) continue;
        nowIn.add(key);
        if (!st.before.has(key)) fresh.push([key, d]);
      }
      st.before = nowIn;
      if (s === Math.ceil(FROM * STEPS)) continue; // the first step has no "before"
      fresh.sort((a, b) => a[1] - b[1]);
      for (const [key] of fresh) {
        const i = Math.floor(key / N);
        const j = key % N;
        if (st.busy[i] === 1 || st.busy[j] === 1 || st.merged[i] === 1 || st.merged[j] === 1) continue;
        const length = lengthAt(f);
        if (f + length > Math.min(pr.swallow[i], pr.swallow[j])) {
          st.unfit += 1;
          continue;
        }
        const litI = ignite[i] <= f;
        const litJ = ignite[j] <= f;
        const tally = litI && litJ ? 'A' : ignite[i] <= f + 0.02 && ignite[j] <= f + 0.02 ? 'B' : 'C';
        st.busy[i] = 1;
        st.busy[j] = 1;
        const ages = [f - ignite[i], f - ignite[j]].map((a) => a * 60);
        const kinds = [pl.kind[i], pl.kind[j]].sort();
        st.open.set(key, { i, j, start: f, length, tally, place: Math.max(pl.place[i], pl.place[j]), kinds, ages });
      }
    }
  }
  return { meetings: state.map((st) => ({ done: st.done, unfit: st.unfit, flyby: st.flyby })), living };
}

const great = (m, gas) => m.tally === 'B' || (m.tally === 'A' && m.kinds[0] >= 1 && Math.min(...m.ages) < gas);
const minuteOf = (f) => Math.floor(f * 60 + 1e-9);
// Loaded by the T1 sheet (Temp/cyclical/gl2/t1-sheet.cjs): the finder only, nothing run.
if (require.main !== module) {
  module.exports = { countCycle, great, rails, places, cosmo, N, W, H, STEPS, TURN };
  return;
}
const sheet = [];
const say = (line) => {
  console.log(line);
  sheet.push(line);
};

// The proof: the same list at LOW and HIGH (cycle 77, reach 1).
{
  const flat = (got) => JSON.stringify(got.meetings[0].done.map((m) => [m.i, m.j, m.start, m.tally]));
  const low = countCycle(rails.makeCycle(0, 77, { detail: 'low' }), [1]);
  const high = countCycle(rails.makeCycle(0, 77, { detail: 'high' }), [1]);
  assert.equal(flat(low), flat(high), 'the count at LOW is the count at HIGH');
  say('# GL2a2 THE SECOND COUNT (Temp/cyclical/gl2/count2.cjs; GALAXY-LIFE 18.7)');
  say('');
  say(`DETAIL: cycle 77 at reach 1 holds the same ${high.meetings[0].done.length} meetings at LOW and HIGH.`);
  if (process.argv.includes('--detail-only')) process.exit(0);
}

say(`${CYCLES} cycles on HIGH's ${N} patches; in at reach, out beyond ${OUT_AT} x reach, held for its own length (8 min; 4 from f ${TURN}), must end before either is taken; true distance (widthAt, WIDEST ${cosmo.WIDTH.widest}).`);
const REACHES = [1, 2];
const runs = []; // per cycle
for (let k = 0; k < CYCLES; k += 1) {
  const n = 7 + 47 * k;
  const cycle = rails.makeCycle(0, n, { detail: 'high' });
  const main = countCycle(cycle, REACHES);
  const wide = {};
  for (const widest of [1, 2]) {
    const keep = cosmo.WIDTH.widest;
    cosmo.WIDTH.widest = widest;
    wide[widest] = countCycle(cycle, [1]).meetings[0].done;
    cosmo.WIDTH.widest = keep;
  }
  runs.push({ n, main, wide });
  process.stderr.write(`cycle ${n} done\n`);
}

const per = (x) => (x / CYCLES).toFixed(1);
for (let r = 0; r < REACHES.length; r += 1) {
  const all = runs.flatMap((c) => c.main.meetings[r].done);
  const lit = all.filter((m) => m.tally !== 'C');
  say(`\n## Reach ${REACHES[r]} (out beyond ${REACHES[r] * OUT_AT})`);
  const tally = (t) => per(all.filter((m) => m.tally === t).length);
  say(`Per cycle: A ${tally('A')}, B ${tally('B')}, C ${tally('C')}; flybys ${per(runs.reduce((a, c) => a + c.main.meetings[r].flyby, 0))}; unfit entries (a pair that could not end before one is taken, counted each time it comes in) ${per(runs.reduce((a, c) => a + c.main.meetings[r].unfit, 0))}.`);
  say(`Lit meetings (A and B) per cycle: ${runs.map((c) => c.main.meetings[r].done.filter((m) => m.tally !== 'C').length).join(' ')}`);
  const before = lit.filter((m) => m.start < TURN);
  say(`Begun before the turn: ${lit.length === 0 ? '-' : Math.round((100 * before.length) / lit.length)}% of lit meetings; after f 0.74: ${lit.filter((m) => m.start > 0.74).length}.`);
  // 2. kinds and lit ages, before and after the turn.
  for (const [label, of] of [['before the turn', before], ['after the turn', lit.filter((m) => m.start >= TURN)]]) {
    const pairs = {};
    for (const m of of) {
      const key = `${KIND[m.kinds[0]]}+${KIND[m.kinds[1]]}`;
      pairs[key] = (pairs[key] ?? 0) + 1;
    }
    const ages = of.flatMap((m) => m.ages).sort((a, b) => a - b);
    const q = (p) => (ages.length === 0 ? '-' : ages[Math.floor(p * (ages.length - 1))].toFixed(1));
    say(`  ${label}: pairs ${Object.entries(pairs).sort((a, b) => b[1] - a[1]).map(([k2, v]) => `${k2} ${per(v)}`).join(', ')}; lit for (minutes) median ${q(0.5)}, quarter ${q(0.25)}, three-quarters ${q(0.75)}`);
  }
  // 4. rate per living galaxy at each place (lit meetings begun per living galaxy per hour, place = the pair's higher).
  if (r === 0) {
    const galaxyHours = [0, 0, 0];
    for (const c of runs) for (const { live } of c.main.living) for (let p = 0; p < 3; p += 1) galaxyHours[p] += live[p] / STEPS;
    say(`Rate per living galaxy (lit meetings begun per lit galaxy-hour): ${[2, 1, 0].map((p) => `${PLACE[p]} ${(lit.filter((m) => m.place === p).length / Math.max(1e-9, galaxyHours[p])).toFixed(3)}`).join(', ')}`);
  }
  // 5. passing 18.5's rule.
  say(`Pass 18.5's rule per cycle: ${GAS.map((g) => `gas under ${g} min ${per(all.filter((m) => great(m, g)).length)}`).join(', ')}`);
  say('');
  say(`| minute | living lit (knot/thread/void) | lit begun | lit under way | great begun (gas 6/10/14) | great under way (gas 10) |`);
  say('|---|---|---|---|---|---|');
  for (let minute = Math.floor(FROM * 60); minute <= Math.floor(UNTIL * 60); minute += 2) {
    const t = minute / 60;
    const liveAt = runs.map((c) => c.main.living.find((l) => Math.abs(l.f - t) < 1e-9)?.live ?? [0, 0, 0]);
    const lv = [2, 1, 0].map((p) => per(liveAt.reduce((a, l) => a + l[p], 0))).join('/');
    const begun = lit.filter((m) => minuteOf(m.start) === minute || minuteOf(m.start) === minute + 1);
    const under = lit.filter((m) => m.start <= t && m.start + m.length > t);
    say(`| ${minute}-${minute + 1} | ${r === 0 ? lv : '-'} | ${per(begun.length)} | ${per(under.length)} | ${GAS.map((g) => per(begun.filter((m) => great(m, g)).length)).join('/')} | ${per(under.filter((m) => great(m, 10)).length)} |`);
  }
}

// 6. WIDEST 1 and 2.
say('\n## WIDEST (reach 1)');
for (const widest of [1, 2, 3]) {
  const lit = widest === 3 ? runs.flatMap((c) => c.main.meetings[0].done) : runs.flatMap((c) => c.wide[widest]);
  const litOnly = lit.filter((m) => m.tally !== 'C');
  const byMinute = new Map();
  for (const m of litOnly) byMinute.set(minuteOf(m.start), (byMinute.get(minuteOf(m.start)) ?? 0) + 1);
  const peak = [...byMinute].sort((a, b) => b[1] - a[1])[0] ?? [0, 0];
  say(`WIDEST ${widest}: lit meetings per cycle ${per(litOnly.length)}; begun before the turn ${litOnly.length === 0 ? '-' : Math.round((100 * litOnly.filter((m) => m.start < TURN).length) / litOnly.length)}%; the most begun in a minute at minute ${peak[0]} (${per(peak[1])} a cycle).`);
}
fs.writeFileSync(path.join(ROOT, 'Temp', 'cyclical', 'gl2', 'count2-sheet.md'), `${sheet.join('\n')}\n`);
console.log('\nwritten: Temp/cyclical/gl2/count2-sheet.md');
