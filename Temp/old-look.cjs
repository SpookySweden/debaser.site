// DROWNED and SALT WORLDS: a rough look, any views of one world. node Temp/old-look.cjs <out.png> <system> <planet> <from|x,y,z,away,...>
const fs = require('node:fs');
const D = require('./old-draw.cjs');
const [out, k, p, ...views] = process.argv.slice(2);
const s = D.subject(Number(k), Number(p));
console.log(s.body.id, s.world.kind, 'light', s.world.light.toFixed(2));
const W = 304;
const H = 200;
const pics = views.map((v) => {
  const t0 = Date.now();
  const n = v.split(',').map(Number);
  const view = n.length === 4 ? { from: n.slice(0, 3), r: n[3] } : { at: n.slice(0, 3), heading: n.slice(3, 6), away: n[6] };
  const sun = process.env.SUN ? D.unit(process.env.SUN.split(',').map(Number)) : D.unit([-0.7, 0.3, 0.65]);
  const px = D.draw(s, { ...view, sun, noCloud: process.env.CLOUD === undefined }, W, H);
  console.log(v, Date.now() - t0, 'ms');
  return px;
});
const S = D.sheet(pics, W, H, 2, 2);
fs.writeFileSync(out, D.png(S.w, S.h, S.out));
