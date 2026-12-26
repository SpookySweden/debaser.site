/*
 * A PICTURE MADE AHEAD, on the way into the star-birth cloud of `ride.cjs`: what one costs by its dots, and how far it is from the truth where it was made and a step on.
 *   node Temp/nebula-near/stage.cjs [roll=30] [dots=300,450,720] [on=0,0.08,0.15] [as=stage]       Temp/shots/near/<as>.png: a row for each step on: the truth, then each
 */
const { ride, truthOf } = require('./ride.cjs'), { png } = require('../NEBULAE/png.cjs'), path = require('node:path'), fs = require('node:fs'), { ROOT } = require('./cloud.cjs');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), many = (opt.dots ?? '300,450,720').split(',').map(Number), ons = (opt.on ?? '0,0.1').split(',').map(Number), [W, H] = [600, 323], now = () => Number(process.hrtime.bigint()) / 1e6;
ride({ told: '0', blind: '1', rest: 0, wait: 2, ...(opt.kind ? { kind: opt.kind, road: '1', dark: '1' } : {}) }, (p, i) => {
  if (i.n !== Number(opt.roll ?? 30)) return;
  const { L, it } = p, V = L.of('starfieldplus/nebula/volume.ts'), K = L.of('starfieldplus/nebula/kept.ts'), MK = L.of('starfieldplus/nebula/makers.ts'), eye = p.eyeAt(), off = Math.hypot(eye.x, eye.y, eye.z), f = eye.focal;
  const v = V.finish(MK.makeNebula({ ...it.making, side: 96 })); V.finish(V.lightVolume(v, it.ageAt(p.hour()), (k) => it.on[k]));
  const E = L.of('engine.ts'), S = L.of('seeing/layers.ts'); p.inks ??= { eye: S.eyeOf('natural', p.palette), ground: p.env.ground & 0xffffff, expose: 1 };
  const law = { near: true, inside: true, dark: p.dark, cell: 1 / f }, made = many.map((dots) => { const fr = K.front(eye, W / 2 / f, H / 2 / f, 1.2, dots), t = now(), tiles = V.finish(K.paintDeep({ v, on: it.on, x: eye.x, y: eye.y, z: eye.z }, fr, p.inks, 1, law)); console.log(`${off.toFixed(2)} off: ${dots} dots across in ${(now() - t).toFixed(0)} ms`); return tiles; }), cards = [];
  const light = (px) => { const B = 6, o = []; for (let j = 0; j + B <= H; j += B) for (let k = 0; k + B <= W; k += B) { const s = [0, 0, 0]; for (let y = 0; y < B; y += 1) for (let x = 0; x < B; x += 1) { const q = px[(j + y) * W + k + x]; s[0] += q & 255; s[1] += (q >>> 8) & 255; s[2] += (q >>> 16) & 255; } o.push(...s); } return o; };
  for (const on of ons) {
    const c = { ...eye, x: eye.x + eye.fx * on, y: eye.y + eye.fy * on, z: eye.z + eye.fz * on }, was = p.eyeAt; p.eyeAt = () => c; const t = truthOf(p); p.eyeAt = was; cards.push(t);
    made.forEach((tiles, k) => { const s = new Int32Array(W * H), t0 = now(); K.lay(s, W, H, c, tiles, eye.x, eye.y, eye.z, 0, 256, 0, 1, { light: 1, hides: 1, scattered: true, ground: p.env.ground & 0xffffff, big: 0, full: true }); const ms = now() - t0, px = Uint32Array.from(s, (q) => ((q & 0xffffff) === 0 ? p.env.ground : (q & 0xffffff) | 0xff000000) >>> 0), [a, b] = [light(px), light(t)]; cards.push(px); console.log(`  ${on} on, ${many[k]}: ${((100 * a.reduce((n, q, m) => n + Math.abs(q - b[m]), 0)) / b.reduce((n, q) => n + q, 0)).toFixed(0)}% other than the truth, light ${(a.reduce((n, q) => n + q, 0) / b.reduce((n, q) => n + q, 0)).toFixed(2)}, laid in ${ms.toFixed(0)} ms`); });
  }
  const to = path.join(ROOT, 'Temp', 'shots', 'near'); fs.mkdirSync(to, { recursive: true }); png(path.join(to, `${opt.as ?? 'stage'}.png`), cards, many.length + 1, W, H, 1, 0x202020); process.exit(0);
});
