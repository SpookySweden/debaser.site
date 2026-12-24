/**
 * CYCLICAL OMEGA's cosmology, C6: the seeds on the rails (`cosmology.ts`'s seeds, `rails.ts`'s holes; thinkers/OMEGA-STRUCTURE/
 * COSMOLOGY.md; Luke, 2026-12-12: the first giants form by DIRECT collapse with no star phase, "fully formed giants almost
 * immediately"). Pure: nothing drawn.
 *
 * Held here, over 40 cycles of two universes and three OLD VAULTS settings:
 *   1. every carried hole is complete (`born`) between 17.8 and 100 million years, before any sun can light (`IGNITE.from`);
 *   2. its well locks 3 to 5 million years before that, never under 10 million years;
 *   3. its heavy seed is 10,000 to 1,000,000 suns;
 *   4. the suns it is said to hold: none before its lock, never falling after, its seed at `born`, the rails' own figure from
 *      f 0.30 (`grownAt`), never the full figure in the frame it is born;
 *   5. what it pulls in falls from the time it did before C6 (`fall`, the same draw), so no swallow moved: every dot's
 *      `swallow` is at or after its owner's `fall + FALL` and some are within a hair of it;
 *   6. a galaxy's own heart (no hole of the cosmos under it) is complete in the same window;
 *   7. C8, inside an unlit galaxy: the share of its heart drawn (`heartShareAt`) is 0 until its well locks, 0.12 when it is
 *      born, 1 when grown (by f 0.30 for a carried hole), and never falls;
 *   8. C8: the phase layer says `starless` for an unlit galaxy and for no other stage, never for HOME (whose answer stays the
 *      reader's own), and passes the heart's share on (1 when none is given).
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/cosmology.ts app/lib/backdrops/cyclical/rails.ts app/lib/backdrops/cyclical/phase-layer.ts --outDir Temp/omega-seeds-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = process.env.SEEDS_OUT || path.join(__dirname, 'omega-seeds-out');
const K = require(path.join(OUT, 'cyclical/cosmology.js'));
const R = require(path.join(OUT, 'cyclical/rails.js'));
const P = require(path.join(OUT, 'cyclical/phase-layer.js'));

let held = 0;
const hold = (ok, what) => {
  assert.ok(ok, what);
  held += 1;
};
const MY = 1e6;
const IGNITE_YEARS = K.yearsAt(R.IGNITE.from);

for (const u of [0, 3]) {
  for (const spread of [0, 0.5, 1]) {
    for (let n = 2000; n < 2040; n += 1) {
      for (const hole of R.holesOf(u, n, spread)) {
        const { born, id } = hole;
        if (hole.inherited) {
          // 1.
          const years = K.yearsAt(born);
          hold(years >= 17.8 * MY && years <= 100 * MY + 1, `1. a carried hole complete at ${(years / MY).toFixed(2)} million years (17.8 to 100): cycle ${n}, hole ${id}`);
          hold(years < IGNITE_YEARS + 1, `1. a carried hole complete at ${(years / MY).toFixed(2)} million years, after the first sun can light (${(IGNITE_YEARS / MY).toFixed(1)})`);
          // 5. (the same draw: where it falls from, as before C6)
          hold(Math.abs((hole.fall - 0.22) / 0.06 - (born - 0.2126) / 0.0374) < 1e-9, `5. a carried hole's fall is not its old born from the same draw: born ${born}, fall ${hole.fall}`);
          // 2.
          const lock = K.lockOf(born, id, n);
          const before = K.yearsAt(born) - K.yearsAt(lock);
          hold(K.yearsAt(lock) >= 10 * MY - 1, `2. a well locks at ${(K.yearsAt(lock) / MY).toFixed(2)} million years (under 10)`);
          hold(before <= 5 * MY + 1 && (before >= 3 * MY - 1 || K.yearsAt(lock) <= 10 * MY + 1), `2. a well locks ${(before / MY).toFixed(2)} million years before its hole is complete (3 to 5)`);
        } else hold(hole.fall === born, `5. a new hole's fall is not its born`);
        // 3.
        const seed = K.seedSuns(id, n);
        hold(seed >= 1e4 && seed <= 1e6, `3. a heavy seed of ${Math.round(seed)} suns (10,000 to 1,000,000)`);
        // 4. With the rails' own figure for it (`mass0` at its least, a billion suns a unit: `SUNS_PER_MASS`).
        const today = hole.mass0 * 1e9;
        const lock = K.lockOf(born, id, n);
        let was = -1;
        for (let k = 0; k <= 4000; k += 1) {
          const f = 0.18 + (0.16 * k) / 4000;
          const suns = K.shownSuns(f, born, id, n, today);
          if (f < lock) hold(suns === 0, `4. ${Math.round(suns)} suns said before the well locks`);
          hold(suns >= was - 1e-6 * Math.max(1, was), `4. the suns said fell: ${Math.round(was)} to ${Math.round(suns)} at f ${f.toFixed(4)}`);
          was = suns;
        }
        hold(Math.abs(K.shownSuns(born, born, id, n, today) - seed) <= 1e-9 * seed, `4. not its seed at the moment it is born`);
        hold(K.shownSuns(born, born, id, n, today) < 0.5 * today, `4. ${Math.round(K.shownSuns(born, born, id, n, today))} suns said the frame it is born, of its ${Math.round(today)}`);
        hold(K.shownSuns(K.grownAt(born), born, id, n, today) === today, `4. not the rails' own figure by f ${K.grownAt(born).toFixed(3)}`);
        hold(K.grownAt(born) === Math.max(0.3, born + 0.05), `4. grown at ${K.grownAt(born)}`);
        // 7.
        let share = -1;
        for (let k = 0; k <= 2000; k += 1) {
          const f = 0.18 + (0.16 * k) / 2000;
          const now = K.heartShareAt(f, born, id, n);
          if (f < lock) hold(now === 0, `7. a heart drawn at ${now} before its well locks (f ${f.toFixed(4)}, lock ${lock.toFixed(4)})`);
          hold(now >= share - 1e-12 && now <= 1, `7. the heart drawn fell or passed whole: ${share} to ${now} at f ${f.toFixed(4)}`);
          share = now;
        }
        hold(Math.abs(K.heartShareAt(born, born, id, n) - 0.12) < 1e-9, `7. the heart drawn at ${K.heartShareAt(born, born, id, n)} when it is born, not 0.12`);
        hold(K.heartShareAt(K.grownAt(born), born, id, n) === 1, '7. the heart not whole when it is grown');
        if (hole.inherited) hold(K.heartShareAt(0.3, born, id, n) === 1, '7. a carried hole\'s heart not whole by f 0.30');
      }
      // 6.
      for (let s = 0; s < 20; s += 1) {
        const born = K.heartBornOf(s * 7919 + n, n);
        const years = K.yearsAt(born);
        hold(years >= 17.8 * MY && years <= 100 * MY + 1, `6. a galaxy's own heart complete at ${(years / MY).toFixed(2)} million years (17.8 to 100)`);
      }
    }
  }
}

// 8.
{
  const own = { holes: 50, systems: 160, glow: 50, stars: 600, galaxy: 50, nebulae: 50 };
  for (const stage of P.STAGES) {
    for (const pointB of [false, true]) {
      const out = P.phaseLayer({ stage, age: 0.3, home: false, pointB, heart: 0.4 }, own).values;
      hold(out.starless === (stage === 'unlit'), `8. starless ${out.starless} at ${stage}`);
      hold(out.heart === 0.4, `8. the heart\'s share not passed on at ${stage}: ${out.heart}`);
      hold(P.phaseLayer({ stage, age: 0.3, home: false, pointB }, own).values.heart === 1, `8. no share given, not 1 at ${stage}`);
      const home = P.phaseLayer({ stage, age: 0.3, home: true, pointB, heart: 0 }, own).values;
      hold(home.starless !== true && home.heart === undefined, `8. HOME starless (${home.starless}) or given a heart (${home.heart}) at ${stage}`);
    }
  }
}

// 5. No swallow moved: every dot is taken at or after its hole's old time (and the floor is met somewhere, so it is the floor).
// (Cycle 385 goes by the even law. From THE DRAWING IN on, `drawing-in.ts`, everything falls later than that while the universe is wide: never before the floor.)
for (const n of [385, 2001]) {
  const cycle = R.makeCycle(0, n);
  let atFloor = 0;
  for (let i = 0; i < cycle.matter.n; i += 1) {
    const owner = cycle.owner[i];
    const floor = cycle.holes[owner].fall + R.FALL;
    hold(cycle.swallow[i] >= floor - 1e-6, `5. dot ${i} swallowed at ${cycle.swallow[i]}, before its hole's fall + FALL ${floor}`);
    // (The map that gathers gently leaves the near ones longer, `nearsOf`: its soonest goes 4 minutes after the floor, today's 3.)
    if (cycle.swallow[i] < floor + (R.gentleFrom(n) ? 0.085 : 0.06)) atFloor += 1;
  }
  hold(n === 2001 || atFloor > 0, '5. no dot is swallowed near its hole\'s fall: the floor is not what holds them');
}

console.log(`check-omega-seeds: ok (${held} held)`);
