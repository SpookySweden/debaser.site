/*
 * What could still be won by drawing less, NOT done: the hole's own shedding (`grand.ts` CARE: half its grains, streams and crowd, half the galaxy's grains) held on for as long as a flight lasts.
 *   node Temp/FLIGHT/less.cjs <out.png> [flight] [picture]     the two pictures, one over the other (as it is above), and what a picture costs either way
 */
const fs = require('node:fs');
const zlib = require('node:zlib');
const { performance } = require('node:perf_hooks');
const now = performance.now.bind(performance);
const { loader, home, ROOT } = require('./fly.cjs');
const [out, name = 'round heart', at = '200'] = process.argv.slice(2);
const SHARE = 0.5;
const play = (less) => {
  const L = loader(ROOT, (file, code) => {
    if (!less || file !== 'starfieldplus/grand.ts') return code;
    const was = '  if (!CARE.on) {\n';
    if (!code.includes(was)) throw new Error('careAfter has changed');
    return code.replace(was, `  if (true) { care.share = ${SHARE}; return; }\n${was}`);
  });
  let kept = null, least = null, p = null;
  for (let rep = 0; rep < 3; rep += 1) {
    p = home(L, name);
    for (let k = 0; k < 30; k += 1) { p.step(); p.draw(); }
    p.leave();
    const took = [];
    for (let k = 0; k < p.frames; k += 1) { const t = now(); p.step(); p.draw(); took.push(now() - t); if (k === Number(at)) kept = Uint32Array.from(p.pixels, (c) => ((c & 0xffffff) === 0 ? p.env.ground : c)); }
    if (rep > 0) least = least === null ? took : least.map((x, k) => Math.min(x, took[k]));
  }
  const third = Math.floor(least.length / 3), mid = (v) => [...v].sort((a, b) => a - b)[v.length >> 1].toFixed(1);
  return { kept, w: p.env.w, h: p.env.h, said: `setting off ${mid(least.slice(0, third))}, the middle ${mid(least.slice(third, 2 * third))}, coming in ${mid(least.slice(2 * third))}` };
};
const [a, b] = [play(false), play(true)];
console.log(`${name}, ms a picture\n  as it is: ${a.said}\n  half shed: ${b.said}`);
const crc = (buf) => { let c = ~0; for (const x of buf) { c ^= x; for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), o = Buffer.alloc(body.length + 8); o.writeUInt32BE(data.length, 0); body.copy(o, 4); o.writeUInt32BE(crc(body), body.length + 4); return o; };
const big = 3, W = a.w * big, H = (a.h * 2 + 4) * big, raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const cy = Math.floor(y / big), of = cy < a.h ? a.kept[cy * a.w + Math.floor(x / big)] : cy >= a.h + 4 ? b.kept[(cy - a.h - 4) * a.w + Math.floor(x / big)] : 0xffffffff, o = y * (W * 3 + 1) + 1 + x * 3; raw[o] = of & 255; raw[o + 1] = (of >>> 8) & 255; raw[o + 2] = (of >>> 16) & 255; }
const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
