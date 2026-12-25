/*
 * HEARTH's nine ways for the owner, out of the engine itself: the sheet (one spiral large, a dwarf and a round one small beneath) and the film (25 s: all nine at one galaxy, then in and out in two of them).
 *   node Temp/hearth/ways-show.cjs <out folder> [--sheet] [--film]      about a minute; each part a process of its own
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process'), { NINE, see, met } = require('./ways-kit.cjs'), sharp = require('sharp');
const w = 384, h = 216, FPS = 30, [, , out] = process.argv, opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, has = (n) => process.argv.includes(`--${n}`), NTH = Number(opt('nth', 2)), UP = 40;
const EACH = 56, IN_OUT = 123;
/** Each part: its pictures, one after another. (What the site says under each name is asked of the site.) */
const PARTS = {
  'sheet-spiral': { frames: 9, run: (take) => nine('spiral', NTH, take, UP) }, 'sheet-dwarf': { frames: 9, run: (take) => nine('dwarf', undefined, take) }, 'sheet-giant': { frames: 9, run: (take) => nine('giant', undefined, take) },
  'film-nine': { frames: 9 * EACH, run(take) { const me = met('spiral', NTH, { up: UP }); let f = 0; for (const way of NINE) { see(me, way); for (let k = 0; k < EACH; k += 1) { me.step(); me.step(); take(f, me); f += 1; } } } },
  'film-left': { frames: IN_OUT, run: (take) => inOut('left', take) }, 'film-hot': { frames: IN_OUT, run: (take) => inOut('hot', take) },
};
function nine(kind, nth, take, up = 0) { const me = met(kind, nth, { up }); NINE.forEach((way, n) => { see(me, way); for (let k = 0; k < 50; k += 1) { me.step(); me.draw(); } take(n, me); }); }
function inOut(way, take) { const me = met('spiral', NTH, { up: UP }), g = me.g; see(me, way); for (let k = 0; k < 60; k += 1) { me.step(); me.draw(); } let due = 0; for (let f = 0; f < IN_OUT; f += 1) { if (f >= 8 && f < 62 && f - due >= 4) { me.act('wheel-in'); due = f; } if (f >= 70 && f < 116 && g.outer.p < 0.68 && f - due >= 4) { me.act('wheel-out'); due = f; } me.step(); me.step(); take(f, me); } }
const words = (list, W, H) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${list.map(([t, x, y, size, ink, at = 'start', bold = true]) => `<text x="${x}" y="${y}" font-family="Liberation Sans, DejaVu Sans, Arial, sans-serif" font-weight="${bold ? 'bold' : 'normal'}" font-size="${size}" fill="${ink}" text-anchor="${at}" paint-order="stroke" stroke="#000" stroke-width="${size / 9}">${t}</text>`).join('')}</svg>`);
/** Some of a picture's cells, large. */
function large(px, by, [x0, y0, cw, ch] = [0, 0, w, h]) { const o = Buffer.alloc(cw * by * ch * by * 3); for (let y = 0; y < ch * by; y += 1) for (let x = 0; x < cw * by; x += 1) { const p = px[(y0 + Math.floor(y / by)) * w + x0 + Math.floor(x / by)] || 0xff050703, i = (y * cw * by + x) * 3; o[i] = p & 255; o[i + 1] = (p >>> 8) & 255; o[i + 2] = (p >>> 16) & 255; } return { input: o, raw: { width: cw * by, height: ch * by, channels: 3 } }; }
const cells = (part) => { const b = fs.readFileSync(`${out}/${part}.cells`), all = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); return (f) => all.subarray(f * w * h, (f + 1) * w * h); };
const said = (part) => JSON.parse(fs.readFileSync(`${out}/${part}.json`, 'utf8'));
async function sheet() {
  const by = 2, gap = 20, W = 3 * w * by + 4 * gap, put = [], text = [['ONE GALAXY, NINE WAYS TO SEE IT', gap, 72, 56, '#ffffff']]; let y = 130;
  const row = (title, ways) => { text.push([title, gap, y + 8, 46, '#ffffff']); y += 34; ways.forEach((way, n) => { const k = NINE.indexOf(way), X = gap + (n % 3) * (w * by + gap), Y = y + Math.floor(n / 3) * (h * by + 74), [name, line] = said('sheet-spiral')[k]; put.push({ ...large(cells('sheet-spiral')(k), by), left: X, top: Y }); text.push([name, X, Y + h * by + 34, 32, '#ffffff'], [line, X, Y + h * by + 62, 22, '#c9c4d4', 'start', false]); }); y += Math.ceil(ways.length / 3) * (h * by + 74) + 52; };
  row('WHAT AN INSTRUMENT CATCHES (key V)', NINE.slice(0, 4)); row('WHAT IT IS (key I)', NINE.slice(4));
  for (const [part, title] of [['sheet-dwarf', 'A DWARF'], ['sheet-giant', 'A ROUND ONE']]) { text.push([title, gap, y, 40, '#ffffff']); y += 20; const one = Math.floor((W - gap * 2 - 8 * 8) / 9), c = [Math.floor((w - one) / 2), 24, one, 168]; NINE.forEach((_, k) => { const X = gap + k * (one + 8); put.push({ ...large(cells(part)(k), 1, c), left: X, top: y }); text.push([said(part)[k][0].replace('WHAT IS ', ''), X + one / 2, y + 168 + 30, 26, '#ffffff', 'middle']); if (/NOTHING|HARDLY/.test(said(part)[k][1])) text.push(['next to nothing', X + one / 2, y + 168 + 56, 22, '#c9c4d4', 'middle', false]); }); y += 168 + 90; }
  const H = y - 30; await sharp({ create: { width: W, height: H, channels: 3, background: '#0f0e14' } }).composite([...put, { input: words(text, W, H) }]).png({ compressionLevel: 9 }).toFile(`${out}/WAYS.png`); console.log('WAYS.png', W, H);
}
async function film() {
  const by = 3, W = w * by, H = h * by, file = `${out}/ways-film.mp4`, enc = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (const part of ['film-nine', 'film-left', 'film-hot']) {
    const px = cells(part), lines = said(part), marks = new Map();
    for (let f = 0; f < PARTS[part].frames; f += 1) {
      // (The name for two seconds, as the site has it; in and out, all the way.)
      const [name, line] = lines[f], key = `${name}|${line}`; if (!marks.has(key)) marks.set(key, await sharp(words([[name, W / 2, H - 84, 56, '#ffffff', 'middle'], [line, W / 2, H - 42, 30, '#ffffff', 'middle']], W, H)).ensureAlpha().raw().toBuffer());
      const { input: o } = large(px(f), by), m = marks.get(key); for (let i = 0, j = 0; i < o.length; i += 3, j += 4) if (m[j + 3] > 0) { const a = m[j + 3] / 255; for (let c = 0; c < 3; c += 1) o[i + c] = o[i + c] * (1 - a) + m[j + c] * a; }
      if (!enc.stdin.write(o)) await new Promise((r) => enc.stdin.once('drain', r));
    }
  }
  enc.stdin.end(); await new Promise((r) => enc.on('close', r)); console.log(`${file}: ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
}
(async () => {
  if (opt('part')) { const part = PARTS[opt('part')], all = new Uint32Array(w * h * part.frames), lines = []; part.run((f, me) => { const S = me.L('seeing/switch.ts'); all.set(me.draw(), f * w * h); lines[f] = [S.wayOf(me.v).label, S.lineNow(me.v, me.O.omegaEngine.meters(me.state, me.v, me.env))]; }); fs.writeFileSync(`${out}/${opt('part')}.cells`, Buffer.from(all.buffer)); fs.writeFileSync(`${out}/${opt('part')}.json`, JSON.stringify(lines)); return; }
  fs.mkdirSync(out, { recursive: true }); const both = !has('sheet') && !has('film'), jobs = Object.keys(PARTS).filter((p) => both || has(p.split('-')[0]));
  await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) { const p = jobs.shift(); await new Promise((r, no) => spawn(process.execPath, [__filename, out, '--part', p, '--nth', String(NTH)], { stdio: 'inherit' }).on('close', (c) => (c === 0 ? r() : no(new Error(p))))); } }));
  await Promise.all([both || has('sheet') ? sheet() : 0, both || has('film') ? film() : 0]);
})();
