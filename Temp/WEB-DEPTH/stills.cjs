/*
 * Stills through the site's own eye: node Temp/WEB-DEPTH/stills.cjs <out> [--minute 27] [--views shape,cut,fill,room] [--turn 10] [--w 384 --h 216] [--by 4]
 *   [--set gain=1.2,...: PAINT]  [--soft from,gone]  [--size a: the size for all of them]  [--name x: put before each file's name]
 */
'use strict';
const { lib, png, engine, opt, ripples, centre, grains } = require('./kit.cjs'), minute = Number(opt('minute', 27)), E = lib('cyclical/web-eye.ts'), P = lib('cyclical/web-paint.ts'), w = Number(opt('w', 384)), h = Number(opt('h', 216)), n = Number(opt('n', 456));
for (const [q, v] of String(opt('set', '')).split(',').filter(Boolean).map((s) => s.split('='))) P.PAINT[q] = Number(v);
if (opt('soft', '')) [P.SOFT.from, P.SOFT.gone, P.SOFT.gold = P.SOFT.gold, P.SOFT.cold = P.SOFT.cold, P.SOFT.left = P.SOFT.left] = opt('soft', '').split(',').map(Number);
if (opt('shape', '')) [P.SHAPE.full, P.SHAPE.out, P.SHAPE.uneven] = opt('shape', '').split(',').map(Number);
const k = lib('cyclical/web-cast.ts').newCaster(), c = centre(n), g = grains(n, minute), px = new Uint32Array(w * h), { palette } = engine(), R = Math.PI / 180, own = lib('cyclical/web-moment.ts').scaleOf(ripples(n).amp);
k.hold(g.map((q, level) => ({ grains: q, level, falling: P.fallingOf(q, c.place, (n * 2.39996) % 6.28318), late: false }))); const block = [0.5, 0.25, 0].map((v, q) => v + 2 * Math.round((c.place[q] - v) / 2)), more = opt('turn', '') === '' ? null : Number(opt('turn', 0));
for (const [name, to, size, turn, tip] of [['shape', c.place, E.SIZES.far, 10, 12], ['cut', c.place, E.SIZES.far, 10, 12], ['fill', block, 1.15, 14, 6], ['room', block, 0.6, 60, 2]]) {
  if (!opt('views', 'shape,fill,room').split(',').includes(name)) continue; const s0 = { at: [0, 0, 0], turn: (more ?? turn) * R, tip: tip * R, size: Number(opt('size', size)) }, a = E.eyeOf(s0).ahead, s = { ...s0, at: to.map((v, q) => v - a[q] * s0.size) }, cut = name === 'cut' ? { n: a.map((v) => -v), d: -a.reduce((t, v, q) => t + v * c.place[q], 0) + 0.02 } : null;
  k.paint(px, w, h, 0, E.eyeOf(s, w, h), E.lookOf(s, cut, c.place), own, palette, 0xff050703, minute); if (opt('label', '')) require('./words.cjs').captionOf(px, w, h, `${minute} MIN${name === 'cut' ? '  CUT' : ''}`, 2, 0xffe9f4f7 >>> 0, true); png(`${process.argv[2]}/${opt('name', '')}${name}-${minute}.png`, px, w, h, Number(opt('by', 4)));
}
