// One still: node Temp/valley/still.cjs out.png --at river:1800:2.5 (metres along it, and to its left) or x,y --yaw degrees --pitch degrees [--sun azimuth,height] [--size 384x216] [--k 1] [--up 1.7] [--number 1] [--ss 3] [--wide 74]
const { kept } = require('./make.cjs'), land = require('./land.cjs'), drawer = require('./draw.cjs'), png = require('./png.cjs');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const L = kept(Number(opt('number', 1))), A = land(L), [W, H] = opt('size', '384x216').split('x').map(Number), rad = Math.PI / 180;
const where = (s) => { if (!s.includes(':')) return s.split(',').map(Number).concat(0); const [name, q, side = 0] = s.split(':'), r = L.reaches[name === 'river' ? 0 : Number(name)], n = Math.round(q), a = r.P[n - 1], b = r.P[n + 1], l = Math.hypot(b.x - a.x, b.y - a.y); return [r.P[n].x - ((b.y - a.y) / l) * side, r.P[n].y + ((b.x - a.x) / l) * side, Math.atan2(b.y - a.y, b.x - a.x) / rad]; };
const D = drawer(A, W, H, Number(opt('ss', 3)));
const shots = opt('shots') ? JSON.parse(require('node:fs').readFileSync(opt('shots'), 'utf8')) : [{ out: args[0], at: opt('at', 'river:1700:3'), yaw: Number(opt('yaw', 0)), along: args.includes('--along'), pitch: Number(opt('pitch', -6)), sun: opt('sun', '200,38'), up: Number(opt('up', 1.7)), wide: Number(opt('wide', 74)) }];
for (const s of shots) {
  const [x, y, way] = where(s.at), z = Math.max(A.ground(x, y).z, 0), [az, el] = (s.sun ?? '200,38').split(',').map((v) => v * rad); // (azimuth from north, clockwise)
  const t = performance.now(), f = D.draw({ x, y, z: z + (s.up ?? 1.7), yaw: ((s.along ? way : 0) + s.yaw) * rad, pitch: s.pitch * rad, wide: s.wide ?? 74 }, [Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el), Math.sin(el)], 0, { calm: true });
  png(s.out, f.px, W, H, Number(opt('k', 1))); console.log(s.out, Math.round(performance.now() - t), 'ms', JSON.stringify(f.took), f.tris, f.stones, f.tufts, [x, y, z].map((v) => v.toFixed(1)).join());
}
