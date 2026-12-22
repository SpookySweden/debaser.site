/**
 * CYCLICAL OMEGA, card 1: THE SPEED SELECTOR's clock (`sandbox.ts`; I:\DEBASER\sessions\thinkers\GANE\LIFE-LAYER.md §14.1 and
 * §14.5 card 1). Pure: nothing drawn. (RUNNING measured inside a galaxy: check-cyclical-dive, "card 1".)
 *
 * Held here:
 *   1. 10 real minutes at 1 HOUR/S advance exactly 600 world hours (to 1e-6) at any moment of the cycle, late in it too, with
 *      a pause and a scrub-free restart between (the fine part: an hour is far below the step today's sim clock can hold);
 *   2. SANDBOX's one way in (`openSlow`) is your own clock at 1 HOUR/S, anchored at the live moment, and the shared clock
 *      (the site's background) is left as it was;
 *   3. the rungs: REAL TIME up to 1 MYR/S in order, each with its words, LIVE's pace moving with the acts;
 *   4. the moment shown never runs back, and goes the right way: the universe's age grows by the world time run (to a part in
 *      1e6 where the moment can hold it), through POINT B's stillness at x1 and on into the next cycle;
 *   5. the other keys keep or leave the pace as they should (a LIVE multiple leaves it, pause and the scrub keep it), and the
 *      sky reads the clock back whole;
 *   6. REAL TIME and 1 MINUTE/S (Luke, 2026-12-22: "it should slow down to near real time if so chosen"): 10 real minutes are
 *      600 world seconds and 10 world hours at any moment of the cycle, the share of the sky's motion that is world time, the
 *      world time until a moment the shared clock would reach soon, and a saved scene coming back at its pace.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/sandbox.ts --outDir Temp/cyclical-pace-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = process.env.PACE_OUT || path.join(__dirname, 'cyclical-pace-out');
const B = require(path.join(OUT, 'cyclical/sandbox.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const K = require(path.join(OUT, 'cyclical/cosmology.js'));
const { YEAR_S } = require(path.join(OUT, 'shared/time-scale.js'));

const MINUTES = 60;
const LENGTH = MINUTES * 60_000;
/** Real time (and the shared moment) at share `f` of cycle 300. */
const momentOf = (f) => C.CYCLE_EPOCH + 300 * LENGTH + Math.round(f * LENGTH);
const fOf = (sim) => {
  const t = (sim - C.CYCLE_EPOCH) / LENGTH;
  return t - Math.floor(t);
};
const ok = (cond, what) => {
  assert.ok(cond, what);
  console.log(`ok - ${what}`);
};

// 1. Exactly 600 world hours in 10 real minutes, wherever in the cycle.
{
  const worst = [];
  for (const f of [0.001, 0.05, 0.3, 0.6, 0.84, 0.9]) {
    const real = momentOf(f);
    const open = B.openSlow(B.SHARED, real, MINUTES);
    const hours = B.worldSince(open, real + 600_000) / 3600;
    // Paused for a while half way, then on again: the same 600 hours of running.
    const held = B.togglePause(open, real + 300_000);
    const again = B.togglePause(held, real + 900_000);
    const after = B.worldSince(again, real + 1_200_000) / 3600;
    worst.push(Math.max(Math.abs(hours - 600), Math.abs(after - 600)));
  }
  ok(Math.max(...worst) < 1e-6, `10 real minutes at 1 HOUR/S are 600 world hours at every moment tried, late too (out by at most ${Math.max(...worst).toExponential(1)} h)`);
  // And the moment alone could not have counted them: late in the cycle an hour is below its step.
  const late = momentOf(0.6);
  const step = late * Number.EPSILON;
  const hourOfSim = (3600 / (K.rateAt(0.6) * YEAR_S)) * LENGTH;
  ok(hourOfSim < step, `(late in the cycle an hour of world time is ${hourOfSim.toExponential(1)} ms of the sim clock, under its step of ${step.toExponential(1)} ms)`);
}

// 2. The one way in.
{
  const real = momentOf(0.62);
  const open = B.openSlow(B.SHARED, real, MINUTES);
  ok(open.own && !open.paused && open.pace === B.HOUR_S && open.pace === B.START_PACE, 'SANDBOX opens on your own clock at 1 HOUR/S');
  ok(B.simNow(open, real) === real && B.worldSince(open, real) === 0, 'anchored at the live moment');
  ok(B.paceWords(B.askedPace(open, real + 5000, MINUTES)) === '1 HOUR/S' && B.cosmosRate(open, real + 5000, MINUTES) === B.HOUR_S, 'and says 1 HOUR/S');
  ok(B.simNow(B.SHARED, real + 60_000) === real + 60_000 && B.SHARED.pace === 0 && !B.SHARED.own, 'the shared clock (the background everywhere else) runs on as it was');
  ok(B.behindWords(open, real + 60_000, MINUTES).endsWith('BEHIND'), `a minute on, the bar says how far behind LIVE you are (${B.behindWords(open, real + 60_000, MINUTES)})`);
  ok(B.behindWords(B.SHARED, real, MINUTES) === 'LIVE', 'and on the shared clock, LIVE');
  // Opened partway through a glide back, it opens where the glide has got to.
  const glide = B.backToNow({ ...open, anchorSim: real - 60_000 }, real, MINUTES);
  const mid = B.openSlow(glide, real + 1000, MINUTES);
  ok(mid.anchorSim === B.simNow(glide, real + 1000), 'opened during a glide back, from where the glide is');
}

// 3. The rungs.
{
  const words = B.PACES.map((rung) => rung.word);
  ok(JSON.stringify(words) === JSON.stringify(['REAL TIME', '1 MINUTE/S', '1 HOUR/S', '1 DAY/S', '1 WEEK/S', '1 YEAR/S', '10 YEARS/S', '100 YEARS/S', '1,000 YEARS/S', '1 MYR/S']), `the rungs below LIVE: ${words.join(', ')}`);
  ok(B.PACES.every((rung, n) => n === 0 || rung.pace > B.PACES[n - 1].pace) && B.PACES.every((rung) => B.paceWords(rung.pace) === rung.word), 'in order, each saying its own words');
  ok(B.paceWords(2.5 * B.DAY_S) === '2.5 DAYS/S' && B.paceWords(40 * YEAR_S) === '40 YEARS/S', 'and the paces between say theirs');
  const early = B.livePace(momentOf(0.03), MINUTES);
  const dawn = B.livePace(momentOf(0.5), MINUTES);
  ok(early > 0 && dawn > early * 1000, `LIVE's pace moves with the acts (${B.paceWords(early)} early, ${B.paceWords(dawn)} after dawn)`);
  ok(B.livePace(momentOf(0.9), MINUTES) === 0, "and through POINT B's stillness it is still");
}

// 4. The moment never runs back, and moves the universe's age as far as the world time run.
{
  const yearsOf = (sim) => K.yearsAt(fOf(sim));
  for (const [f, pace] of [[0.03, B.HOUR_S], [0.15, 1000 * YEAR_S], [0.5, 1e6 * YEAR_S]]) {
    const real = momentOf(f);
    const clock = B.setPace(B.openSlow(B.SHARED, real, MINUTES), real, pace, MINUTES);
    let last = B.simNow(clock, real);
    let back = 0;
    for (let s = 1; s <= 60; s += 1) {
      const now = B.simNow(clock, real + s * 1000);
      if (now < last) back += 1;
      last = now;
    }
    const ran = (B.worldSince(clock, real + 60_000) / YEAR_S);
    const aged = yearsOf(last) - yearsOf(B.simNow(clock, real));
    // Where the moment's step can hold the minute's world time, the age moved by it to a part in 1e6.
    const holds = ran / K.rateAt(f) * LENGTH > 1e3 * last * Number.EPSILON;
    // (Or to the moment's own step at each end, where that is the coarser.)
    const grain = (2 * last * Number.EPSILON) / ((ran / K.rateAt(f)) * LENGTH);
    ok(back === 0 && (!holds || Math.abs(aged / ran - 1) < Math.max(1e-6, grain)), `at ${B.paceWords(pace)} from ${f}: never back, ${holds ? `aged ${aged.toPrecision(7)} years for ${ran.toPrecision(7)} run` : 'the minute below the moment\'s step (the fine part carries it)'}`);
  }
  // Through POINT B: at 1 MYR/S from just before it, the stillness runs at x1 to the cycle's end, then the next cycle's start.
  // (10 s before it at that pace: a tenth of a thousandth of the cycle.)
  const real = momentOf(C.STILL_FROM - 1e-4);
  const fast = B.setPace(B.openSlow(B.SHARED, real, MINUTES), real, 1e6 * YEAR_S, MINUTES);
  let last = B.simNow(fast, real);
  let back = 0;
  let still = 0;
  const end = C.CYCLE_EPOCH + 301 * LENGTH;
  for (let s = 1; s <= 900; s += 1) {
    const now = B.simNow(fast, real + s * 1000);
    if (now < last) back += 1;
    if (fOf(now) >= C.STILL_FROM && now < end && Math.abs(now - last - 1000) < 1e-3) still += 1;
    last = now;
  }
  const into = fOf(last);
  const crossed = fOf(B.simNow(fast, real)) < C.STILL_FROM && fOf(B.simNow(fast, real + 20_000)) >= C.STILL_FROM;
  ok(crossed && back === 0 && still > 0 && last > end && into > 0 && into < C.STILL_FROM, `through POINT B at x1 (${still} s of stillness), then on from the next cycle's start (f ${into.toFixed(4)} after 15 minutes)`);
}

// 4b. From the cycle's first moment the years run: a pace clock there ages as far as it ran, and in the stillness of POINT B it is
// paused, run on and given another pace with no jump.
{
  for (const pace of [B.HOUR_S, 1e6 * YEAR_S]) {
    const real = momentOf(0);
    const clock = B.setPace(B.openSlow(B.SHARED, real, MINUTES), real, pace, MINUTES);
    const aged = K.yearsAt(fOf(B.simNow(clock, real + 60_000)));
    const ran = (60 * pace) / YEAR_S;
    ok(Math.abs(aged / ran - 1) < 1e-4, `at ${B.paceWords(pace)} from the start, a minute on the universe is as old as the minute ran (${aged.toPrecision(5)} of ${ran.toPrecision(5)} years)`);
    // Across the turn: the next cycle's years count from its own start, not from where the clock was opened.
    const late = momentOf(0.9);
    const over = B.setPace(B.openSlow(B.SHARED, late, MINUTES), late, pace, MINUTES);
    const since = B.simNow(over, late + 0.1 * LENGTH + 2_000);
    const young = K.yearsAt(fOf(since));
    const two = (2 * pace) / YEAR_S;
    ok(since > momentOf(1) && Math.abs(young / two - 1) < 1e-3, `at ${B.paceWords(pace)} opened in POINT B, two seconds past the turn the universe is two seconds' run old (${young.toPrecision(4)} of ${two.toPrecision(4)} years)`);
    const from = momentOf(0.9);
    const open = B.setPace(B.openSlow(B.SHARED, from, MINUTES), from, pace, MINUTES);
    const was = B.simNow(open, from + 20_000);
    const held = B.togglePause(open, from + 20_000);
    const on = B.togglePause(held, from + 50_000);
    const other = B.setPace(on, from + 60_000, B.DAY_S, MINUTES);
    const moved = [B.simNow(held, from + 40_000) - was, B.simNow(on, from + 60_000) - was - 10_000, B.simNow(other, from + 60_000) - was - 10_000, B.simNow(other, from + 65_000) - was - 15_000];
    ok(moved.every((ms) => Math.abs(ms) < 0.01), `at 0.9, ${B.paceWords(pace)}: paused, run on and given another pace with no jump (${moved.map((ms) => ms.toFixed(3)).join(', ')} ms)`);
  }
  // How far from LIVE: no years where there are none.
  const own = B.openSlow(B.SHARED, momentOf(0.5), MINUTES);
  const said = (shown, live) => B.behindWords(B.scrubTo(own, momentOf(live), momentOf(shown)), momentOf(live), MINUTES);
  ok(said(0.99, 0.5) === 'NO SCALE' && /YEARS BEHIND$/.test(said(0.01, 0.5)), `NO SCALE from ONE HORIZON to the turn, years after it (${said(0.99, 0.5)}, ${said(0.01, 0.5)})`);
  ok(said(0.93, 0.5) === '— AHEAD' && said(0.5, 0.95) === '— BEHIND', `no years apart where either has none (${said(0.93, 0.5)}, ${said(0.5, 0.95)})`);
  ok(/YEARS BEHIND$/.test(said(0.4, 0.5)), `years elsewhere (${said(0.4, 0.5)})`);
}

// 5. The other keys.
{
  const real = momentOf(0.4);
  const open = B.setPace(B.openSlow(B.SHARED, real, MINUTES), real, B.DAY_S, MINUTES);
  const live = B.setSpeed(open, real + 10_000, 1);
  ok(live.pace === 0 && live.speed === 1 && B.simNow(live, real + 11_000) - B.simNow(live, real + 10_000) === 1000, 'LIVE leaves the pace: x1 of the shared clock, from where you were');
  const back = B.setPace(live, real + 20_000, B.HOUR_S, MINUTES);
  ok(back.pace === B.HOUR_S && B.worldSince(back, real + 21_000) === 3600, 'and a rung takes you back to a pace, from there');
  const scrubbed = B.scrubTo(open, real + 5000, momentOf(0.2));
  ok(scrubbed.pace === B.DAY_S && B.simNow(scrubbed, real + 5000) === momentOf(0.2) && B.worldSince(scrubbed, real + 6000) === B.DAY_S, 'a scrub keeps the pace, counting again from the moment chosen');
  const held = B.togglePause(open, real + 7000);
  ok(held.paused && B.worldSince(held, real + 99_000) === 7 * B.DAY_S && B.simNow(held, real + 99_000) === B.simNow(held, real + 8000), 'paused, the pace clock holds its count and its moment');
  const sandbox = { on: true, clock: open, tool: 'look' };
  ok(JSON.stringify(B.readSandboxAction(B.sandboxAction(sandbox))) === JSON.stringify(sandbox), 'the sky reads a pace clock back whole');
  const odd = B.readSandboxAction(B.sandboxAction({ ...sandbox, clock: { ...open, pace: 1e40, world: -5 } }));
  ok(odd.clock.pace === B.PACES[B.PACES.length - 1].pace && odd.clock.world === 0, 'and a strange one is made safe');
  // Long at a pace, the count starts again from the moment shown (the fine part then matters to nobody).
  const long = B.togglePause(B.setPace(B.openSlow(B.SHARED, real, MINUTES), real, 1e6 * YEAR_S, MINUTES), real + 60_000);
  ok(long.world === 0 && long.anchorSim === B.simNow(long, real + 60_000), 'after a long run the count starts again from the moment it shows');
}
// 6. REAL TIME and 1 MINUTE/S.
{
  const worst = { real: [], minute: [] };
  let back = 0;
  let moved = true;
  for (const f of [0.001, 0.05, 0.3, 0.6, 0.84, 0.9]) {
    const real = momentOf(f);
    for (const [name, pace, want] of [['real', B.REAL_PACE, 600], ['minute', B.MINUTE_S, 36_000]]) {
      const clock = B.setPace(B.openSlow(B.SHARED, real, MINUTES), real, pace, MINUTES);
      const held = B.togglePause(clock, real + 300_000);
      const on = B.togglePause(held, real + 900_000);
      worst[name].push(Math.max(Math.abs(B.worldSince(clock, real + 600_000) - want), Math.abs(B.worldSince(on, real + 1_200_000) - want)));
      // Every frame of a second moves the count on by its own share: no steps, no standing still, and never back.
      let last = B.worldSince(clock, real + 500_000);
      let lastSim = B.simNow(clock, real + 500_000);
      for (let n = 1; n <= 60; n += 1) {
        const at = real + 500_000 + (n * 1000) / 60;
        const now = B.worldSince(clock, at);
        moved = moved && Math.abs((now - last) / (pace / 60) - 1) < 0.02;
        if (B.simNow(clock, at) < lastSim) back += 1;
        [last, lastSim] = [now, B.simNow(clock, at)];
      }
    }
  }
  ok(Math.max(...worst.real) < 1e-6, `10 real minutes at REAL TIME are 600 world seconds at every moment tried (out by at most ${Math.max(...worst.real).toExponential(1)} s)`);
  ok(Math.max(...worst.minute) < 1e-6, `and at 1 MINUTE/S 10 world hours (out by at most ${Math.max(...worst.minute).toExponential(1)} s)`);
  ok(moved && back === 0, 'each sixtieth of a second moves the world time on by its share, and the moment never runs back');
  const real = momentOf(0.62);
  const at = (pace) => B.setPace(B.openSlow(B.SHARED, real, MINUTES), real, pace, MINUTES);
  ok(at(0).pace === B.REAL_PACE && B.askedPace(at(B.REAL_PACE), real + 5000, MINUTES) === 1, 'nothing goes under real time');
  ok(B.paceWords(1) === 'REAL TIME' && B.paceWords(0.97) === 'REAL TIME' && B.paceWords(1.03) === 'REAL TIME', 'REAL TIME in words, give or take what RUNNING measures');
  ok(B.paceWords(0.5) === '0.5 SECONDS/S' && B.paceWords(12) === '12 SECONDS/S' && B.paceWords(59.8) === '1 MINUTE/S', `and the paces between: ${B.paceWords(0.5)}, ${B.paceWords(12)}, ${B.paceWords(59.8)}`);
  ok(B.slowShare(at(B.REAL_PACE)) === 1 / 3600 && B.slowShare(at(B.MINUTE_S)) === 1 / 60, 'a slow pace is its share of the motion at 1 HOUR/S');
  ok(B.slowShare(B.togglePause(at(B.REAL_PACE), real + 1000)) === 0, 'paused there, the world time stands');
  ok([at(B.HOUR_S), at(B.DAY_S), B.SHARED, B.setSpeed(at(1), real, 10), B.togglePause(at(B.HOUR_S), real)].every((clock) => B.slowShare(clock) === undefined), 'from 1 HOUR/S up, on the shared clock and on LIVE\'s multiples there is none');
  ok(B.backToNow(at(B.REAL_PACE), real + 60_000, MINUTES).own === false, '[ NOW ] leaves it');
  // The world time until what the shared clock reaches in `left` seconds.
  const soon = B.worldUntil(0.62, 180, MINUTES);
  const years = (K.yearsAt(0.62 + 180 / (MINUTES * 60)) - K.yearsAt(0.62)) * YEAR_S;
  ok(Math.abs(soon / years - 1) < 1e-9 && soon > 1e6 * YEAR_S && B.worldUntil(0.62, -180, MINUTES) < 0, `3 minutes off on the shared clock is ${B.spanWords(soon)} of world time`);
  ok(B.worldUntil(0.9, 30, MINUTES) === 30, 'where no years pass, the seconds themselves');
  // A saved scene.
  const loaded = B.loadedClock(real, real - 1000, 1e-9, B.REAL_PACE, MINUTES);
  ok(loaded.pace === B.REAL_PACE && !loaded.paused && B.worldSince(loaded, real + 10_000) === 10, 'a scene saved at REAL TIME comes back at REAL TIME');
  ok(B.loadedClock(real, real, 0, B.MINUTE_S, MINUTES).paused && B.loadedClock(real, real, 10).pace === 0, 'paused stays paused, and a scene with no pace is as it was');
  const read = B.readSandboxAction(B.sandboxAction({ on: true, clock: at(B.REAL_PACE), tool: 'look' }));
  ok(read.clock.pace === B.REAL_PACE, 'and the sky reads the slow pace back');
}
// Near a planet's ground (`ease` about a twelfth) a slow pace slows too, but never under real time.
{
  const [real, minute] = [B.REAL_PACE / B.HOUR_S, B.MINUTE_S / B.HOUR_S];
  ok(B.easedShare(real, 1 / 12) === real && B.easedShare(real, 1) === real && B.easedShare(minute, 1) === minute, 'on the ground REAL TIME stays a second a second');
  ok(Math.abs(B.easedShare(minute, 1 / 12) - minute / 12) < 1e-12 && B.easedShare(minute, 1 / 600) === real && B.easedShare(0, 1 / 12) === 0, 'a minute a second slows as far as real time; paused stays paused');
}

// 7. LIVE slower than the slow rungs (a cycle's first seconds): they stay paces of their own.
{
  const slow = B.rungsAt(0.9);
  ok([B.REAL_PACE, B.MINUTE_S, B.HOUR_S].every((pace) => slow.includes(pace) && B.ownPace(pace, 0.9)), 'with LIVE at 0.9 seconds a second, REAL TIME, 1 MINUTE/S and 1 HOUR/S are still paces of your own');
  ok(slow.every((rung, n) => n === 0 || rung > slow[n - 1]) && slow.includes(0.9) && !B.ownPace(0.9, 0.9) && !B.ownPace(9, 0.9) && !B.ownPace(B.DAY_S, 0.9), 'in order, with LIVE and its multiples among them');
  const fast = B.rungsAt(1e14);
  ok(B.PACES.every((each) => fast.includes(each.pace)) && fast.length === B.PACES.length + B.SPEEDS.length && !B.ownPace(1e14, 1e14), 'and with LIVE far above, the rungs as they were: every pace, then LIVE and its multiples');
}
console.log('check-cyclical-pace: all held');
