/* Where the time of `cost-december.cjs` goes, by function: node Temp/ending/prof-december.cjs <name> on --at 46 [--n 4100] (needs cost-december.cjs beside it). Milliseconds of its own a picture, the dearest twenty-two. */
'use strict';
const { Session } = require('node:inspector');
const path = require('node:path');
const s = new Session();
s.connect();
s.post('Profiler.enable');
s.post('Profiler.setSamplingInterval', { interval: 500 });
s.post('Profiler.start');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const pictures = Number(opt('pictures', 150)) + 30;
require(path.join(__dirname, 'cost-december.cjs'));
s.post('Profiler.stop', (error, { profile }) => {
  if (error) throw error;
  const own = new Map();
  const of = new Map(profile.nodes.map((n) => [n.id, n]));
  const up = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  // (What the helpers work out is not counted: it is under `ringsHand` or `dustHand`.)
  const helper = new Map();
  const under = (id) => { if (id === undefined) return false; if (helper.has(id)) return helper.get(id); const f = of.get(id).callFrame; const yes = /job|structuredClone/.test(f.functionName) || /-hand\.ts|mass-rings-hand|mass-dust-hand/.test(f.url) || under(up.get(id)); helper.set(id, yes); return yes; };
  let [helped, render] = [0, 0];
  const inside = new Map();
  const drawn = (id) => { if (id === undefined) return false; if (inside.has(id)) return inside.get(id); const yes = /^(render|step)$/.test(of.get(id).callFrame.functionName) || drawn(up.get(id)); inside.set(id, yes); return yes; };
  profile.samples.forEach((id, k) => {
    const ms = profile.timeDeltas[k] / 1000;
    if (!drawn(id)) { helped += ms; return; }
    render += ms;
    const { functionName, lineNumber } = of.get(id).callFrame;
    const key = `${functionName || 'nameless'}:${lineNumber + 1}`;
    own.set(key, (own.get(key) ?? 0) + ms);
  });
  console.log(`PROF ${process.argv[2]} ${(render / pictures).toFixed(1)} ms a picture in step and render; elsewhere ${(helped / pictures).toFixed(1)} (making the world, helpers)`);
  for (const [key, ms] of [...own].sort((a, b) => b[1] - a[1]).slice(0, 22)) console.log(`PROF ${process.argv[2]}   ${(ms / pictures).toFixed(2)}  ${key}`);
});
