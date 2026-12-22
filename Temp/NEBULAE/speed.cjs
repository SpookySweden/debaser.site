/*
 * NEBULAE's cost to the page, in turns: the old gas (OLD), the new clouds with their helper thread running (NEW), the old again (CONTROL). Run on the laptop
 * (`laptop.cjs`), never on SERVER. Each case in a process of its own, at a real pace (a picture every 16.7 ms), so what the helper takes from the machine counts.
 *   node Temp/NEBULAE/speed.cjs [--rounds 5] [--size 384x216] [--cycle 10] [--places galaxy,beside,within,fly,world,turn]
 */
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const argv = process.argv.slice(2);
const opt = (name, or) => { const i = argv.indexOf(name); return i < 0 ? or : argv[i + 1]; };
const [w, h] = opt('--size', '384x216').split('x').map(Number), cycle = Number(opt('--cycle', 10));
const one = opt('--one', null);
if (one === null) {
  if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
  const rounds = Number(opt('--rounds', 5));
  console.log(`${w} x ${h} dots, CYCLE ${cycle}, DETAIL HIGH; ms a frame (one step and one picture), the middle of ${rounds} rounds in turns\n`);
  console.log('| place | OLD middle | NEW middle | CONTROL middle | OLD slow (1 in 20) | NEW slow | CONTROL slow | OLD worst | NEW worst | CONTROL worst | over 16.7: OLD NEW CONTROL |\n|---|---|---|---|---|---|---|---|---|---|---|');
  for (const place of opt('--places', 'galaxy,beside,within,turn,fly,world').split(',')) {
    const got = { old: [], new: [], again: [] };
    for (let n = 0; n < rounds; n += 1) for (const which of n % 2 ? ['again', 'new', 'old'] : ['old', 'new', 'again']) {
      const r = spawnSync(process.execPath, ['--max-old-space-size=2500', __filename, '--one', `${place}:${which === 'new' ? 1 : 0}`, '--size', `${w}x${h}`, '--cycle', String(cycle)], { encoding: 'utf8', timeout: 180000 });
      try { got[which].push(JSON.parse(r.stdout.trim().split('\n').pop())); } catch { console.log(`(${place} ${which}: ${String(r.stderr).split('\n').find((l) => /rror/.test(l)) ?? 'nothing said'})`); }
    }
    const med = (v) => [...v].sort((a, b) => a - b)[v.length >> 1] ?? NaN;
    const col = (k) => ['old', 'new', 'again'].map((q) => med(got[q].map((g) => g[k])).toFixed(1)).join(' | ');
    console.log(`| ${place} | ${col('mid')} | ${col('slow')} | ${col('worst')} | ${['old', 'new', 'again'].map((q) => med(got[q].map((g) => g.over))).join(' ')} of ${got.old[0]?.n} |`);
    console.log(`  (rounds, middle: old ${got.old.map((g) => g.mid.toFixed(2)).join(' ')} | new ${got.new.map((g) => g.mid.toFixed(2)).join(' ')} | control ${got.again.map((g) => g.mid.toFixed(2)).join(' ')}; new: ours alone ${got.new.map((g) => g.ours).join(' ')}, at the worst ${got.new.map((g) => g.oursWorst).join(' ')}; while the helper works (pictures, middle) ${got.new.map((g) => g.whileItWorks.join(' of ')).join(', ')}; rests ${got.new.map((g) => g.whileItRests.join(' of ')).join(', ')}; ${JSON.stringify(got.new[0]?.seen)})`);
  }
} else (async () => {
  const { home, clouds, lookAt, thread, ROOT } = require('./fly.cjs');
  const { loader } = require('./loader.cjs');
  const [place, on] = one.split(':');
  const L = loader(ROOT), Y = L.of('starfieldplus/nebula/live.ts');
  // (How much of a picture is ours, and how the pictures go while the helper works and while it rests.)
  let out = 0, own = 0;
  const busy = [], idle = [], ours = [], asks = new Map(), told = [];
  L.of('starfieldplus/nebula/helper.ts').nebulaThread.start = () => { const w = thread.start(ROOT), post = w.postMessage; w.postMessage = (m) => { if (m.type === 'hush') return post(m); out += 1; asks.set(m.id, [m.type === 'look' ? `look of ${m.parts.length} (${m.parts.map((p) => p.block.side)}), ${m.frames.reduce((n, q) => n + q.w * q.h, 0)} lines` : m.type, thread.now()]); post(m); }; const it = { ...w }; Object.defineProperty(it, 'onmessage', { set: (h) => { w.onmessage = h === null ? null : (e) => { out -= 1; const a = asks.get(e.data.id); if (a) told.push([a[0], thread.now() - a[1]]); h(e); }; } }); return it; };
  const drawn = Y.drawNebulae;
  Y.drawNebulae = (...a) => { const t = thread.now(), r = drawn(...a); own = thread.now() - t; return r; };
  Y.NEBULAE.on = on === '1';
  const p = home(L, { w, h, minute: 24, cycle }), g = p.sky(), all = clouds(p)(24 / 60).filter((n) => n.kind === 'birth').sort((a, b) => b.suns.length - a.suns.length), it = all[0];
  const by = (n) => g.systems.map((s, k) => [Math.hypot(s.x - n.x, s.y - n.y, s.z - n.z) / n.size, k]).sort((a, b) => a[0] - b[0]);
  const at = place === 'beside' || place === 'fly' ? by(it).find(([d]) => d > 1.6)[1] : place === 'galaxy' ? by(it).find(([d]) => d > 1.6)[1] : it.sun;
  const rocky = (s) => s.planets.findIndex((q) => q.radius <= 0.36);
  const sun = place === 'world' ? by(it).find(([d, k]) => d < 1 && rocky(g.systems[k]) >= 0)?.[1] ?? it.sun : at;
  const go = (k, planet = -1) => p.P.goTo(g, k, p.gv(), planet);
  const took = [];
  let last = thread.now();
  const frame = async (count) => {
    const now = thread.now();
    const ms = Math.max(1, Math.min(50, now - last));
    last = now;
    const t = thread.now();
    p.step(ms);
    p.draw();
    const spent = thread.now() - t;
    if (count) { took.push(spent); ours.push(own); (out > 0 ? busy : idle).push(spent); }
    await new Promise((r) => (spent < 15.5 ? setTimeout(r, 15.5 - spent) : setImmediate(r)));
  };
  go(sun, place === 'world' ? rocky(g.systems[sun]) : -1);
  for (let n = 0; n < 600 && !(g.visit?.arrive >= 1); n += 1) await frame(false);
  if (place === 'galaxy') { g.visit.zoom = g.visit.shown = L.of('starfieldplus/framing.ts').zoomMost(g, g.visit, p.gv()) ** 0.85; Object.assign(g.visit, { pitch: -0.9, yaw: 0.6 }); }
  else if (place !== 'world') { g.visit.zoom = g.visit.shown = 0.05; lookAt(p, it); }
  for (let n = 0; n < 240; n += 1) await frame(false);
  if (place === 'fly') go(by(all[1]).find(([d]) => d > 0.3)[1]);
  for (let n = 0; n < 420; n += 1) { if (place === 'turn') g.visit.yaw += 0.02; await frame(true); }
  const s = [...took].sort((a, b) => a - b);
  const middle = (v) => Number(([...v].sort((a, b) => a - b)[v.length >> 1] ?? 0).toFixed(2));
  if (process.argv.includes('--say')) console.log(told.slice(-14).map(([a, b]) => `${a}: ${b.toFixed(0)} ms`).join('\n'));
  console.log(JSON.stringify({ ours: middle(ours), oursWorst: Number(Math.max(...ours).toFixed(2)), whileItWorks: [busy.length, middle(busy)], whileItRests: [idle.length, middle(idle)], mid: s[s.length >> 1], slow: s[Math.floor(s.length * 0.95)], worst: s[s.length - 1], over: s.filter((q) => q > 16.7).length, n: s.length, seen: Y.NEBULAE_SEEN }));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
