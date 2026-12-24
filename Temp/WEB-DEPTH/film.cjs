/*
 * THE FILM (30 s): black, and in it the whole; a slow quarter turn; in, until the web fills the screen; on through it, and one hangs in the room. The site's own eye (`web-eye.ts`) and picture (`web-cast.ts`).
 *   node Temp/WEB-DEPTH/film.cjs <out.mp4> [--minute 27] [--part i/k: only that share of the pictures, raw, to be joined] [--stills folder: a picture every 2.5 s]
 *   node Temp/WEB-DEPTH/film.cjs <out.mp4> --turn 1 [--minute 5] [--cut 1]      8 seconds: the same turn of the shape at a minute, cut open or not
 */
'use strict';
const fs = require('node:fs'), { spawnSync } = require('node:child_process'), { lib, png, engine, opt, centre, grains } = require('./kit.cjs');
const { captionOf } = require('./words.cjs'), out = process.argv[2], n = 456, minute = Number(opt('minute', 27)), w = 384, h = 216, FPS = 30, E = lib('cyclical/web-eye.ts'), P = lib('cyclical/web-paint.ts'), caster = lib('cyclical/web-cast.ts').newCaster(), { palette } = engine(), c = centre(n), g = grains(n, minute), GROUND = 0xff050703 >>> 0;
caster.hold(g.map((grains2, level) => ({ grains: grains2, level, falling: P.fallingOf(grains2, c.place, (n * 2.39996) % 6.28318), late: false })));
const ease = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * v * (v * (v * 6 - 15) + 10); }, scale = { thick: 5.5, hot: -5.5 }, px = new Uint32Array(w * h), RAD = Math.PI / 180, turnOnly = opt('turn', '') !== '', LONG = turnOnly ? 8 : 30;
/** The room's own place: a hollow in the block with a good knot ahead (map widths). */
const GOAL = String(opt('goal', '0.5,0.25,0')).split(',').map(Number).map((v, q) => v + 4 * Math.round((c.place[q] - v) / 4));
function at(s) {
  if (turnOnly) { const stand = E.atShape(c.place, (-20 + 90 * ease(s / LONG)) * RAD, 12 * RAD), a = E.eyeOf(E.atShape(c.place, 25 * RAD, 12 * RAD)).ahead; return { stand, cut: opt('cut', '') ? { n: a.map((v) => -v), d: -a.reduce((t, v, q) => t + v * c.place[q], 0) + 0.02 } : null, light: 1 }; }
  // 0 to 2 it comes out of the black; to 13 the quarter turn; 13 to 22 in, until it fills the screen; 22 to 27 on through; then it hangs, turning on a little.
  const turn = -65 + 90 * ease((s - 1) / 12) + 38 * ease((s - 12) / 18), tip = 12 - 10 * ease((s - 13) / 14), first = ease((s - 12.5) / 8.5), then = ease((s - 19.5) / 8), size = Math.exp(Math.log(7) + (Math.log(2.1) - Math.log(7)) * first + (Math.log(0.6) - Math.log(2.1)) * then), k = ease((s - 12.5) / 7), to = c.place.map((v, q) => v + (GOAL[q] - v) * k), a = E.eyeOf({ at: [0, 0, 0], turn: turn * RAD, tip: tip * RAD, size }).ahead;
  return { stand: { at: to.map((v, q) => v - a[q] * size), turn: turn * RAD, tip: tip * RAD, size }, cut: null, light: ease(s / 2.5) };
}
function picture(s) { const { stand, cut, light } = at(s); caster.paint(px, w, h, 0, E.eyeOf(stand), E.lookOf(stand, cut), scale, palette, GROUND, minute); if (light < 1) for (let i = 0; i < px.length; i += 1) { const v = px[i]; px[i] = ((255 << 24) | ((5 + (((v >>> 16) & 255) - 5) * light) << 16) | ((7 + (((v >>> 8) & 255) - 7) * light) << 8) | (3 + ((v & 255) - 3) * light)) >>> 0; } return stand; }
const label = (s) => (turnOnly ? `${minute}:00${opt('cut', '') ? '  CUT OPEN' : ''}` : s < 2.5 ? '' : s < 7.5 ? 'WEB DRAWN LARGER THAN LIFE' : s < 13 ? 'A MODEL. NOBODY CAN STAND HERE' : s < 22.5 ? '' : s < 25.5 ? '' : `${Math.round(2 * E.LENS * at(s).stand.size * 200) * 10} MILLION LIGHT-YEARS ACROSS`);
if (opt('stills', '')) { for (let s = 1.25; s < LONG; s += 2.5) { const st = picture(s); png(`${opt('stills', '')}/film-${String(s * 100).padStart(4, '0')}.png`, px, w, h, 2); console.log(s, 'size', st.size.toFixed(2)); } return; }
const [i0, k0] = opt('part', '0/1').split('/').map(Number), all = LONG * FPS, from = Math.floor((all * i0) / k0), to = Math.floor((all * (i0 + 1)) / k0), raw = `${out}.${i0}.raw`, fd = fs.openSync(raw, 'w'); let worst = 0; const ms = [];
for (let f = from; f < to; f += 1) { const t = performance.now(); picture(f / FPS); const took = performance.now() - t; ms.push(took); worst = Math.max(worst, took); captionOf(px, w, h, label(f / FPS)); fs.writeSync(fd, new Uint8Array(px.buffer)); } fs.closeSync(fd); ms.sort((a, b) => a - b); console.log(`part ${i0}: ${to - from} pictures, ${ms[ms.length >> 1].toFixed(1)} ms middle, ${worst.toFixed(1)} the longest`);
if (k0 === 1) { spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(FPS), '-i', raw, '-vf', 'scale=iw*4:ih*4:flags=neighbor,format=yuv420p', '-c:v', 'libx264', '-crf', '16', '-maxrate', '6200k', '-bufsize', '12400k', '-preset', 'slow', '-movflags', '+faststart', out], { stdio: 'inherit' }); fs.rmSync(raw); console.log(`${out}: ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`); }
