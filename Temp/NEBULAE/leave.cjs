/*
 * NEBULAE: what the clouds cost as you fly out of a galaxy's heart (TO THE HEART, then WIDE three times): 150 pictures each while leaving, once arrived and standing by the hole.
 *   node Temp/NEBULAE/leave.cjs [tree=<folder with app/lib>] [name=new] [on=1] [cell=5] [rounds=1] [screen=1920x1080]     the helper answers in a thread of its own, at a real pace
 */
const { home, thread, ROOT } = require('./fly.cjs'), { loader } = require('./loader.cjs');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), cell = Number(opt.cell ?? 5), [w, h] = (opt.screen ?? '1920x1080').split('x').map((n) => Math.floor(Number(n) / cell));
const tree = opt.tree ?? ROOT, L = loader(tree), Y = L.of('starfieldplus/nebula/live.ts');
L.of('starfieldplus/nebula/helper.ts').nebulaThread.start = () => thread.start(tree);
Y.NEBULAE.on = opt.on !== '0';
const now = {}, mid = (v, at = 0.5) => [...v].sort((a, b) => a - b)[Math.floor(v.length * at)] ?? 0;
for (const [f, n] of [['nebula/live', 'drawNebulae'], ['nebulae', 'drawClouds'], ['nebulae', 'drawWisps'], ['draw-gas', 'drawGas']]) { const m = L.of(`starfieldplus/${f}.ts`), was = m[n]; m[n] = (...a) => { const t = thread.now(), r = was(...a); now[n] = (now[n] ?? 0) + thread.now() - t; return r; }; }
(async () => {
  const p = home(L, { w, h, minute: 24, cycle: 10, changes: { cell } }), D = L.of('cyclical/structure.ts');
  let last = thread.now(), sets = null;
  const frame = async () => { const t = thread.now(), ms = Math.max(1, Math.min(50, t - last)); last = t; for (const k of Object.keys(now)) now[k] = 0; p.step(ms); p.draw(); const all = thread.now() - t; if (sets !== null) { (sets.all ??= []).push(all); for (const [k, v] of Object.entries(now)) (sets[k] ??= []).push(v); } await new Promise((r) => (all < 15.5 ? setTimeout(r, 15.5 - all) : setImmediate(r))); };
  const run = async (n) => { for (let k = 0; k < n; k += 1) await frame(); };
  const seen = {};
  const watch = async (what, n) => { sets = seen[what] ??= {}; await run(n); sets = null; };
  for (let r = 0; r < Number(opt.rounds ?? 1); r += 1) {
    p.act(D.TO_HEART); await run(420);
    await watch('standing by the hole', 150);
    for (let k = 0; k < 3; k += 1) p.act('wide');
    await watch('leaving', 150); await run(180); await watch('arrived', 150);
  }
  for (const [what, s] of Object.entries(seen)) console.log(`${opt.name ?? 'new'} cell ${cell} | ${what} | ${['all', 'drawGas', 'drawNebulae', 'drawClouds', 'drawWisps'].filter((k) => s[k]).map((k) => `${k} ${mid(s[k]).toFixed(2)} / ${mid(s[k], 0.95).toFixed(2)}`).join(' | ')} | ${JSON.stringify(Y.NEBULAE_SEEN)}`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
