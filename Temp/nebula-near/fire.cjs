/*
 * THE FINE FIRE (`kept.ts` `Fires`) at rest: one picture made ahead where one stands, bare and with a tenth, a fifth, .. of its dots looked at again; its fine edges against the truth's, and what those cost.
 *   node Temp/nebula-near/fire.cjs truths=<folder of row.cjs truth> [roll=30,32,34] [dots=230] [most=0.1,0.2,0.3]       Temp/shots/near/fire-<roll>.png: the truth, bare, then each
 */
const { ride } = require('./ride.cjs'), fs = require('node:fs'), path = require('node:path'), { ROOT } = require('./cloud.cjs'), { spawn } = require('node:child_process'), { png } = require('../NEBULAE/png.cjs');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), rolls = (opt.roll ?? '30,32,34').split(','), dots = Number(opt.dots ?? 230), mosts = (opt.most ?? '0.1,0.2,0.3').split(',').map(Number), [W, H] = [600, 323];
if (rolls.length > 1) for (const r of rolls) spawn(process.execPath, [__filename, ...process.argv.slice(2).filter((a) => !a.startsWith('roll=')), `roll=${r}`], { stdio: 'inherit' });
else ride({ told: '0', blind: '1' }, (p, i) => {
  if (i.n !== Number(rolls[0])) return;
  const { L, it } = p, of = (n) => L.of(`starfieldplus/nebula/${n}.ts`), [V, K, MK] = [of('volume'), of('kept'), of('makers')], eye = p.eyeAt(), f = eye.focal, S = L.of('seeing/layers.ts'), now = () => Number(process.hrtime.bigint()) / 1e6;
  const v = V.finish(MK.makeNebula({ ...it.making, side: 96 })); V.finish(V.lightVolume(v, it.ageAt(p.hour()), (k) => it.on[k]));
  const inks = p.inks ?? { eye: S.eyeOf('natural', p.palette), ground: p.env.ground & 0xffffff, expose: 1 }, fr = K.front(eye, W / 2 / f, H / 2 / f, 1.42, dots), c = { v, on: it.on, x: eye.x, y: eye.y, z: eye.z }, law = { near: true, inside: true, cell: 1 / f };
  let t = now();
  const tiles = V.finish(K.paintDeep(c, fr, inks, 1, law)), bare = now() - t, b = fs.readFileSync(path.join(opt.truths, `${i.n}.px`)), truth = new Uint32Array(b.buffer, b.byteOffset, W * H), cards = [truth], k = Math.round((W * 1.42) / dots);
  const told = (px) => { let [e, r, d, s] = [0, 0, 0, 0]; for (let y = 0; y < H; y += 1) for (let x = 0; x + 2 < W; x += 1) { const q = px[y * W + x]; if (Math.abs((q & 255) - (px[y * W + x + 2] & 255)) > 40) e += 1; if ((q & 255) - Math.max((q >>> 8) & 255, (q >>> 16) & 255) > 60) r += 1; const z = truth[y * W + x]; d += Math.abs((q & 255) - (z & 255)); s += z & 255; } return `edges ${((100 * e) / W / H).toFixed(1)}, red ${((100 * r) / W / H).toFixed(1)}, cell by cell ${((100 * d) / s).toFixed(0)}% other`; };
  const lay = (fire) => { const s = new Int32Array(W * H), how = { light: 1, hides: 1, scattered: true, ground: p.env.ground & 0xffffff, big: 0, full: true }, take = []; for (let n = 0; n < 9; n += 1) { s.fill(0); const q = now(); K.layBetween(s, W, H, eye, { tiles, x: eye.x, y: eye.y, z: eye.z, fire }, null, 0, 0, 256, 0, 1, how); take.push(now() - q); } take.sort((a, q) => a - q); const px = Uint32Array.from(s, (q) => ((q & 0xffffff) === 0 ? p.env.ground : (q & 0xffffff) | 0xff000000) >>> 0); cards.push(px); return `${told(px)}, laid in ${take[4].toFixed(1)} ms`; };
  const says = [`${i.off.toFixed(2)} off. truth ${told(truth)}\n   bare (${bare.toFixed(0)} ms): ${lay(null)}`];
  for (const most of mosts) { t = now(); const fires = { k, at: K.firesIn(tiles, most, 1.42) }, chose = now() - t; t = now(); const its = V.finish(K.paintDeep(c, fr, inks, 1, law, [], fires)), took = now() - t, fire = K.fireOf(fires, fr, its); fire.come = 256; says.push(`   ${most} (${fires.at.length} dots, ${k} x ${k}; chosen in ${chose.toFixed(1)} ms, looked at in ${took.toFixed(0)}): ${lay(fire)}`); }
  console.log(says.join('\n')); png(path.join(ROOT, 'Temp/shots/near', `fire-${i.n}.png`), cards, 3, W, H, 1, 0x202020); process.exit(0);
});
