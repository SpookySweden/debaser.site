/*
 * LOOK BACK: is what answers the pointer truly to be seen there? Every cell asked, at a world, on its ground, among the suns, at many minutes and turns: an answer is false when no far galaxy's own light, just as the night sky laid it, is left within reach.
 *   node Temp/look-back/asks.cjs <stage>
 */
const K = require('./kit.cjs'), me = K.stand(true, { stage: process.argv[2] }), N = me.L('cyclical/nightmap.ts'), A = me.L('starfieldplus/whereabouts.ts'), { farShown, farLaid } = me.L('starfieldplus/draw-behind.ts'), shown = (x, y, z) => farShown(me.state.galaxy, x, y, z);
let [answers, wrong, pictures, specks, heard] = [0, 0, 0, 0, 0];
for (const m of [17, 19, 21, 23.2, 26, 30, 34]) for (let t = 0; t < 5; t += 1) {
  me.at(m + t * 0.11, 5); me.act(t % 2 ? 'left' : 'up'); K.rest(me, 8);
  const { px, alone } = me, { w, h } = me.env, cam = A.galaxyCameraOf(me.state.galaxy), left = [];
  for (let i = 0; i < px.length; i += 1) if ((alone[i] & 0xffffff) !== 0 && alone[i] === px[i]) left.push(i);
  pictures += 1; specks += left.length;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { if (N.behindUnder(px, w, h, cam, x + 0.5, y + 0.5, shown, farLaid.black) === null) continue; answers += 1; if (!left.some((i) => Math.hypot((i % w) + 0.5 - x - 0.5, Math.floor(i / w) + 0.5 - y - 0.5) <= 3.5)) wrong += 1; }
  for (const i of left) if (N.behindUnder(px, w, h, cam, (i % w) + 0.5, Math.floor(i / w) + 0.5, shown, farLaid.black) !== null) heard += 1;
}
console.log(`asks ${process.argv[2]}: ${pictures} pictures, ${answers} cells answer, ${wrong} of them falsely; of ${specks} far galaxies left in the pictures (the map's own neighbours too, which say nothing) ${heard} answer`);
process.exitCode = answers > 0 && wrong * 200 <= answers ? 0 : 1;
