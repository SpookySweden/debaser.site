/*
 * ROUND EDGES: a cloud is worked out in a ball, and where gas is still thick at the ball's rim the ball itself shows, as a smooth arc (cycle 466, 2026-12-24). Found with no eye:
 * the outline of what it hides (`hides` at `level`), as seen from the ball's middle: how far out it is, all round, in 180 steps. An ARC: the longest run of steps in which that changes by no more than `FLAT` of the ball from its own middling value. Degrees.
 * And how far round it HUGS the ball: the longest run of steps in which it lies in the ball's outer fifth (`HUGS`), degrees.
 *   node Temp/NEBULA-LOOK/round.cjs [set=look.rim:9,...] [kinds=birth,dark] [tree=<folder with app/lib>] [from=0] [to=999] [sheet=Temp/shots/round.png] [show=12] [only=<seed>,...]
 */
const path = require('node:path'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const FLAT = 0.022, STEPS = 180, HUGS = 0.8;
/** The longest arc of an outline, in degrees, and how far out it lies (of the ball). */
function arcOf(hides, n, level) {
  const out = new Float32Array(STEPS), c = n / 2;
  for (let s = 0; s < STEPS; s += 1) { const [x, y] = [Math.cos((s / STEPS) * 2 * Math.PI), Math.sin((s / STEPS) * 2 * Math.PI)];
    const at = (r) => { const [px, py] = [c + x * r - 0.5, c + y * r - 0.5], i = Math.floor(px), j = Math.floor(py); if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return 0; const [fx, fy] = [px - i, py - j], o = j * n + i; return (hides[o] * (1 - fx) + hides[o + 1] * fx) * (1 - fy) + (hides[o + n] * (1 - fx) + hides[o + n + 1] * fx) * fy; };
    for (let r = c - 1; r > c * 0.45; r -= 0.25) if (at(r) >= level) { out[s] = r / c; break; } }
  let best = { long: 0, far: 0, hugs: 0 }, run = 0;
  for (let s = 0; s < 2 * STEPS; s += 1) { run = out[s % STEPS] >= HUGS ? run + 1 : 0; best.hugs = Math.max(best.hugs, Math.min(360, run * (360 / STEPS))); }
  for (let from = 0; from < STEPS; from += 1) { if (out[from] === 0) continue; let [least, most] = [out[from], out[from]];
    for (let k = 1; k < STEPS; k += 1) { const r = out[(from + k) % STEPS]; if (r === 0) break; least = Math.min(least, r); most = Math.max(most, r); if (most - least > 2 * FLAT) break; if ((k + 1) * (360 / STEPS) > best.long) best = { ...best, long: (k + 1) * (360 / STEPS), far: (least + most) / 2 }; } }
  return best;
}
/** Each cloud from three sides: its longest arc. */
function rounds(L, clouds, { side = 48, n = 110, level = 0.35, keep = null } = {}) {
  const V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), KP = L.of('starfieldplus/nebula/kept.ts'), LY = L.of('seeing/layers.ts'), E = L.of('engine.ts');
  const inks = { eye: LY.eyeOf('natural', Object.fromEntries(E.DYES.map((name) => [name, 0xffffffff]))), ground: 0, expose: 1 }, seen = KP.newSight();
  return clouds.map(({ suns, ...making }, nth) => {
    const c = making.nth ?? nth;
    const lamps = suns.map(([x, y, z, heat, power]) => ({ x, y, z, heat, power })), on = lamps.map(() => true), v = V.finish(M.makeNebula({ ...making, lamps, side }));
    V.finish(V.lightVolume(v, 0.2 + (c % 4) * 0.2));
    let worst = { long: 0, far: 0, hugs: 0 };
    for (const [yaw, up] of [[0.5, 0.1], [2.1, -0.1], [3.9, 0.4]]) {
      const [x, y, z] = [4 * Math.cos(up) * Math.sin(yaw), 4 * Math.sin(up), 4 * Math.cos(up) * Math.cos(yaw)], f = KP.outside(x, y, z, n), dust = new Float32Array(n * n), light = new Float32Array(n * n);
      for (let j = 0, at = 0; j < n; j += 1) for (let i = 0; i < n; i += 1, at += 1) {
        const a = f.left + ((i + 0.5) / n) * f.wide, b = f.low + ((j + 0.5) / n) * f.high, u = 1 / Math.sqrt(1 + a * a + b * b);
        KP.sight([{ v, on, x, y, z }], (f.nx + f.rx * a + f.ux * b) * u, (f.ny + f.uy * b) * u, (f.nz + f.rz * a + f.uz * b) * u, 0.5, inks, 1, seen);
        dust[at] = seen.hides; light[at] = seen.most;
      }
      const arc = arcOf(dust, n, level);
      if (keep !== null) keep.push({ c, arc, dust, light });
      worst = { ...(arc.long > worst.long ? arc : worst), hugs: Math.max(arc.hugs, worst.hugs) };
    }
    return worst;
  });
}
module.exports = { arcOf, rounds };
if (require.main === module) {
  const { deal } = require('../NEBULAE/straight.cjs'), L = require('../NEBULAE/loader.cjs').loader(opt.tree ?? path.join(__dirname, '..', '..')), { png } = require('../NEBULAE/png.cjs'), only = opt.only?.split(',').map(Number);
  for (const one of (opt.set ?? '').split(',').filter(Boolean)) { const [, name, to] = /^look\.(\w+):(.+)$/.exec(one), LOOK = L.of('starfieldplus/nebula/march.ts').LOOK; if (LOOK[name] === undefined) throw new Error(one); LOOK[name] = Number(to); }
  for (const kind of (opt.kinds ?? 'birth,dark').split(',')) {
    const clouds = deal().filter((c) => c.kind === kind).map((c, nth) => ({ ...c, nth })).filter((c) => (only === undefined || only.includes(c.seed))).slice(Number(opt.from ?? 0), Number(opt.to ?? 999)), keep = [], found = rounds(L, clouds, { keep });
    const longs = found.map((q) => q.long).sort((a, b) => b - a);
    console.log(`${kind}, ${clouds.length} clouds, the longest arc of each: ${[45, 60, 75, 90, 120].map((d) => `${longs.filter((q) => q > d).length} over ${d}`).join(', ')}; middling ${longs[Math.floor(longs.length / 2)]}; hugs the ball: ${[90, 120, 180, 270].map((d) => `${found.filter((q) => q.hugs > d).length} over ${d}`).join(', ')}`);
    console.log(`   the roundest: ${found.map((q, k) => [q, clouds[k]]).sort((a, b) => b[0].long - a[0].long).slice(0, 10).map(([q, c]) => `${c.seed} ${q.long} deg at ${q.far.toFixed(2)} (thick ${c.thick}, long ${c.long})`).join('; ')}`);
    console.log(`   hug it most: ${found.map((q, k) => [q, clouds[k]]).sort((a, b) => b[0].hugs - a[0].hugs).slice(0, 10).map(([q, c]) => `${c.seed} ${q.hugs}`).join('; ')}`);
    // (Before a glow in dots on the brown page: what it hides shows as it does there.)
    const n = 110, show = (only ? keep : keep.sort((a, b) => b.arc.hugs - a.arc.hugs)).slice(0, Number(opt.show ?? 12)), page = (r, g, b) => r | (g << 8) | (b << 16);
    if (opt.sheet) png(opt.sheet.replace('.png', `-${kind}.png`), show.map(({ dust, light }) => Uint32Array.from({ length: n * n }, (_, at) => { const [i, j] = [at % n, Math.floor(at / n)], dot = j % 2 === 0 && i % 2 === (j >> 1) % 2 ? 1 - dust[at] : 0, l = light[at], b = 14 * dust[at]; return page(Math.min(255, 48 + 100 * dot + b + 190 * l), Math.min(255, 20 + 40 * dot + b + 90 * l), Math.min(255, 4 + 10 * dot + b + 130 * l)); })), 6, n, n, 2);
  }
}
