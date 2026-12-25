/*
 * HEARTH, the film for the owner: today on the left, HEARTH on the right, the same rolls; and the stills.
 *   node Temp/hearth/film.cjs <out folder>        all of it: docs/lanes/hearth/hearth-film.mp4's making, some two minutes (each part and side a process of its own)
 * Parts: a spiral from a sun out to the whole and back; a dwarf, a round one; a spiral met for the first time, its gas arriving.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process'), { side, dotOf, into, png, ROOT } = require('./kit.cjs'), sharp = require('sharp');
const w = 384, h = 216, FPS = 30, CELL = 3, [, , out] = process.argv, opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const PARTS = {
  spiral: { frames: 390, words: ['A SPIRAL, FROM A SUN OUT TO THE WHOLE, AND BACK IN'], run(me, take) {
    const g = into(me, dotOf(me, 'spiral', 6)), R = g.portrait.radius, S = me.L('starfieldplus/sim.ts');
    // A hot sun with worlds, half way out on an arm: gone to, and near enough to see it as a sun.
    let k0 = -1; g.systems.slice(0, 200).forEach((s, k) => { const d = Math.hypot(s.x, s.z) / R; if (d > 0.4 && d < 0.65 && s.planets.length > 2 && s.heat > 0.55 && (k0 < 0 || s.heat > g.systems[k0].heat)) k0 = k; }); S.goTo(g, k0, me.O.galaxyValues(me.state, me.v)); for (let j = 0; j < 420; j += 1) me.step(); for (let k = 0; k < 2; k += 1) { me.act('wheel-out'); for (let j = 0; j < 10; j += 1) me.step(); } for (let k = 0; k < 24; k += 1) { me.act('wheel-in'); for (let j = 0; j < 8; j += 1) me.step(); } for (let j = 0; j < 200; j += 1) { me.step(); if (j % 20 === 0) me.draw(); }
    let due = 0;
    // Out by a roll each sixth of a second, slower where the one view hands over to the other, till all of it is in view, a while there, and back in.
    for (let f = 0; f < 390; f += 1) { const p = g.outer.p, slow = p > 0.24 && p < 0.56; if (f >= 12 && f < 225 && p < 0.66 && (f - due) >= (slow ? 10 : 5)) { me.act('wheel-out'); due = f; } if (f >= 243 && f < 384 && (f - due) >= (slow ? 9 : 4)) { me.act('wheel-in'); due = f; } if (process.env.SAY && f % 6 === 0) console.log(f, g.outer.p.toFixed(2)); me.step(); me.step(); take(f); } } },
  dwarf: { frames: 75, words: ['A DWARF: SMALL, UNTIDY, BLUE'], run: (me, take) => still(me, 'dwarf', 1, take, 75, 1.62) },
  giant: { frames: 75, words: ['A ROUND ONE: ITS GLOW AND ITS GRAINS'], run: (me, take) => still(me, 'giant', 0, take, 75, 1.75) },
  arrives: { frames: 210, words: ['A SPIRAL MET FOR THE FIRST TIME: ITS GAS ARRIVES'], run(me, take) {
    const g = into(me, dotOf(me, 'spiral', 2)); near(me, g, 'spiral', 2.35); for (let j = 0; j < 160; j += 1) me.step();
    if (me.H !== null && me.H.HEARTH.on) { me.L('starfieldplus/hearth-live.ts').forgetHearth(); me.gas.late = 1.6 * 60; }
    for (let f = 0; f < 210; f += 1) { me.step(); me.step(); take(f); } } },
};
/** As near as so many radii from its middle. */
function near(me, g, kind, away) { const W = me.L('starfieldplus/whereabouts.ts'), R = g.portrait.radius * (kind === 'dwarf' ? 1.5 : 1), off = () => { const c = W.galaxyCameraOf(g); return Math.hypot(c.x, c.y, c.z) / R; }; for (let k = 0; k < 80 && off() > away; k += 1) { me.act('wheel-in'); for (let j = 0; j < 12; j += 1) me.step(); } }
function still(me, kind, nth, take, many, away) { const g = into(me, dotOf(me, kind, nth)); near(me, g, kind, away); for (let j = 0; j < 160; j += 1) { me.step(); if (j % 20 === 0) me.draw(); } for (let f = 0; f < many; f += 1) { me.step(); me.step(); take(f); } }

const words = (list, W, H) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${list.map(([t, x, y, size, ink, at = 'start']) => `<text x="${x}" y="${y}" font-family="DejaVu Sans, Arial, sans-serif" font-weight="bold" font-size="${size}" fill="${ink}" text-anchor="${at}">${t}</text>`).join('')}</svg>`);
/** Cells large, as raw red, green, blue. */
function large(px, by) { const o = Buffer.alloc(w * by * h * by * 3); for (let y = 0; y < h * by; y += 1) for (let x = 0; x < w * by; x += 1) { const p = px[Math.floor(y / by) * w + Math.floor(x / by)] || 0xff050703, i = (y * w * by + x) * 3; o[i] = p & 255; o[i + 1] = (p >>> 8) & 255; o[i + 2] = (p >>> 16) & 255; } return { input: o, raw: { width: w * by, height: h * by, channels: 3 } }; }
const cells = (part, which) => { const b = fs.readFileSync(`${out}/${part}-${which}.cells`), all = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); return (f) => all.subarray(f * w * h, (f + 1) * w * h); };

async function join() {
  const TOP = 60, FOOT = 54, W = 2 * w * CELL + 12, H = h * CELL + TOP + FOOT, file = `${out}/hearth-film.mp4`;
  const enc = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '25', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (const [name, part] of Object.entries(PARTS)) {
    const page = await sharp({ create: { width: W, height: H, channels: 3, background: '#0b0d0c' } }).composite([{ input: words([['TODAY', 8, 44, 40, '#c9c4d4'], ['HEARTH', w * CELL + 20, 44, 40, '#ffc98e'], [part.words[0], W / 2, H - 16, 30, '#faf8f2', 'middle']], W, H) }]).removeAlpha().raw().toBuffer(), [a, b] = [cells(name, 'today'), cells(name, 'hearth')];
    for (let f = 0; f < part.frames; f += 1) { const o = Buffer.from(page); [a(f), b(f)].forEach((px, k) => { const { input: big } = large(px, CELL), wide = w * CELL * 3; for (let y = 0; y < h * CELL; y += 1) big.copy(o, ((y + TOP) * W + k * (w * CELL + 12)) * 3, y * wide, (y + 1) * wide); }); if (!enc.stdin.write(o)) await new Promise((r) => enc.stdin.once('drain', r)); }
  }
  enc.stdin.end(); await new Promise((r) => enc.on('close', r)); console.log(`${file}: ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
}
/** Four stills: rows of [words, part, frame], today beside HEARTH. */
const STILLS = { '1-whole': [['The whole of it', 'spiral', 215], ['Nearer', 'spiral', 161]], '2-hand-over': [['Among its arms: today\'s view', 'spiral', 112], ['On the way out: both', 'spiral', 134], ['From outside', 'spiral', 152]], '3-dwarf-and-round': [['A dwarf', 'dwarf', 40], ['A round one', 'giant', 40]], '4-gas-arrives': [['In the first picture: smooth', 'arrives', 30], ['A second later: on its way', 'arrives', 78], ['Its gas is there', 'arrives', 200]] };
async function stills() {
  for (const [name, rows] of Object.entries(STILLS)) {
    const by = 3, W = 2 * w * by + 12, R = h * by + 52, H = 64 + rows.length * R, put = [], said = [['TODAY', 8, 46, 42, '#c9c4d4'], ['HEARTH', w * by + 20, 46, 42, '#ffc98e']];
    rows.forEach(([t, part, f], n) => { ['today', 'hearth'].forEach((s, k) => put.push({ ...large(cells(part, s)(f), by), left: k * (w * by + 12), top: 64 + n * R })); said.push([t, 8, 64 + n * R + h * by + 38, 32, '#faf8f2']); });
    await sharp({ create: { width: W, height: H, channels: 3, background: '#0b0d0c' } }).composite([...put, { input: words(said, W, H) }]).png({ compressionLevel: 9 }).toFile(`${out}/HEARTH-STILL-${name}.png`); console.log(name, W, H);
  }
}
(async () => {
  if (opt('part')) { const part = PARTS[opt('part')], hearth = opt('side') === 'hearth', me = side(opt('root', ROOT), { hearth, f: 0.3 }), all = new Uint32Array(w * h * part.frames); part.run(me, (f) => { me.draw(); all.set(me.px, f * w * h); }); fs.writeFileSync(`${out}/${opt('part')}-${opt('side')}.cells`, Buffer.from(all.buffer)); return; }
  fs.mkdirSync(out, { recursive: true });
  if (!process.argv.includes('--join')) { const jobs = Object.keys(PARTS).flatMap((p) => ['today', 'hearth'].map((s) => [p, s])).filter(([p]) => !opt('only') || opt('only').split(',').includes(p)); await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) { const [p, s] = jobs.shift(); const t = Date.now(); await new Promise((r, no) => spawn(process.execPath, [__filename, out, '--part', p, '--side', s], { stdio: 'inherit' }).on('close', (c) => (c === 0 ? r() : no(new Error(`${p} ${s}`))))); console.log(p, s, `${((Date.now() - t) / 1000).toFixed(0)} s`); } })); }
  await Promise.all([join(), stills()]);
})();
