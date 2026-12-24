/*
 * SOFT LANDING's film: the same falls twice, BEFORE beside NOW, each picture standing for as long as it took to make.
 *   node Temp/soft-landing/film.cjs out.mp4 [--long 1.9]
 * `--long`: a picture over a sixtieth stood that much longer on Luke's laptop than here (its old falls: one in twenty 55.7 ms there, about 29 here);
 * the same number for both sides, 1 for what was measured here. Two falls of 2 s at their own pace, then the first again at half of it.
 */
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const B = require('./lib.cjs');
const [W, H, S, BAND] = [384, 216, 2, 44];
if (process.argv[2] === '--shoot') {
  const [, , , which, kind, out] = process.argv;
  (async () => {
    const p = await B.orbit({ flown: () => {}, which, kind, settle: 130 });
    const shots = [];
    const pictures = await B.fall(p, 2, { each: () => shots.push(p.pixels.slice()) });
    fs.writeFileSync(out, Buffer.concat(shots.map((s) => Buffer.from(s.buffer))));
    process.stdout.write(JSON.stringify(pictures.map((q) => q.ms)));
    process.exit(0);
  })().catch((e) => { console.error(e); process.exit(1); });
} else {
  const sharp = require('sharp');
  const out = process.argv[2];
  const k = process.argv.indexOf('--long');
  const LONG = k < 0 ? 1.9 : Number(process.argv[k + 1]);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'soft-film-'));
  const TICK = 1000 / 60;
  const shoot = (which, kind) => {
    const file = path.join(dir, `${which}-${kind}`);
    const c = spawnSync(process.execPath, [__filename, '--shoot', which, kind, file], { encoding: 'utf8', maxBuffer: 1e8 });
    if (c.status !== 0) throw new Error(c.stderr);
    return { file: fs.readFileSync(file), ms: JSON.parse(c.stdout) };
  };
  /** Which picture stands at each sixtieth of a second: a new one on the first sixtieth after it is made. */
  const ticks = (ms) => { const l = []; ms.forEach((m, i) => { const n = Math.max(1, Math.ceil((m > TICK ? m * LONG : m) / TICK)); for (let j = 0; j < n; j += 1) l.push(j < n - 1 ? Math.max(0, i - 1) : i); }); return l; };
  (async () => {
    const parts = ['green', 'sand'].map((kind) => ({ kind, old: shoot('old', kind), now: shoot('new', kind) }));
    const wide = W * S * 2 + 12;
    const tall = H * S + BAND;
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${wide}x${tall}`, '-r', '60', '-i', '-', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const write = (b) => new Promise((r) => (ff.stdin.write(b) ? r() : ff.stdin.once('drain', r)));
    const label = async (text) => sharp({ create: { width: wide, height: BAND, channels: 4, background: '#101014' } }).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${BAND}"><g font-family="monospace" font-size="24" font-weight="bold" fill="#fff"><text x="12" y="30">BEFORE</text><text x="${W * S + 24}" y="30">NOW</text><text x="${wide - 12}" y="30" text-anchor="end" fill="#ffd54a">${text}</text></g></svg>`) }]).raw().toBuffer();
    let count = 0;
    const play = async (p, slow, text) => {
      const [a, b] = [ticks(p.old.ms), ticks(p.now.ms)];
      const band = await label(text);
      const full = Math.max(a.length, b.length);
      for (let t = 0; t < full * slow; t += 1) {
        const frame = Buffer.alloc(wide * tall * 4, 255);
        band.copy(frame, 0);
        [[p.old, a, 0], [p.now, b, W * S + 12]].forEach(([side, list, x0]) => {
          const i = list[Math.min(list.length - 1, Math.floor(t / slow))];
          const src = i * W * H * 4;
          for (let y = 0; y < H * S; y += 1) for (let x = 0; x < W * S; x += 1) {
            const from = src + ((y >> 1) * W + (x >> 1)) * 4;
            const to = ((y + BAND) * wide + x + x0) * 4;
            // (The page behind the sky, where nothing is drawn.)
            if (side.file[from + 3] === 0) frame.writeUInt32LE(0xff141010, to);
            else side.file.copy(frame, to, from, from + 4);
          }
        });
        await write(frame);
        count += 1;
      }
    };
    for (const p of parts) await play(p, 1, `${p.kind}, 2 s, its own pace`);
    await play(parts[0], 2, 'green, half the pace');
    ff.stdin.end();
    ff.on('exit', (code) => { fs.rmSync(dir, { recursive: true, force: true }); for (const p of parts) for (const w of ['old', 'now']) { const s = B.said(p[w].ms); console.log(p.kind, w, `${s.mid.toFixed(1)} / ${s.p95.toFixed(1)} / ${s.worst.toFixed(0)}; ${ticks(p[w].ms).length} sixtieths for ${p[w].ms.length} pictures`); } console.log(`${(count / 60).toFixed(1)} s, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`); process.exit(code); });
  })().catch((e) => { console.error(e); process.exit(1); });
}
