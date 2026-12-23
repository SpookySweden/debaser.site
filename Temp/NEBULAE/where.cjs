/* Where a picture's time goes as you fly from star to star: every stage of the page, and each part of the clouds', the old gas against the new (never on SERVER).
 *   node Temp/NEBULAE/where.cjs [size=384x216] [cycle=10] [rounds=3] [place=fly|within] */
const os = require('node:os'), { spawnSync } = require('node:child_process');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
const med = (v, at = 0.5) => [...v].sort((a, b) => a - b)[Math.floor(v.length * at)] ?? 0;
if (opt.on === undefined) {
  const got = [[], []];
  for (let n = 0; n < Number(opt.rounds ?? 3); n += 1) for (const on of n % 2 ? [1, 0] : [0, 1]) { const r = spawnSync(process.execPath, [__filename, ...process.argv.slice(2), `on=${on}`], { encoding: 'utf8' }); try { got[on].push(JSON.parse(r.stdout.trim().split('\n').pop())); } catch { console.log(r.stderr.slice(0, 600)); } if (/SPIKES/.test(r.stderr)) console.log(r.stderr.slice(r.stderr.indexOf('SPIKES')).slice(0, 1500)); }
  const names = [...new Set(got.flat().flatMap((g) => Object.keys(g)))];
  console.log('| what | old | new |\n|---|---|---|');
  for (const k of names) console.log(`| ${k} | ${got.map((l) => l.map((g) => (g[k] ?? 0).toFixed(2)).join(' ')).join(' | ')} |`);
} else (async () => {
  const { home, clouds, lookAt, thread, ROOT } = require('./fly.cjs');
  const [w, h] = (opt.size ?? '384x216').split('x').map(Number);
  const L = require('./loader.cjs').loader(ROOT), Y = L.of('starfieldplus/nebula/live.ts'), K = L.of('starfieldplus/nebula/kept.ts');
  let out = 0;
  L.of('starfieldplus/nebula/helper.ts').nebulaThread.start = () => { const t = thread.start(ROOT), post = t.postMessage; t.postMessage = (m, x) => { if (m.type !== 'hush') out += 1; post(m, x); }; const it = { ...t }; Object.defineProperty(it, 'onmessage', { set: (f) => { t.onmessage = f === null ? null : (e) => { out -= 1; f(e); }; } }); return it; };
  Y.NEBULAE.on = opt.on === '1';
  const now = {}, all = {};
  const time = (mod, name, as = name) => { const was = mod[name]; if (typeof was !== 'function') return; mod[name] = (...a) => { const t = thread.now(), r = was(...a); now[as] = (now[as] ?? 0) + thread.now() - t; return r; }; };
  for (const [f, n] of [['draw-behind', 'drawBehind'], ['draw-gas', 'drawGas'], ['draw-systems', 'drawSystems'], ['draw-added', 'addBodies'], ['draw-bodies', 'drawBodies'], ['draw-last', 'drawLast'], ['nebulae', 'drawClouds'], ['nebulae', 'drawWisps'], ['wisps', 'stepWisps'], ['bloom', 'bloomDraw'], ['bloom', 'bloomSun']]) time(L.of(`starfieldplus/${f}.ts`), n);
  let lays = []; const laid = K.lay; K.lay = (...a) => { const t = thread.now(), n = laid(...a); lays.push(`${a[4].length === 1 ? `${a[4][0].w}` : `${a[4].length}x${a[4][0].w}`}:${n}/${a[11] ?? 1}:${(thread.now() - t).toFixed(1)}`); return n; };
  time(L.of('cyclical/nebula-deal.ts'), 'standingAt'); time(L.of('cyclical/nebula-hookup.ts'), 'joinNebulae'); time(K, 'within'); time(L.of('starfieldplus/nebula/helper.ts'), 'createHelper'); time(Y, 'drawNebulae'); time(Y, 'throughNebulae'); time(K, 'lay'); time(K, 'putSheet'); time(K, 'turnInto');
  const p = home(L, { w, h, minute: 24, cycle: Number(opt.cycle ?? 10) }), g = p.sky(), list = clouds(p)(24 / 60).filter((n) => n.kind === 'birth').sort((a, b) => b.suns.length - a.suns.length), it = list[0];
  const by = (n) => g.systems.map((s, k) => [Math.hypot(s.x - n.x, s.y - n.y, s.z - n.z) / n.size, k]).sort((a, b) => a[0] - b[0]);
  let last = thread.now(), over = 0; const spikes = [];
  const frame = async (count) => {
    const t0 = thread.now(), ms = Math.max(1, Math.min(50, t0 - last));
    last = t0;
    for (const k of Object.keys(now)) now[k] = 0;
    const busy = out > 0;
    p.step(ms);
    const t1 = thread.now();
    p.draw();
    const t2 = thread.now();
    if (count) { now.step = t1 - t0; now.draw = t2 - t1; now.all = t2 - t0; now[busy ? 'all, helper at work' : 'all, helper at rest'] = t2 - t0; for (const [k, v] of Object.entries(now)) (all[k] ??= []).push(v); if (t2 - t0 > 16.7) over += 1; if (now.drawNebulae > 4) spikes.push(Object.fromEntries(['drawNebulae', 'standingAt', 'lay', 'putSheet', 'turnInto', 'within'].map((k) => [k, Number((now[k] ?? 0).toFixed(1))]).concat([['at', all.all?.length ?? 0], ['lays', lays.join(' ')]]))); lays = []; now['all, helper at work'] = now['all, helper at rest'] = undefined; delete now['all, helper at work']; delete now['all, helper at rest']; }
    await new Promise((r) => (t2 - t0 < 15.5 ? setTimeout(r, 15.5 - t2 + t0) : setImmediate(r)));
  };
  p.P.goTo(g, opt.place === 'within' ? it.sun : by(it).find(([d]) => d > 1.6)[1], p.gv());
  for (let n = 0; n < 600 && !(g.visit?.arrive >= 1); n += 1) await frame(false);
  g.visit.zoom = g.visit.shown = 0.05; lookAt(p, it);
  for (let n = 0; n < 240; n += 1) await frame(false);
  if (opt.place !== 'within') p.P.goTo(g, by(list[1]).find(([d]) => d > 0.3)[1], p.gv());
  for (let n = 0; n < 420; n += 1) await frame(true);
  const said = { over };
  for (const [k, v] of Object.entries(all)) { said[k] = med(v); if (['all', 'drawNebulae', 'drawGas', 'drawSystems', 'step'].includes(k)) said[`${k}, slow`] = med(v, 0.95); }
  said['pictures with the helper at work'] = all['all, helper at work']?.length ?? 0;
  if (spikes.length > 0) console.error(`SPIKES ${spikes.length}: ${JSON.stringify(spikes.slice(0, 12))}`);
  console.log(JSON.stringify(said));
  process.exit(0);
})();
