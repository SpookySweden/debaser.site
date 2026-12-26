// @serial: measures speed. A STEADY RULER for small mends: the ride among the clouds in Node, with the threads' stand-in (`gas-way/stand.cjs`: the same picture every time), copies by turns, each picture by its quickest over the rounds.
//   node Temp/gas-air/steady.cjs <another copy's folder> [k p] [--rounds 5] [--from 0.03 --to 0.006]        ms a picture: middle / one in twenty / worst. Half a minute. (The stand-in's own work isn't counted.)
'use strict';
const path = require('node:path'), { fork } = require('node:child_process'), args = process.argv.slice(2), take = (name, or) => { const at = args.indexOf(name); return at < 0 ? or : args.splice(at, 2)[1]; };
const one = take('--one', null), rounds = +take('--rounds', '5'), from = +take('--from', '0.03'), to = +take('--to', '0.006'), [other, k = '0', p = '3'] = one === null ? args : ['', ...args];
if (one !== null) {
  const P = require(path.join(one, 'Temp/gas-way/page.cjs')), { world, kit, engine, WAY } = P, SEE = kit.of('seeing', 'looking.ts'), stand = require(path.join(one, 'Temp/gas-way/stand.cjs'))(kit);
  WAY.GAS_WAY.on = true; const w = P.open(600, 323), state = world.follow(w, +k, +p), px = new Uint32Array(600 * 323); P.ready(state, +k, +p);
  const pic = () => { stand(state); const t = performance.now(); world.run(w, state, 1); SEE.seeThrough(w.values); px.fill(0); engine.render(state, w.values, px, kit.palette, w.env); SEE.seeThrough(null); return performance.now() - t; };
  for (let n = 0; n < 190; n += 1) pic(); state.visit.zoom = from; for (let n = 0; n < 120; n += 1) pic();
  const ride = () => { const out = []; for (const way of ['zoom-in', 'zoom-out']) for (let n = 0; n < 40; n += 1) { const z = state.visit.zoom; if (way === 'zoom-in' ? z <= to : z >= from) break; P.act(w, state, way); for (let i = 0; i < 10; i += 1) out.push(pic()); } for (let i = 0; i < 30; i += 1) pic(); return out; };
  ride(); process.on('message', () => process.send(ride())); process.send('here');
} else (async () => {
  const sides = [path.resolve(other), path.join(__dirname, '../..')].map((root) => ({ root, rides: [], it: fork(__filename, [k, p, '--one', root, '--from', from, '--to', to].map(String)) })), said = (s) => new Promise((r) => s.it.once('message', r));
  await Promise.all(sides.map(said)); for (let n = 0; n < rounds; n += 1) for (const s of n % 2 ? [...sides].reverse() : sides) { const back = said(s); s.it.send('ride'); s.rides.push(await back); }
  const say = (a) => { const s = [...a].sort((x, y) => x - y); return [s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]].map((v) => v.toFixed(2)).join(' / '); };
  for (const [n, s] of sides.entries()) { s.it.kill(); const least = s.rides[0].map((_, i) => Math.min(...s.rides.map((r) => r[i] ?? Infinity))); console.log(`${n ? 'here     ' : 'the other'} HOME ${k} ${p}, ${least.length} pictures: ${say(least)}`); }
})();
