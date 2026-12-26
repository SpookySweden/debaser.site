/*
 * FLIGHT SPEED (2026-12-23): flying from star to star in a galaxy works nothing out for what cannot be seen, and draws what it always drew.
 * No clock (a machine's speed is its own): the work is counted, with the kernel of what is round a hole switched off (`ROUNDS`), a picture, over two whole flights (through a spiral's heart, and a long one in a round galaxy):
 *   grains gone through, far stars and faint stars gone through, reads of the galaxy's map, light paths laid round a hole, things placed round it, lines of sight.
 * Asserts: 1. each count is under its limit; 2. with every short cut taken out again (`WHOLE`: as it was before) each is over it, so the limits hold something;
 *   3. the pictures of the two are the same, cell for cell; 4. a short cut that lets go of something seen is caught by that (`WRONG`).
 * Run: npm run checks -- --names check-omega-flight.cjs
 *   by hand: node Temp/check-omega-flight.cjs [--tree <a folder holding app/lib>] (the counts of another tree: `main` before this was red)  [--plants] (each short cut taken out by itself: red)
 */
const { createHash } = require('node:crypto');
const { spawn } = require('node:child_process');
const { loader, home, ROOT } = require('./FLIGHT/fly.cjs');

/** Where the work is counted: a line both the old way and the new have, in the file it is in. */
const COUNTED = {
  grains: ['starfieldplus/body.ts', 'let dx = x[n] - cx;'],
  'far stars': ['starfieldplus/draw-behind.ts', 'const lit = skyOn ? lightOf(sky', 0],
  'faint stars': ['starfieldplus/nightsky.ts', 'const x = way[k * 3];'],
  'map reads': ['cyclical/field.ts', 'const r = Math.hypot(x, z);\n    const ay'],
  'light paths': ['starfieldplus/grand.ts', 'const lapse = Math.sqrt(1 - 1 / far);\n'],
  'things round the hole': ['starfieldplus/around.ts', 'const past = x * grand.ex'],
  'lines of sight': ['starfieldplus/grand.ts', 'LAID.lines += 1;'],
};
/** The most of each, a picture. Between what it takes and what it took. */
// (THE HOLE IS FAR, 2026-12-24: past the heart nothing is bent now but in the few pictures right beside the hole, so of what is worked out for the bend there is next to
// nothing: 0 things placed and 0 lines of sight, where it was 5,853 and 1,844. With the short cuts out it is 27 and 74, and 12 and 132: the limits stand between. As much of it as
// there was is flown too, `OLD`: the same flights by a hole at its old size, under the limits that were.)
const LIMITS = {
  'spiral heart': { grains: 12000, 'far stars': 5000, 'faint stars': 6000, 'map reads': 850, 'light paths': 1.1, 'things round the hole': 10, 'lines of sight': 30 },
  'round long': { grains: 12000, 'far stars': 5000, 'faint stars': 5000, 'map reads': 600, 'light paths': 1.1, 'things round the hole': 5, 'lines of sight': 50 },
};
const OLD = ['starfieldplus/hole-far.ts', '  on: true,', '  on: false,'];
const OLD_LIMITS = {
  'spiral heart': { grains: 12000, 'far stars': 5000, 'faint stars': 6000, 'map reads': 850, 'light paths': 1.1, 'things round the hole': 6700 },
  'round long': { grains: 12000, 'far stars': 5000, 'faint stars': 5000, 'map reads': 600, 'light paths': 1.1, 'things round the hole': 2800, 'lines of sight': 680 },
};
/** The short cuts, each taken out. */
const WHOLE = {
  grains: ['starfieldplus/body.ts', 'outside > 0 ? null :', 'true ? null :'],
  'far stars': ['starfieldplus/in-view.ts', 'if (x * fx + y * fy + z * fz + reach < ahead && ', 'if (false && '],
  'light paths': ['starfieldplus/grand.ts', 'if (!(far > 2 * ALL_WITHIN)) return 0;', 'if (far > 0) return 0;'],
  'light paths of a hole too far to bend': ['starfieldplus/grand.ts', 'if (last >= FADE_TO && far >= FADE_TO) return;', ''],
  'map reads': ['starfieldplus/wisps.ts', '(x, y, z, enough = Infinity) => {', '(x, y, z) => {\n    const enough = Infinity;'],
  'the gas a giant has': ['starfieldplus/draw-gas.ts', 'return gasMost * gasNow + light <= WISPS.floor', 'return false'],
  'things round the hole': ['starfieldplus/around.ts', 'if (!twice || beside) {', 'if (false) {'],
  'lines of sight': ['starfieldplus/grand.ts', 'return room <= 0 ? 0 :', 'return room <= 9 ? 0 :'],
};
/** A short cut that goes too far. */
const WRONG = {
  'a grain in view let go': ['starfieldplus/in-view.ts', '* 1.0001 + 1e-6], l * 4)', '* 0.2 + 1e-6], l * 4)'],
  'what is bent into view let go': ['starfieldplus/grand.ts', '+ grand.ring + GRAND_BESIDE));', '- 0.2));'],
};

if (process.argv[2] === '--one') {
  const [, , , root, name, changes] = process.argv;
  const all = JSON.parse(changes), done = new Set();
  const C = (globalThis.__flightWork = Object.fromEntries(Object.keys(COUNTED).map((k) => [k, 0])));
  const p = home(loader(root, (file, code) => {
    // (The limits were measured with every sun there: which are out decides from how near the hole a flight begins. So they are held still.)
    // (And what is round a hole goes the plain way: its kernel does the same work where none of it is counted.)
    let text = code.replace('SUNS_LIVE = { on: true', 'SUNS_LIVE = { on: false').replace('ROUNDS = { kernel: true', 'ROUNDS = { kernel: false');
    for (const [n, [of, was, now]] of all.entries()) if (of === file && text.includes(was)) { text = text.replace(was, now); done.add(n); }
    for (const [what, [of, line]] of Object.entries(COUNTED)) if (of === file) { if (!text.includes(line)) throw new Error(`the line that counts ${what} is gone from ${file}`); text = text.replace(line, `globalThis.__flightWork[${JSON.stringify(what)}] += 1; ${line}`); }
    return text;
  }), name);
  if (done.size !== all.length) throw new Error('a short cut to take out was not found: ' + JSON.stringify(all.filter((_, n) => !done.has(n)).map((c) => c[1])));
  for (let k = 0; k < 20; k += 1) p.step();
  p.draw();
  p.leave();
  for (const k in C) C[k] = 0;
  const prints = [];
  // (Every fourth picture of it: the whole way, in a quarter of the time.)
  for (let k = 0; k < p.frames; k += 1) { p.step(); if (k % 4 !== 0) continue; p.draw(); prints.push(createHash('sha1').update(new Uint8Array(p.pixels.buffer)).digest('hex').slice(0, 12)); }
  console.log(JSON.stringify({ prints, work: Object.fromEntries(Object.entries(C).map(([k, v]) => [k, Number((v / prints.length).toFixed(2))])) }));
} else {
  const at = process.argv.indexOf('--tree'), root = at < 0 ? ROOT : process.argv[at + 1];
  const play = (name, changes = [], tree = root) => new Promise((done) => { const c = spawn(process.execPath, ['--max-old-space-size=3000', __filename, '--one', tree, name, JSON.stringify(changes)]); let o = '', e = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => (e += d)); c.on('close', (code) => done(code === 0 ? JSON.parse(o) : { error: e.split('\n').find((l) => /Error/.test(l)) ?? 'stopped' })); });
  let bad = 0;
  const say = (ok, text) => { if (!ok) bad += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); };
  const over = (name, work, limits = LIMITS) => Object.entries(limits[name]).filter(([k, most]) => !(work[k] <= most)).map(([k, most]) => `${k} ${work[k]} (at most ${most})`);
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  (async () => {
    const names = Object.keys(LIMITS);
    if (process.argv.includes('--plants')) {
      for (const [what, change] of Object.entries(WHOLE)) {
        const got = await Promise.all([...names.map((n) => play(n, [change])), ...names.map((n) => play(n, [OLD, change]))]);
        const red = names.flatMap((n, i) => [[got[i], LIMITS, ''], [got[i + names.length], OLD_LIMITS, ', the hole at its old size']].flatMap(([g, limits, how]) => (g.error ? [] : over(n, g.work, limits).map((r) => `${n}${how}: ${r}`))));
        say(red.length > 0, `taken out, ${what}: ${red.join('; ') || got.map((g) => g.error ?? 'nothing goes red').join('; ')}`);
      }
    } else {
      const cuts = at >= 0 ? [] : Object.values(WHOLE);
      const [now, was, wrong] = await Promise.all([Promise.all(names.map((n) => play(n))), Promise.all(at >= 0 ? [] : names.map((n) => play(n, cuts))), Promise.all(at >= 0 ? [] : Object.values(WRONG).map((c) => play('spiral heart', [OLD, c])))]);
      // (By a hole at its old size, whose bend fills the sky there: the limits that were, each passed with the short cuts out, and the pictures the same.)
      const [then, thenWas] = at >= 0 ? [[], []] : await Promise.all([Promise.all(names.map((n) => play(n, [OLD]))), Promise.all(names.map((n) => play(n, [OLD, ...cuts])))]);
      then.forEach((got, i) => {
        const n = names[i];
        if (got.error || thenWas[i].error) return say(false, `${n}, the hole at its old size: ${got.error ?? thenWas[i].error}`);
        const red = over(n, got.work, OLD_LIMITS);
        say(red.length === 0 && over(n, thenWas[i].work, OLD_LIMITS).length === Object.keys(OLD_LIMITS[n]).length, `${n}, the hole at its old size: under the limits that were, and past each with the short cuts out ${red.join(', ')} ${JSON.stringify(got.work)}`);
        say(same(got.prints, thenWas[i].prints), `${n}, the hole at its old size: the same pictures either way, cell for cell`);
      });
      names.forEach((n, i) => {
        if (now[i].error) return say(false, `${n}: ${now[i].error}`);
        const red = over(n, now[i].work);
        say(red.length === 0, `${n}: ${red.length === 0 ? 'the work a picture is under every limit' : 'TOO MUCH WORK, ' + red.join(', ')} ${JSON.stringify(now[i].work)}`);
        if (at >= 0) return;
        if (was[i].error) return say(false, `${n}, every short cut taken out: ${was[i].error}`);
        say(over(n, was[i].work).length === Object.keys(LIMITS[n]).length, `${n}: with every short cut taken out every limit is passed ${JSON.stringify(was[i].work)}`);
        say(new Set(now[i].prints).size > 100 && same(now[i].prints, was[i].prints), `${n}: the same ${now[i].prints.length} pictures either way, cell for cell`);
      });
      Object.keys(WRONG).forEach((what, i) => at < 0 && say(!wrong[i].error && !same(wrong[i].prints, then[0].prints), `${what}: ${wrong[i].error ?? 'the pictures say so'}`));
    }
    console.log(bad === 0 ? 'ALL OK' : `${bad} FAILED`);
    process.exit(bad === 0 ? 0 : 1);
  })();
}
