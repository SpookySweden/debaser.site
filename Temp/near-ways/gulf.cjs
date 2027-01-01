/** The gulf: from among the suns to one sun's system, by the wheel, a still at each so many rolls. node Temp/near-ways/gulf.cjs <out.png> <case> <first still's roll> <every> <stills> [today] [columns, 3] [width, 600] */
const { stand } = require('./kit.cjs'), path = require('node:path'), fs = require('node:fs'), { execFileSync } = require('node:child_process');
const [out, which, first, every, stills, today, cols = '3', wide = '600'] = process.argv.slice(2), W = 600, H = 323;
const T = stand(which, { near: today !== 'today', w: W, h: H }), { g, who, St, Wh } = T;
for (const off of (process.env.OFF || '').split(',').filter(Boolean)) if (T.N) T.N[off] = false;
(async () => {
  St.goTo(g, who.sun, T.gv()); for (let q = 0; q < 700 && g.visit.arrive < 1; q += 60) T.go(60, 60);
  const s = g.systems[who.sun], stars = Wh.starsOf(g) / Wh.sunIn(g), zoom = St.ZOOM_SYSTEM * (St.zoomMost(g, g.visit, T.gv()) / stars / St.ZOOM_SYSTEM) ** Number(process.env.FROM || 0.42) * stars;
  for (let k = 0; k < 60; k += 1) { Object.assign(g.visit, { zoom, shown: zoom, yaw: Math.atan2(-s.x, -s.z), pitch: -0.5 }); T.go(1, 6); }
  const list = [], told = []; T.point(null);
  for (let roll = 0; list.length < Number(stills) && roll < 90; roll += 1) {
    if (roll > 0) T.act('wheel-in');
    let i = 0; const took = []; T.go(18, 2); { const t = process.hrtime.bigint(); T.draw(); took.push(Number(process.hrtime.bigint() - t) / 1e6); }
    if (process.env.UPTO && roll > Number(process.env.UPTO)) break; if (roll < Number(first) || (roll - Number(first)) % Number(every) !== 0) continue;
    const f = path.join(path.dirname(out), `gulf-${process.pid}-${list.length}.png`), b = Buffer.alloc(W * H * 3); let light = 0;
    for (; i < T.pixels.length; i += 1) { const q = T.pixels[i]; b[i * 3] = q & 255; b[i * 3 + 1] = (q >>> 8) & 255; b[i * 3 + 2] = (q >>> 16) & 255; light += Math.max(q & 255, (q >>> 8) & 255, (q >>> 16) & 255); }
    await require('sharp')(b, { raw: { width: W, height: H, channels: 3 } }).png().toFile(f);
    const along = T.K.at('starfieldplus/faraway').farNow.along; let rays = ''; try { rays = ` rays ${T.K.at('starfieldplus/one-light').SUN_TOLD.rays.toFixed(0)}`; } catch { /* today */ }
    list.push(`${f}=${today === 'today' ? 'TODAY' : 'NEW'} roll ${roll}`); told.push(`${roll}: along ${along.toFixed(2)} light ${(light / T.pixels.length).toFixed(1)}${rays}`);
  }
  console.log(which, told.join(' | '));
  execFileSync(process.execPath, [path.join(__dirname, '..', 'NEAR-WAYS', 'sheet.cjs'), out, cols, wide, ...list]);
  if (process.env.KEEP) for (const [i, f] of list.entries()) fs.renameSync(f.split('=')[0], path.join(process.env.KEEP, `${which}-${today === 'today' ? 'today' : 'new'}-${i}.png`));
  else for (const f of list) fs.rmSync(f.split('=')[0]);
})();
