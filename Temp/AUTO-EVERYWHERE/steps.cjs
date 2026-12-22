/*
 * AUTO EVERYWHERE, each step side by side, true size: the middle 960 x 540 of a 1920 x 1080 screen, steps 0 1 over 2 3.
 *   node Temp/AUTO-EVERYWHERE/steps.cjs star|world|ground|galaxy   -> docs/lanes/auto-everywhere/<place>.png
 * Each step is played from the start in a process of its own, on the same made-up clock, so all four are the same moment.
 */
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const P = require('../NIGHT-SKY/pictures.cjs'); const A = P.L.of('cyclical/auto-near.ts');
const { execFile } = require('node:child_process');
const [place, one] = process.argv.slice(2);
(async () => {
const shots = one !== undefined ? [] : await Promise.all(A.STEPS.map((_, n) => new Promise((ok, no) => execFile(process.execPath, [__filename, place, String(n)], { encoding: 'buffer', maxBuffer: 1 << 26 }, (e, out) => (e ? no(e) : ok(new Uint32Array(out.buffer.slice(out.byteOffset, out.byteOffset + out.length))))))));
if (one !== undefined) {
const p = P.into(); const k = P.near(p.sky, 0.45);
const size = (cell) => { Object.assign(p.env, { w: Math.ceil(1920 / cell), h: Math.ceil(1080 / cell) }); p.px = new Uint32Array(p.env.w * p.env.h); };
({ star: () => P.stand(p, k, { zoom: 0.02 }), world: () => P.stand(p, k, { planet: P.worldOf(p.sky.systems[k]), radii: 6 }), ground: () => P.ground(p, k, 0.5), galaxy: () => { P.stand(p, k); p.sky.visit.zoom = p.sky.visit.shown = 30; } })[place]();
const step = Number(one);
size(step === A.STEPS.length - 1 ? 5 : 4);
for (let f = 0; f < 90; f += 1) { Object.assign(p.sky.gov, A.STEPS[step]); p.skip(1); p.draw(); }
const px = p.px.map((c) => ((c & 0xffffff) === 0 ? p.env.ground : c));
process.stdout.write(Buffer.from(px.buffer));
return;
}
const [VW, VH, GAP] = [960, 540, 8]; const [OW, OH] = [VW * 2 + GAP, VH * 2 + GAP]; const raw = Buffer.alloc((OW * 3 + 1) * OH, 90); for (let y = 0; y < OH; y += 1) raw[y * (OW * 3 + 1)] = 0;
A.STEPS.forEach((_, n) => {
  const cell = n === A.STEPS.length - 1 ? 5 : 4;
  const [ox, oy] = [(n % 2) * (VW + GAP), (n >> 1) * (VH + GAP)];
  for (let y = 0; y < VH; y += 1) for (let x = 0; x < VW; x += 1) { const c = shots[n][Math.floor((y + 270) / cell) * Math.ceil(1920 / cell) + Math.floor((x + 480) / cell)]; const o = (oy + y) * (OW * 3 + 1) + 1 + (ox + x) * 3; raw[o] = c & 255; raw[o + 1] = (c >>> 8) & 255; raw[o + 2] = (c >>> 16) & 255; }
});
const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let i = 0; i < 8; i += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, b) => { const l = Buffer.alloc(4); l.writeUInt32BE(b.length); const e = Buffer.alloc(4); e.writeUInt32BE(crc(Buffer.concat([Buffer.from(t), b]))); return Buffer.concat([l, Buffer.from(t), b, e]); };
const head = Buffer.alloc(13); head.writeUInt32BE(OW, 0); head.writeUInt32BE(OH, 4); head[8] = 8; head[9] = 2;
const out = path.join(__dirname, '..', '..', 'docs', 'lanes', 'auto-everywhere'); fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, place + '.png'), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
})();
