// What claim 9 could ask, side by side (only on GitHub): node Temp/NEAR-WAYS/probe9.cjs [plant]
if (process.env.FLEET !== '1') process.exit(1);
const plant = process.argv[2] !== 'plant' ? null : ['starfieldplus/nebula/live.ts', '* outs * stays(blackThere(near))', '* outs', '* outs * (v === round', '* (v === round', 'floor: v === round ? 0 : FAINTEST * (1 - blackThere(near))', 'floor: 0'];
const { stand } = require(require('node:path').join(process.cwd(), 'Temp/near-ways/kit.cjs'));
const T = stand('middle', { w: 600, h: 323, plant }), V = T.K.at('starfieldplus/nebula/live'), Ke = T.K.at('starfieldplus/nebula/kept'), { g, who, w, h } = T, most = (q) => Math.max(q & 255, (q >>> 8) & 255, (q >>> 16) & 255);
T.atSun(who.sun); const s = g.systems[who.sun]; Object.assign(g.visit, { yaw: Math.atan2(-s.x, -s.z), pitch: -0.05, zoom: 60, shown: 60 });
for (let at = 0; at < 6; at += 1) {
  T.go(at === 0 ? 150 : 90, 1); const sheet = V.dustStands(w, h); if (sheet === null) { console.log('PROBE no cloud'); continue; }
  let under = 0, dim = 0, black = 0; const lone = [0, 0, 0, 0, 0, 0];
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const q = sheet[y * w + x]; if ((q & Ke.VEIL) === 0) continue; under += 1; const l = most(q); if (l === 0) black += 1; if (l === 0 || l >= 36) continue; dim += 1;
    let near = 99; for (let j = -5; j <= 5; j += 1) for (let i = -5; i <= 5; i += 1) { const yy = y + j, xx = x + i; if (yy < 0 || xx < 0 || yy >= h || xx >= w) continue; if (most(sheet[yy * w + xx]) >= 36) near = Math.min(near, Math.max(Math.abs(i), Math.abs(j))); }
    for (let r = 1; r <= 5; r += 1) if (near > r) lone[r] += 1;
  }
  const N = V.NEBULAE_SEEN; console.log(`PROBE ${plant === null ? 'green' : 'plant'} at ${150 + at * 90}: under ${under} black ${black} dim ${dim} (${(100 * dim / under).toFixed(1)}) lone within 1..5: ${lone.slice(1).join(' ')} | clouds ${N.clouds} drawn ${N.drawn} waited ${N.waited} less ${N.less}`);
}
