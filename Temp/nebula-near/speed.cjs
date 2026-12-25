/*
 * WHAT IT COSTS THE PAGE: the same flight into a cloud and out, live (`met` off) and new in turns, the clouds' helper in a thread of its own at work, at a true 60 pictures a second. Only the drawing is timed. Never judged on a rented computer.
 *   node Temp/nebula-near/speed.cjs [met=near,inside] [cycle=10] [say=1] [windows=384x216,480x258,600x323] [turns=2]
 *   on the laptop: node Temp/NEBULAE/laptop.cjs -- ../nebula-near/speed.cjs
 * The bar: the middle picture under 14 ms, one in twenty under 18, none over 35: on the way in, inside, and out.
 */
const os = require('node:os'), path = require('node:path'), { spawnSync } = require('node:child_process');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const at = (l, p) => { const s = [...l].sort((a, b) => a - b); return s.length === 0 ? 0 : s[Math.min(s.length - 1, Math.floor(s.length * p))]; }, PARTS = ['the way in', 'inside', 'the way out'];
if (opt.one === undefined) {
  console.log(`${os.cpus()[0].model.trim()}, ${os.cpus().length} threads`);
  for (const size of (opt.windows ?? '384x216,480x258,600x323').split(',')) {
    const got = { live: PARTS.map(() => []), new: PARTS.map(() => []) };
    for (let n = 0; n < Number(opt.turns ?? 2); n += 1) for (const k of n % 2 === 0 ? ['live', 'new'] : ['new', 'live']) {
      const r = spawnSync(process.execPath, [__filename, 'one=1', `size=${size}`, `met=${k === 'live' ? '' : opt.met ?? 'near,inside'}`, ...['cycle', 'which', 'stand'].filter((q) => opt[q] !== undefined).map((q) => `${q}=${opt[q]}`)], { encoding: 'utf8', timeout: 240000, maxBuffer: 1 << 26 });
      if (opt.say === '1') console.log(r.stderr.trim());
      if (r.status !== 0) { console.log(`${size} ${k}: NOT MEASURED: ${r.stderr.slice(0, 400)}`); process.exit(1); }
      JSON.parse(r.stdout.trim().split('\n').pop()).forEach((l, q) => got[k][q].push(...l));
    }
    PARTS.forEach((part, q) => console.log(`${size.padEnd(8)} ${part.padEnd(12)} ${['live', 'new'].map((k) => `${k}: middle ${at(got[k][q], 0.5).toFixed(1)}, one in twenty ${at(got[k][q], 0.95).toFixed(1)}, most ${at(got[k][q], 1).toFixed(1)} ms (${got[k][q].length})`).join('   ')}`));
  }
  console.log('(A line whose pictures inside were not in a cloud is no measurement: say=1 tells.)');
  process.exit(0);
}
(async () => {
  const { ROOT, home, loader, lookAt } = require('../nebula-body/world.cjs'), thread = require('../NEBULAE/thread.cjs'), [w, h] = opt.size.split('x').map(Number);
  const L = loader(ROOT, []), Y = L.of('starfieldplus/nebula/live.ts'), H = L.of('starfieldplus/nebula/helper.ts'), Z = L.of('starfieldplus/framing.ts'), F = L.of('starfieldplus/faraway.ts');
  H.nebulaThread.start = () => thread.start(ROOT);
  for (const k of (opt.met ?? '').split(',').filter(Boolean)) Y.MET[k] = true;
  globalThis.__debaserDriveSeen = {};
  const p = home(L, { w, h, minute: 24, cycle: Number(opt.cycle ?? 10), which: Number(opt.which ?? 4) }), g = p.sky(), out = PARTS.map(() => []), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const slow = [], seenIn = []; let opened = 0;
  let part = -1, next = Date.now(), n = 0;
  const frame = async () => { p.step(1000 / 60); const t = process.hrtime.bigint(); p.draw(); const ms = Number(process.hrtime.bigint() - t) / 1e6; n += 1; if (part >= 0) { out[part].push(ms); const q = globalThis.__debaserDriveSeen.nebulae; slow.push([ms, PARTS[part], out[part].length, q?.most?.off ?? 0, q?.open ? 'open' : q?.sky ? 'closed' : 'outside']); if (part === 1 && q?.open) opened += 1; if (part === 1 && out[1].length % 60 === 1) seenIn.push(`${q?.most?.off?.toFixed(2)} off, ${q?.within} round, sky ${q?.sky}, open ${q?.open}, drawn ${q?.drawn}, cells ${q?.cells}, ${q?.most?.name}`); } next = Math.max(next + 1000 / 60, Date.now() - 50); await sleep(Math.max(0, next - Date.now())); };
  for (let k = 0; k < 90; k += 1) await frame();
  // (At a cycle of ten minutes a cloud lives about one: the youngest there is, and no long standing about.)
  const all = require('../NEBULAE/fly.cjs').clouds(p)(0.4).filter((c) => c.kind === 'birth'), sun = (c) => { let best = [Infinity, -1]; g.systems.forEach((s, k) => { const off = Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / c.size; if (off < best[0]) best = [off, k]; }); return best; };
  const it = all.map((c) => ({ c, s: sun(c) })).filter((q) => q.s[0] < 0.55).sort((a, b) => a.c.age - b.c.age)[0], most = () => Z.zoomMost(g, g.visit, p.gv()) ** 0.9;
  p.P.goTo(g, it.s[1], p.gv());
  for (let k = 0; k < 900 && !(g.visit?.arrive >= 1); k += 1) await frame();
  g.visit.zoom = g.visit.shown = most(); lookAt(p, it.c);
  for (let k = 0; k < Number(opt.stand ?? 240); k += 1) await frame();
  part = 0; for (let k = 0; k < 900 && F.farNow.along < 0.97; k += 1) { if (k % 14 === 0) p.act('wheel-in'); await frame(); }
  // (Till the sky round him is open, if it will be.)
  part = -1; for (let k = 0; k < Number(opt.settle ?? 1500) && opt.met !== '' && opt.met !== undefined && !globalThis.__debaserDriveSeen.nebulae?.open; k += 1) await frame();
  part = 1; const yaw = g.visit.yaw; for (let k = 0; k < 300; k += 1) { g.visit.yaw = yaw + 1.2 * Math.sin(k / 48); await frame(); }
  part = 2; for (let k = 0; k < 900 && g.visit.shown < most() * 0.9; k += 1) { if (k % 14 === 0) p.act('wheel-out'); await frame(); }
  console.error(`(${opt.met || 'live'}: open in ${opened} of ${out[1].length} pictures inside; inside: ${seenIn.join(' | ')}; the slowest: ${slow.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([ms, q, n, off, how]) => `${ms.toFixed(0)} ms ${q} ${n}, ${off.toFixed(2)} off, ${how}`).join('; ')})`);
  console.log(JSON.stringify(out.map((l) => l.map((q) => Number(q.toFixed(2)))))); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
