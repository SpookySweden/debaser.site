/*
 * DOTS AND GLOW for the owner, straight out of the engine: the sheet (eight galaxies from single suns to full glow; one torn beside one of its age that met nobody) and the film (25 s: one spiral's life, the view still;
 * then out of a galaxy to its neighbours, and four of them side by side).
 *   node Temp/glow/show.cjs <out folder> [--sheet] [--film] [--off: the same with the glow off, to count against]       some two minutes; each part a process of its own, four at a time
 */
'use strict';
const fs = require('node:fs'), { spawn } = require('node:child_process'), { at, lawOf } = require('./kit.cjs'), sharp = require('sharp');
const w = 384, h = 216, FPS = 30, [, , out] = process.argv, opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, has = (n) => process.argv.includes(`--${n}`);
/** The sheet's galaxies of cycle 456: words, patch, minute. */
const EIGHT = [['A GIANT, old', 54, 38], ['A SPIRAL, old', 5979, 38], ['A DWARF, late, has met another', 4261, 38], ['A DWARF, young, has met another', 5989, 23], ['A SPIRAL, ageing', 5978, 33], ['A SPIRAL, has met another', 6032, 22.5], ['A SPIRAL, young', 5974, 20.5], ['A SPIRAL, grown', 5977, 27]];
const TWO = [['TORN BY A MEETING', 10179, 26], ['ITS AGE, MET NOBODY', 497, 26]];
const LIFE = { patch: Number(opt('life', 14424)), from: 17.75, to: 45, frames: 400 }, OUT = { patch: Number(opt('out', 10179)), minute: 26, frames: 150 }, FOUR = { patches: opt('four', '10179,9805,10372,9991').split(',').map(Number), minute: 26, frames: 200 };
const PARTS = Object.fromEntries([...EIGHT, ...TWO].map(([, patch, minute], n) => [`sheet-${n}`, { frames: 1, w, h, run(take) { const me = at(patch, minute, { up: 38, away: patch === 54 ? 2.4 : [4261, 5989].includes(patch) ? 1.8 : 2.15 }); take(0, me); } }]));
/** The moment set, an hour's cycle. */
const minuteOf = (me, minute) => { me.now = me.C.CYCLE_EPOCH + (456 + minute / 60) * 3_600_000; };
PARTS['film-life'] = { frames: LIFE.frames, w, h, run(take) {
  const me = at(LIFE.patch, LIFE.from, { up: 38, away: 2.05, glow: !has('off') });
  // (The view held: by itself it goes slowly round.)
  const { yaw, pitch, zoom, shown, swing } = me.g.visit, held = { yaw, pitch, zoom, shown, swing };
  // (Slower at first, when most of it happens.)
  for (let f = 0; f < LIFE.frames; f += 1) { minuteOf(me, LIFE.from + (LIFE.to - LIFE.from) * (f / LIFE.frames) ** 1.6); for (let k = 0; k < 8; k += 1) { if (k === 0) me.state.phase.tick = 59; me.step(); Object.assign(me.g.visit, held); if (k < 7) me.draw(); } take(f, me); }
} };
PARTS['film-out'] = { frames: OUT.frames, w, h, run(take) { const me = at(OUT.patch, OUT.minute, { up: 0, away: 1.2, glow: !has('off') }); let due = 0; for (let f = 0; f < OUT.frames; f += 1) { if (f > 10 && f < 130 && f - due >= 8) { me.act('wheel-out'); due = f; } me.step(); me.step(); take(f, me); } } };
FOUR.patches.forEach((patch, n) => { PARTS[`film-four-${n}`] = { frames: FOUR.frames, w: 192, h: 108, run(take) { const me = at(patch, FOUR.minute, { up: 38, away: 2.2, w: 192, h: 108, glow: !has('off') }); let due = 0; for (let f = 0; f < FOUR.frames; f += 1) { if (f >= 110 && f < 170 && f - due >= 9 && me.g.outer.p > 0.5) { me.act('wheel-in'); due = f; } me.step(); me.step(); take(f, me); } } }; });
const words = (list, W, H) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${list.map(([t, x, y, size, ink = '#ffffff', at = 'start']) => `<text x="${x}" y="${y}" font-family="Liberation Sans, DejaVu Sans, Arial, sans-serif" font-weight="bold" font-size="${size}" fill="${ink}" text-anchor="${at}" paint-order="stroke" stroke="#000" stroke-width="${size / 7}">${t}</text>`).join('')}</svg>`);
function large(px, by, W = w, H = h) { const o = Buffer.alloc(W * by * H * by * 3); for (let y = 0; y < H * by; y += 1) for (let x = 0; x < W * by; x += 1) { const p = px[Math.floor(y / by) * W + Math.floor(x / by)] || 0xff050703, i = (y * W * by + x) * 3; o[i] = p & 255; o[i + 1] = (p >>> 8) & 255; o[i + 2] = (p >>> 16) & 255; } return { input: o, raw: { width: W * by, height: H * by, channels: 3 } }; }
const cells = (part) => { const b = fs.readFileSync(`${out}/${part}.cells`), all = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), n = PARTS[part].w * PARTS[part].h; return (f) => all.subarray(f * n, (f + 1) * n); }, said = (part) => JSON.parse(fs.readFileSync(`${out}/${part}.json`, 'utf8'));
const inOf = (v) => (v < 0.01 ? 'under 1%' : `${Math.round(100 * v)}%`);
async function sheet() {
  const by = 2, gap = 20, W = 2 * w * by + 3 * gap, top = 140, put = [], text = [['FROM SINGLE SUNS TO FULL GLOW', gap, 74, 56], ['One law: gas and dust make the glow. Out of the engine.', gap, 118, 32, '#c9c4d4']], all = [...EIGHT, ...TWO].map(([t], n) => ({ t, n, ...said(`sheet-${n}`)[0] })), first = all.slice(0, 8).sort((a, b) => a.glow - b.glow);
  const place = (o, k, y0) => { const X = gap + (k % 2) * (w * by + gap), Y = y0 + Math.floor(k / 2) * (h * by + gap); put.push({ ...large(cells(`sheet-${o.n}`)(0), by), left: X, top: Y }); text.push([`${o.t}: gas left ${inOf(o.gas)}, glow ${inOf(o.glow)}`, X + 14, Y + h * by - 16, 25]); };
  first.forEach((o, k) => place(o, k, top)); const y2 = top + 4 * (h * by + gap) + 40; text.push(['TWO OF ONE AGE', gap, y2 - 14, 40]); all.slice(8).forEach((o, k) => place(o, k, y2));
  const H = y2 + h * by + gap; await sharp({ create: { width: W, height: H, channels: 3, background: '#0f0e14' } }).composite([...put, { input: words(text, W, H) }]).png({ compressionLevel: 9 }).toFile(`${out}/DOTS-AND-GLOW.png`); console.log('sheet', W, H);
}
async function film() {
  const by = 3, W = w * by, H = h * by, file = `${out}/dots-and-glow-film.mp4`, enc = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '25', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] }), marks = new Map();
  const frame = async (o, list) => { const key = JSON.stringify(list); if (!marks.has(key)) marks.set(key, await sharp(words(list, W, H)).ensureAlpha().raw().toBuffer()); const m = marks.get(key); for (let i = 0, j = 0; i < o.length; i += 3, j += 4) if (m[j + 3] > 0) { const a = m[j + 3] / 255; for (let c = 0; c < 3; c += 1) o[i + c] = o[i + c] * (1 - a) + m[j + c] * a; } if (!enc.stdin.write(o)) await new Promise((r) => enc.stdin.once('drain', r)); };
  const L = cells('film-life'), l = said('film-life'); for (let f = 0; f < LIFE.frames; f += 1) await frame(large(L(f), by).input, [['ONE SPIRAL, ITS WHOLE LIFE', 24, 48, 34], [`gas left ${inOf(l[f].gas)}, glow ${inOf(l[f].glow)}`, 24, H - 24, 34]]);
  const O = cells('film-out'); for (let f = 0; f < OUT.frames; f += 1) await frame(large(O(f), by).input, [['OUT OF ONE, TO ITS NEIGHBOURS', 24, 48, 34]]);
  const F = FOUR.patches.map((_, n) => [cells(`film-four-${n}`), said(`film-four-${n}`)]); for (let f = 0; f < FOUR.frames; f += 1) { const o = Buffer.alloc(W * H * 3); F.forEach(([c], n) => { const { input: b } = large(c(f), by, 192, 108), X = (n % 2) * (W / 2), Y = (n >> 1) * (H / 2); for (let y = 0; y < H / 2; y += 1) b.copy(o, ((Y + y) * W + X) * 3, y * (W / 2) * 3, (y + 1) * (W / 2) * 3); }); await frame(o, [['FOUR NEIGHBOURS, AT ONE MOMENT', W / 2, 40, 30, '#ffffff', 'middle'], ...F.map(([, s], n) => [`gas left ${inOf(s[0].gas)}, glow ${inOf(s[0].glow)}`, (n % 2) * (W / 2) + 20, ((n >> 1) + 1) * (H / 2) - 18, 28])]); }
  enc.stdin.end(); await new Promise((r) => enc.on('close', r)); console.log(`${file}: ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
}
(async () => {
  if (opt('part')) { const part = PARTS[opt('part')], n = part.w * part.h, all = new Uint32Array(n * part.frames), notes = []; part.run((f, me) => { all.set(me.draw(), f * n); notes[f] = me.state.rung === 'galaxy' ? lawOf(me) : null; }); fs.writeFileSync(`${out}/${opt('part')}.cells`, Buffer.from(all.buffer)); fs.writeFileSync(`${out}/${opt('part')}.json`, JSON.stringify(notes)); return; }
  fs.mkdirSync(out, { recursive: true }); const both = !has('sheet') && !has('film'), jobs = has('join') ? [] : Object.keys(PARTS).filter((p) => both || has(p.split('-')[0])).reverse();
  await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) { const p = jobs.shift(), t = Date.now(); await new Promise((r, no) => spawn(process.execPath, [__filename, out, '--part', p, ...process.argv.slice(3).filter((a) => !['--sheet', '--film'].includes(a))], { stdio: 'inherit' }).on('close', (c) => (c === 0 ? r() : no(new Error(p))))); if (p.startsWith('film')) console.log(p, ((Date.now() - t) / 1000).toFixed(0), 's'); } }));
  if (both || has('sheet')) await sheet(); if (both || has('film')) await film();
})();
