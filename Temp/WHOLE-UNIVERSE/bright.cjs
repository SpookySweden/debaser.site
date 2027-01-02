/* eslint-disable */
/* HOW BRIGHT FROM OUTSIDE: the whole and the way out of it, each width in several brightnesses side by side. node --max-old-space-size=14000 Temp/WHOLE-UNIVERSE/bright.cjs --file x.whole --out dir */
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), { site, opt, say } = require('../TRUE-WEB/kit.cjs'), sharp = require('sharp');
const P = site('whole-points'), M = site('whole-matter'), L = site('whole-laws'), G = site('whole-grains'), R = site('rails'), I = site('whole-ink'), W = 600, H = 323, out = opt('out', path.join(__dirname, 'bright')); fs.mkdirSync(out, { recursive: true });
const raw = zlib.gunzipSync(fs.readFileSync(opt('file', path.join(__dirname, 'shelf/4/674.whole')))), matter = M.matterOf(P.readTable(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))), minute = +opt('minute', 24);
(async () => {
  for (const wide of opt('views', '4,3,2,1.4').split(',').map(Number)) {
    const row = [];
    for (const stops of opt('stops', '0,1,2,3').split(',').map(Number)) { const t = performance.now(), got = G.grainPicture(matter, { grown: 2 * R.movesAt(matter.n, minute / 60), eye: L.eyeAt([0, 0, 0], wide, 0.5, 0.25, W, H), w: W, h: H, lit: 1, left: 0.6, ground: [3, 7, 5], gain: I.usedTo(wide) * 2 ** stops }); let lit = 0; const b = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i++) { const v = got.px[i]; for (let c = 0; c < 3; c++) b[i * 3 + c] = (v >>> (c * 8)) & 255; if (b[i * 3] + b[i * 3 + 1] + b[i * 3 + 2] > 60) lit++; } row.push(await sharp(b, { raw: { width: W, height: H, channels: 3 } }).resize(W * 2, H * 2, { kernel: 'nearest' }).png().toBuffer()); say(`BRIGHT cycle ${matter.n}, minute ${minute}:00, ${wide} maps across, the middle of the whole, ${stops} doublings brighter: ${((100 * lit) / (W * H)).toFixed(1)} in 100 lit, ${Math.round(performance.now() - t)} ms`); }
    await sharp({ create: { width: W * 4 + 8, height: (H * 2 + 8) * Math.ceil(row.length / 2), channels: 3, background: '#555' } }).composite(row.map((input, k) => ({ input, left: (k % 2) * (W * 2 + 8), top: (k >> 1) * (H * 2 + 8) }))).png().toFile(path.join(out, `bright-${wide}.png`));
  }
})().catch((e) => { console.error(e); process.exit(1); });
