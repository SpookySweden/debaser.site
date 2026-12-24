// Four stills of a hand's work for the coordinator (not for Luke: they stand on today's ground): from the ground, from 1.02 and 1.05 radii, and taken back. 1920 x 1080, DOT SIZE 4.
//   node Temp/hand/stills.cjs <folder>
const path = require('node:path'); const { open, overCell, unit } = require('./scene.cjs'); const sharp = require('sharp');
const out = path.resolve(process.argv[2] ?? 'docs/lanes/hand-on-a-world'), [W, H] = [480, 270];
const S = open({ nth: 10, W, H }); S.air = 1000; const way = overCell(S, 5212, 1.0045).t; S.whole();
const save = async (name) => { const px = Buffer.alloc(W * H * 3); S.px.forEach((c, i) => { px[i * 3] = c & 255; px[i * 3 + 1] = (c >> 8) & 255; px[i * 3 + 2] = (c >> 16) & 255; }); await sharp(px, { raw: { width: W, height: H, channels: 3 } }).resize(W * 4, H * 4, { kernel: 'nearest' }).png({ palette: true }).toFile(path.join(out, name)); };
const over = (q, away) => { const t = unit(way.map((v, i) => v - way.reduce((x, c, k) => x + c * q.at[k], 0) * q.at[i])); S.look(unit(q.at.map((v, i) => v - t[i] * (away - 1) * 2.2)), t, away); S.whole(); };
(async () => {
  const q = S.under(W * 0.5, H * 0.62), P = S.H.places, at = (dx, dy) => { const [x, y] = [P.iIn(q.key) * 16 + q.x + dx, P.jIn(q.key) * 16 + q.y + dy]; return { key: P.keyOf(P.faceIn(q.key), x >> 4, y >> 4), x: x & 15, y: y & 15 }; };
  // A basin dug, a wall of rock on one side, a great rain into it, lava into its edge.
  S.run(90, () => S.hand('lower', q, 34)); for (let k = -4; k <= 4; k += 1) S.run(70, () => S.hand('raise', at(k * 9, 46), 9)); S.run(420, () => S.hand('rain', q, 30)); S.run(900); S.run(110, () => S.hand('lava', at(-34, 8), 7)); S.run(150);
  S.tell(true); S.whole(); await save('2-1-from-the-ground.png'); S.run(3000); S.tell(true);
  over(q, 1.02); await save('2-2-from-1.02-radii.png'); over(q, 1.05); await save('2-3-from-1.05-radii.png');
  // Taken back: told as the helper tells it, as before any hand.
  const none = [...S.eye.last.keys()].map((key) => ({ key, rise: new Int16Array(256), kind: new Uint8Array(256) })); S.eye.last.clear(); S.H.shown.take(S.shown, [...S.ts.seen.values()][0].tiles, none); S.L.TL.handOn.before = (wt, frame) => S.H.shown.lay(S.shown, frame, 1e9, () => 0);
  overCell(S, 5212, 1.0045); S.whole(); await save('2-4-taken-back.png');
})();
