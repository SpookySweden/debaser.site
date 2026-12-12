// DIVE part 4, tried: roll into a galaxy, then the sky: how many, where at the hand-over, how much of the picture it changes,
// and turned round. Pictures: <prefix>-sky.png (the web's last frame | the galaxy's first | the galaxy without its sky | turned).
const OUT = process.cwd() + '/Temp/cyclical-dive-out/backdrops';
const O = require(OUT + '/cyclical/dive.js'), S = require(OUT + '/cyclical/sim.js'), C = require(OUT + '/cyclical/cycle.js'), K = require(OUT + '/knobs.js');
const G = require(OUT + '/starfieldplus/galaxy.js');
const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
const fs = require('fs');
const zlib = require('zlib');
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0); return Buffer.concat([len, td, crc]); };
const writePng = (file, w, h, rgb) => { const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y += 1) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2; fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])); };
S.AUTO.on = false;
let t = C.CYCLE_EPOCH + 24 * 3600000 + 0.3 * 3600000;
S.CYCLICAL_CLOCK.now = () => t;
const [W, H] = [320, 180];
const v = K.parseValues(CYCLICAL_DEF, {}), env = { w: W, h: H, pointer: null, solids: [], random: Math.random, ground: 0 };
const e = O.omegaEngine, s = e.init(env, v), px = new Uint32Array(W * H);
const run = () => { t += 1000 / 60; e.step(s, v, env); e.render(s, v, px, {}, env); };
run();
const dot = Number(process.argv[3] ?? 5822);
const cam = S.camForDot(s.cosmos, dot, 4, W * 0.5, H * 0.5, env);
s.cosmos.root.cam = { ...cam };
s.cosmos.root.camTo = { ...cam };
env.pointer = { x: W * 0.5, y: H * 0.5, down: false };
const shots = [];
let last = null;
for (let k = 0; k < 90 && s.rung !== 'galaxy'; k += 1) {
  e.action(s, 'wheel-in', v, env);
  for (let j = 0; j < 7 && s.rung !== 'galaxy'; j += 1) { run(); last = px.slice(); }
}
for (let j = 0; j < 3 && s.rung !== 'galaxy'; j += 1) { run(); last = px.slice(); }
const webCam = { ...s.cosmos.root.cam };
console.log('rung', s.rung, 'dot', s.dot, 'sky', s.sky ? s.sky.length : null);
shots.push(last);
run();
shots.push(px.slice());
const keep = s.sky;
s.sky = null;
e.render(s, v, px, {}, env);
const bare = px.slice();
shots.push(bare);
s.sky = keep;
e.render(s, v, px, {}, env);
let diff = 0;
for (let i = 0; i < px.length; i += 1) if (px[i] !== bare[i]) diff += 1;
console.log('cells the sky changes in the first galaxy frame', diff, `(${((diff / px.length) * 100).toFixed(1)}%)`);
if (keep) {
  const cam2 = s.galaxy.camera;
  const ahead = keep.filter((g) => g.x * cam2.fx + g.y * cam2.fy + g.z * cam2.fz > 0.2).length;
  console.log('ahead of the camera', ahead, 'behind', keep.length - ahead, 'sizes (cells at focal)', keep.slice(0, 6).map((g) => (g.size * cam2.focal).toFixed(1)).join(' '));
}
if (keep) {
  const c = s.galaxy.camera;
  const gaps = [];
  for (const g of keep) {
    const depth = g.x * c.fx + g.y * c.fy + g.z * c.fz;
    if (depth < 0.2) continue;
    const sx = W / 2 + ((g.x * c.rx + g.y * c.ry + g.z * c.rz) / depth) * c.focal;
    const sy = H / 2 - ((g.x * c.ux + g.y * c.uy + g.z * c.uz) / depth) * c.focal;
    const web = S.dotAt(s.cosmos, g.dot, env, webCam);
    if (web.x < 0 || web.x >= W || web.y < 0 || web.y >= H) continue;
    gaps.push([g.dot, Math.hypot(sx - web.x, sy - web.y).toFixed(1), sx.toFixed(0) + ',' + sy.toFixed(0), web.x.toFixed(0) + ',' + web.y.toFixed(0)]);
  }
  console.log('on screen in the web', gaps.length, 'gaps (dot, cells, sky at, web at):', JSON.stringify(gaps.slice(0, 8)));
  const gd = S.dotAt(s.cosmos, s.dot, env, webCam);
  console.log('the galaxy itself on the web at', gd.x.toFixed(0), gd.y.toFixed(0));
}
for (let k = 0; k < 17; k += 1) e.action(s, 'left', v, env);
for (let k = 0; k < 90; k += 1) run();
shots.push(px.slice());
const [PW, PH] = [W * 2 + 2, H * 2 + 2];
const rgb = Buffer.alloc(PW * PH * 3, 90);
shots.forEach((p, n) => {
  const [ox, oy] = [(n % 2) * (W + 2), Math.floor(n / 2) * (H + 2)];
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const c = p[y * W + x], o = ((oy + y) * PW + ox + x) * 3;
    rgb[o] = c & 255; rgb[o + 1] = (c >> 8) & 255; rgb[o + 2] = (c >> 16) & 255;
  }
});
writePng((process.argv[2] ?? 'Temp/cyclical/sky') + '-sky.png', PW, PH, rgb);
