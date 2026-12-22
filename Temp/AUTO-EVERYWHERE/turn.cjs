/* AUTO EVERYWHERE: what the camera does as the dots change, frame by frame, against frames where nothing changes. node Temp/AUTO-EVERYWHERE/turn.cjs */
const P = require('../NIGHT-SKY/pictures.cjs'); const p = P.into(); const k = P.near(p.sky, 0.45);
const size = (cell) => { Object.assign(p.env, { w: Math.ceil(1920 / cell), h: Math.ceil(1080 / cell) }); p.px = new Uint32Array(p.env.w * p.env.h); };
size(4); P.stand(p, k, { zoom: 0.02 }); for (let n = 0; n < 100; n += 1) { p.skip(1); p.draw(); }
let c = { ...p.sky.camera };
const say = (what) => { const d = p.sky.camera; console.log(what, 'moved', Math.hypot(c.x - d.x, c.y - d.y, c.z - d.z).toExponential(2), 'turned', (Math.acos(Math.min(1, c.fx * d.fx + c.fy * d.fy + c.fz * d.fz)) * 57.3).toFixed(4), 'focal/h', (d.focal / p.env.h).toFixed(4), JSON.stringify({ yaw: p.sky.visit.yaw, pitch: p.sky.visit.pitch, z: p.sky.visit.shown })); c = { ...d }; };
for (let n = 0; n < 4; n += 1) { p.skip(1); say('step'); p.draw(); say('draw'); }
size(5); p.draw(); say('new size, draw'); for (let n = 0; n < 6; n += 1) { p.skip(1); say('step'); p.draw(); say('draw'); }
