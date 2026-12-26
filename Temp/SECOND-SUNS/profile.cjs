/*
 * THE EVENING's cost, line by line: the same moving pictures with its switch off and on, by the engine's own sampling profiler; what each function and line of the ground's drawing took a picture, and how much more with it on.
 *   node Temp/SECOND-SUNS/profile.cjs [--place 0] [--size 384x216] [--frames 400] [--kept] [--second: with the evening on in both, its second sun off and on]     (alone on the machine; after a build, or it builds)
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { Session } = require('node:inspector/promises');
const { build, open, stand, PLACES, TMP } = require('./laptop.cjs');
const opt = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
(async () => {
  const out = path.join(TMP, 'second-suns-out'), [W, H] = opt('size', '384x216').split('x').map(Number), frames = Number(opt('frames', '400')), p = PLACES[Number(opt('place', '0'))];
  if (!process.argv.includes('--kept')) await build(null, out);
  const sets = [];
  for (const on of [false, true]) { const second = process.argv.includes('--second'), M = open(out, second && !on ? [require('./parts.cjs').two[0][1]] : []); M.AIR.EVENING.on = on || second; const s = stand(M, p, W, H, false); for (let n = 0; n < 120; n += 1) s.frame(n, true); sets.push({ on, s, fn: new Map(), line: new Map(), ms: 0, n: 0 }); }
  const session = new Session(); session.connect(); await session.post('Profiler.enable'); await session.post('Profiler.setSamplingInterval', { interval: 200 });
  for (let turn = 0; turn < 4; turn += 1) for (const q of turn % 2 ? [...sets].reverse() : sets) {
    await session.post('Profiler.start');
    for (let n = 0; n < frames / 4; n += 1) { const [, ground] = q.s.frame((turn * frames) / 4 + n, true); q.ms += ground; q.n += 1; }
    const { profile } = await session.post('Profiler.stop');
    const by = new Map(profile.nodes.map((x) => [x.id, x]));
    const took = new Map(); profile.samples.forEach((id, i) => took.set(id, (took.get(id) ?? 0) + profile.timeDeltas[i] / 1000));
    for (const [id, ms] of took) {
      const x = by.get(id), f = path.basename(x.callFrame.url), name = `${f} ${x.callFrame.functionName || '(anonymous)'}:${x.callFrame.lineNumber + 1}`;
      q.fn.set(name, (q.fn.get(name) ?? 0) + ms);
      const ticks = x.positionTicks ?? [], all = ticks.reduce((a, t) => a + t.ticks, 0);
      if (/^(globe|sunair)\.js/.test(f)) for (const t of ticks) { const key = `${f}:${t.line}`; q.line.set(key, (q.line.get(key) ?? 0) + (ms * t.ticks) / all); }
    }
  }
  const [off, on] = sets, per = (q, m, k) => (m.get(k) ?? 0) / q.n;
  console.log(`PROFILE ${p.name}, ${W}x${H}, moving: the ground's drawing ${(off.ms / off.n).toFixed(2)} ms off, ${(on.ms / on.n).toFixed(2)} on`);
  const list = (what, m, most) => [...new Set([...off[m].keys(), ...on[m].keys()])].map((k) => [k, per(off, off[m], k), per(on, on[m], k)]).sort((a, b) => (b[2] - b[1]) - (a[2] - a[1])).filter(([, a, b], i, l) => i < most || i >= l.length - 5).forEach(([k, a, b]) => {
    let text = ''; if (m === 'line') { const [f, l] = k.split(':'); text = fs.readFileSync(path.join(out, 'backdrops/starfieldplus/terrain', f), 'utf8').split('\n')[l - 1]?.trim().slice(0, 130) ?? ''; }
    console.log(`${what} ${(b - a >= 0 ? '+' : '') + (b - a).toFixed(3)}  ${a.toFixed(3)} > ${b.toFixed(3)}  ${k}  ${text}`);
  });
  list('FN', 'fn', 22); list('LINE', 'line', 45);
})();
