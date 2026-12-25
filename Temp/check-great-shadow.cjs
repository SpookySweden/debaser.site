/**
 * THE GREAT SHADOW IN THE LINE (docs/lanes/great-shadow/BRIEF.md), claim by claim, each with faults planted for it (--plants: every one must be seen red). In the bench's browser, without a graphics card.
 * It reads app/lib/backdrops/starfieldplus/terrain/round/far.ts, shade.ts, shade-words.ts, round.ts, near.ts, words.ts.
 *   RAY    at the town, far from the one prepared landing, with no near things made there, the land's shade agrees with a ray walked step by step over the same heights at 96 of 100 places out to 9 km, at three suns
 *   GOES   twenty kilometres sideways (a frame is left after eleven), and down from 2.6 km: no picture without shade once it is in, and nobody sees the frame change: no more places fall otherwise from one picture to the next than while it stays
 *   node Temp/check-great-shadow.cjs [--only RAY] [--plants]
 */
process.env.ROUND_WORLD ??= 'temperate:8';
const { spawn } = require('node:child_process'), T = require('./great-shadow/stand.cjs'), { S } = T;
const args = process.argv.slice(2), opt = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? null : args[i + 1]; }, share = (a, b) => `${((100 * a) / b).toFixed(1)} in 100`;
const PLANTS = [
  { red: 'RAY', what: 'the old switch-off, 30 km from the landing', at: [['round/round.ts', '(eye.up ?? 0) < HIGHEST && this.near?.shadows !== false', '(eye.up ?? 0) < HIGHEST && this.near?.shadows !== false && (this.near === null || this.near.told.near)']] },
  { red: 'RAY', what: 'the frame told a sample aside', at: [['round/far.ts', 'dot(this.from, v) - (k === 2 ? RADIUS + base : 0)', 'dot(this.from, v) + (k === 2 ? -RADIUS - base : 200)']] },
  { red: 'GOES', what: 'the last frame read as if it were the new one', at: [['round/far.ts', 'A === B ? Number(i === j) : dot(B.F[i], A.F[j])', 'Number(i === j)'], ['round/far.ts', 'A === B ? 0 : dot(B.F[i], A.F[2]) * (RADIUS + A.base) - (i === 2 ? RADIUS + B.base : 0)', '0']] },
  { red: 'GOES', what: 'the old thrown away when a frame is begun', at: [['round/far.ts', 'if (g !== this.frame) { this.frame = g;', 'if (g !== this.frame) { this.frame = g; this.now = this.was = null;']] },
];
const on = async (plants, f, ...a) => { const st = await S.stage({ plants, proof: true, more: T.more, list: [] }); try { return await st.run(f, ...a); } finally { await st.close(); } };
const town = T.TOWN, home = T.unit(town.at), look = (az, high) => S.lookFor(T.lightOn(town, high, az));
const CLAIMS = {
  async RAY(plants) { const e = T.eyeOn(town), suns = [[town.sun, 8], [230, 14], [330, 25]].map(([az, high]) => ({ say: `sun at ${high} from ${az}`, sun: look(az, high).sun })), r = await on(plants, 'ray', look(town.sun, 8), e, home, suns), t = r.map((o) => `${o.say}: ${share(o.off, o.of)} of ${o.of} otherwise, ${share(o.shade, o.of)} in shade ${JSON.stringify(o.by)}`).join('; '); if (r.some((o) => o.off > 0.04 * o.of || o.on < 0.99 || o.grass > 0.01) || !r.some((o) => o.shade > 0.15 * o.of)) throw new Error(t); return t; },
  async GOES(plants, part) { const N = 200, eyes = Array.from({ length: N }, (_, k) => part === 0 ? T.eyeAt(T.there(home, 0, 20000 * (k / (N - 1))), town.height, 200, town.look, -5) : T.eyeOn(town, 2550 * (20 / 2550) ** (k / (N - 1)), -20)), r = await on(plants, 'goes', look(town.sun, 12), eyes), t = `${part ? 'down' : 'sideways'}: ${r.without} pictures of ${r.n} without shade, ${r.frames} frames changed, at the most ${share(r.most, 1)} of the places fall otherwise from one picture to the next (picture ${r.at})`; if (r.without > 0 || r.most > 0.02 || (part === 0 && r.frames < 1)) throw new Error(t); return t; },
};
const PARTS = { RAY: 1, GOES: 2 };
if (opt('one')) (async () => { const [name, part, plant] = opt('one').split(','), P = plant === '' ? null : PLANTS[+plant]; let r; try { r = { ok: true, t: await CLAIMS[name](P?.at ?? [], +part) }; } catch (e) { r = { ok: false, t: String(e.message ?? e).split('\n')[0].slice(0, 900) }; } process.send(r); process.disconnect(); process.exit(0); })();
else (async () => {
  const only = opt('only')?.split(',') ?? Object.keys(CLAIMS), t0 = Date.now(), jobs = []; let bad = 0; if (args.includes('--plants')) PLANTS.forEach((P, k) => { if (only.includes(P.red)) jobs.push([P.red, P.part ?? 0, k]); }); else for (const n of only) for (let k = 0; k < PARTS[n]; k += 1) jobs.push([n, k, '']); if (jobs.length === 0) throw new Error('nothing to look at');
  await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, async () => { while (jobs.length) { const j = jobs.shift(), t = Date.now(), r = await new Promise((ok) => { let said = null; const c = spawn(process.execPath, [__filename, '--one', j.join(',')], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); c.on('message', (m) => { said = m; }); c.on('exit', () => ok(said ?? { ok: false, t: 'it ended without a word' })); }), s = `(${((Date.now() - t) / 1000).toFixed(0)} s)`;
    if (j[2] === '') { if (!r.ok) bad += 1; console.log(`${r.ok ? 'ok  ' : 'RED '} ${`${j[0]} ${j[1] + 1}/${PARTS[j[0]]}`.padEnd(10)} ${r.t} ${s}`); } else { const lame = !r.ok && /^not once in|ended without|is not a function|Error:|plant found/.test(r.t); if (r.ok || lame) bad += 1; console.log(`${lame ? 'NOT PLANTED' : r.ok ? 'NOT SEEN' : 'caught  '} ${j[0].padEnd(7)} ${PLANTS[j[2]].what}: ${r.t} ${s}`); } } })); console.log(bad === 0 ? `all hold, ${((Date.now() - t0) / 1000).toFixed(0)} s` : `${bad} do not hold`); process.exit(bad === 0 ? 0 : 1);
})();
