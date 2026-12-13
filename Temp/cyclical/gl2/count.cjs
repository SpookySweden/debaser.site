/*
 * GL2a THE COUNT (GALAXY-LIFE.md section 12.2; Luke's Q2 answer "dynamic": the count comes first). Pure, nothing in the site.
 * Over 20 cycles, on HIGH's patches (the same at every DETAIL), the true meetings the rails hold:
 *   A both galaxies lit when they come within reach; B one lights within 0.02 of the cycle after arriving; C joins in the dark.
 * A true meeting: two live galaxies that COME within `reach` of each other (not within it the step before), measured in TRUE
 * distance (section 6.4: the comoving gap times widthAt(f), OUT AND BACK), staying within it until one is taken or POINT B;
 * one that leaves reach first is a flyby. A galaxy is in one meeting at a time (a merger takes one partner at a time: a knot
 * of 31 is not 465 collisions), the nearest free pairs matched first. It must FIT (section 12.1): it can end before either
 * galaxy is taken (eight minutes long; the four-minute form from THE TURN, f 0.6, which may begin until f 0.778); one that
 * cannot is the hole's own gathering, counted apart (`unfit`).
 * Reaches 0.5, 1 and 2 patch widths (at POINT B's size). By place (the higher of the pair's: knot, thread, void), by size
 * (major: the smaller at least a third of the larger, by SURROUND's weights), per minute of the hour.
 *   node Temp/cyclical/gl2/count.cjs [--cycles 20] [--quick]   (writes Temp/cyclical/gl2/count-sheet.md)
 */
const path = require('path');
const fs = require('fs');
const assert = require('assert');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..', '..');
const OUT = path.join(ROOT, 'Temp', 'cyclical', 'gl2', 'out');
const arg = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at >= 0 ? Number(process.argv[at + 1]) : fallback;
};
const CYCLES = arg('--cycles', 20);

fs.rmSync(OUT, { recursive: true, force: true });
execFileSync(process.execPath, [
  path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/surroundings.ts', 'app/lib/backdrops/cyclical/cosmology.ts',
  '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node',
], { cwd: ROOT, stdio: 'inherit' });
const C = path.join(OUT, 'backdrops', 'cyclical');
const rails = require(path.join(C, 'rails.js'));
const places = require(path.join(C, 'places.js'));
const cosmo = require(path.join(C, 'cosmology.js'));
const sur = require(path.join(C, 'surroundings.js'));

const [COLS, ROWS] = rails.LATTICES.high.matter;
const N = COLS * ROWS;
const { W, H } = rails;
const SPACING = Math.sqrt((W * H) / N);
const REACHES = [0.5, 1, 2];
const STEPS = 240; // four a minute
const FROM = 0.08; // nothing within reach can be lit before THE SPREAD ends (and widthAt is under 1 there)
const UNTIL = 0.85; // POINT B
const WEIGHT = [sur.SURROUND.weights.dwarf, sur.SURROUND.weights.spiral, sur.SURROUND.weights.giant];
const PLACE = ['void', 'thread', 'knot'];
const LONG = 8 / 60;
const SHORT = 4 / 60;
const fits = (start, takenAt) => start + (start >= 0.6 ? SHORT : LONG) <= takenAt;
const near = (d, span) => (d > span / 2 ? d - span : d < -span / 2 ? d + span : d);

/** Every true meeting of one cycle at the three reaches. */
function countCycle(cycle) {
  const pr = rails.patchRailsOf(cycle);
  const pl = places.placesOf(cycle);
  const met = REACHES.map(() => ({ open: new Map(), done: [], before: null, busy: new Uint8Array(N) }));
  const gridOf = (P, cell) => {
    const gc = Math.max(1, Math.floor(W / cell));
    const gr = Math.max(1, Math.floor(H / cell));
    const buckets = new Map();
    for (let i = 0; i < N; i += 1) {
      if (P.gone[i] === 1) continue;
      const k = (Math.floor((((P.x[i] % W) + W) % W) / (W / gc)) % gc) * gr + (Math.floor((((P.y[i] % H) + H) % H) / (H / gr)) % gr);
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(i);
    }
    return { gc, gr, buckets };
  };
  for (let s = Math.ceil(FROM * STEPS); s <= Math.floor(UNTIL * STEPS); s += 1) {
    const f = s / STEPS;
    const P = rails.patchesAt(cycle, pr, f);
    const width = cosmo.widthAt(f);
    const most = (REACHES[REACHES.length - 1] * SPACING) / width;
    const { gc, gr, buckets } = gridOf(P, most);
    const within = REACHES.map(() => new Map());
    for (const [k, list] of buckets) {
      const bx = Math.floor(k / gr);
      const by = k % gr;
      for (let ox = -1; ox <= 1; ox += 1) {
        for (let oy = -1; oy <= 1; oy += 1) {
          const other = buckets.get((((bx + ox) % gc) + gc) % gc * gr + ((((by + oy) % gr) + gr) % gr));
          if (other === undefined) continue;
          for (const i of list) {
            for (const j of other) {
              if (j <= i) continue;
              const d = Math.hypot(near(P.x[j] - P.x[i], W), near(P.y[j] - P.y[i], H)) * width;
              for (let r = 0; r < REACHES.length; r += 1) if (d <= REACHES[r] * SPACING) within[r].set(i * N + j, d);
            }
          }
        }
      }
    }
    for (let r = 0; r < REACHES.length; r += 1) {
      const m0 = met[r];
      const { open, done, busy } = m0;
      // Those that ended: left reach (a flyby, or taken by a hole).
      for (const [key, m] of open) {
        if (within[r].has(key) && P.gone[m.i] === 0 && P.gone[m.j] === 0) continue;
        open.delete(key);
        m.end = f;
        m.taken = P.gone[m.i] === 1 || P.gone[m.j] === 1;
        busy[m.i] = 0;
        busy[m.j] = 0;
        done.push(m);
      }
      // The pairs that came within reach this step, nearest first, each galaxy into one meeting.
      const fresh = m0.before === null ? [] : [...within[r]].filter(([key]) => !m0.before.has(key)).sort((a, b) => a[1] - b[1]);
      m0.before = within[r];
      for (const [key] of fresh) {
        const i = Math.floor(key / N);
        const j = key % N;
        if (busy[i] === 1 || busy[j] === 1) continue;
        busy[i] = 1;
        busy[j] = 1;
        const litI = pr.ignite[i] <= f;
        const litJ = pr.ignite[j] <= f;
        const tally = litI && litJ ? 'A' : pr.ignite[i] <= f + 0.02 && pr.ignite[j] <= f + 0.02 ? 'B' : 'C';
        const ki = pl.kind[i];
        const kj = pl.kind[j];
        const major = Math.min(WEIGHT[ki], WEIGHT[kj]) / Math.max(WEIGHT[ki], WEIGHT[kj]) >= 1 / 3;
        open.set(key, { i, j, start: f, tally, place: PLACE[Math.max(pl.place[i], pl.place[j])], major, fit: fits(f, Math.min(pr.swallow[i], pr.swallow[j])) });
      }
    }
  }
  for (const { open, done } of met) {
    for (const m of open.values()) {
      m.end = UNTIL;
      m.taken = true; // held to POINT B
      done.push(m);
    }
    open.clear();
  }
  return met.map(({ done }) => done);
}

const minuteOf = (f) => Math.floor(f * 60);
const sheet = [];
const say = (line) => {
  console.log(line);
  sheet.push(line);
};
say('# GL2a THE COUNT (Temp/cyclical/gl2/count.cjs)');
say('');
say(`${CYCLES} cycles on HIGH's ${N} patches; reach in true distance (comoving gap x widthAt), at ${REACHES.join(', ')} patch widths; four steps a minute, f ${FROM} to ${UNTIL}.`);

// The same count at every DETAIL (the plant: a count that differs by DETAIL).
{
  const low = countCycle(rails.makeCycle(0, 77, { detail: 'low' }))[1];
  const high = countCycle(rails.makeCycle(0, 77, { detail: 'high' }))[1];
  const flat = (list) => JSON.stringify(list.map((m) => [m.i, m.j, m.start, m.end, m.tally]));
  assert.equal(flat(low), flat(high), 'the count at LOW is the count at HIGH');
  say(`\nDETAIL: cycle 77 at reach 1 counts the same ${high.length} meetings at LOW and HIGH.`);
}

const all = REACHES.map(() => []);
const perCycle = REACHES.map(() => []);
for (let k = 0; k < CYCLES; k += 1) {
  const n = 7 + 47 * k;
  const got = countCycle(rails.makeCycle(0, n, { detail: 'high' }));
  for (let r = 0; r < REACHES.length; r += 1) {
    const trueOnes = got[r].filter((m) => m.taken && m.fit);
    for (const m of trueOnes) all[r].push({ ...m, cycle: n });
    const t = { A: 0, B: 0, C: 0, flyby: got[r].filter((m) => !m.taken).length, unfit: got[r].filter((m) => m.taken && !m.fit).length };
    for (const m of trueOnes) t[m.tally] += 1;
    perCycle[r].push({ n, ...t });
  }
  process.stderr.write(`cycle ${n} done\n`);
}

for (let r = 0; r < REACHES.length; r += 1) {
  const list = all[r];
  say(`\n## Reach ${REACHES[r]} patch width${REACHES[r] === 1 ? '' : 's'}`);
  const mean = (key) => (perCycle[r].reduce((a, c) => a + c[key], 0) / CYCLES).toFixed(1);
  say(`Per cycle (mean of ${CYCLES}): A ${mean('A')}, B ${mean('B')}, C ${mean('C')}; flybys (left reach with both live) ${mean('flyby')}; unfit (taken before it could end) ${mean('unfit')}.`);
  say(`A per cycle: ${perCycle[r].map((c) => c.A).join(' ')}`);
  for (const tally of ['A', 'B']) {
    const of = list.filter((m) => m.tally === tally);
    const by = (pick) => Object.entries(of.reduce((a, m) => ((a[pick(m)] = (a[pick(m)] ?? 0) + 1), a), {})).map(([k, v]) => `${k} ${(v / CYCLES).toFixed(1)}`).join(', ');
    say(`${tally} by place: ${by((m) => m.place)}; by size: ${by((m) => (m.major ? 'major' : 'minor'))}; begun before f 0.45: ${of.length === 0 ? '-' : `${Math.round((100 * of.filter((m) => m.start < 0.45).length) / of.length)}%`}; after f 0.71: ${of.filter((m) => m.start > 0.71).length}`);
  }
  say('');
  say('| minute | A begun | A under way (begun in the last 8 min, still on) | B begun | C begun |');
  say('|---|---|---|---|---|');
  for (let minute = Math.floor(FROM * 60); minute <= Math.floor(UNTIL * 60); minute += 1) {
    const begun = (tally) => (list.filter((m) => m.tally === tally && minuteOf(m.start) === minute).length / CYCLES).toFixed(1);
    const t = minute / 60;
    const under = (list.filter((m) => m.tally === 'A' && m.start <= t && m.start > t - 8 / 60 && m.end > t).length / CYCLES).toFixed(1);
    say(`| ${minute} | ${begun('A')} | ${under} | ${begun('B')} | ${begun('C')} |`);
  }
}
fs.writeFileSync(path.join(ROOT, 'Temp', 'cyclical', 'gl2', 'count-sheet.md'), `${sheet.join('\n')}\n`);
console.log('\nwritten: Temp/cyclical/gl2/count-sheet.md');
