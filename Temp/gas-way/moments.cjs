// SINGLE MOMENTS OF THE FILM, by the film's own ride (`film.cjs`: the same rolls at the same pictures), as stills of 600 x 323 shown two for one. Only the second before each is drawn, so it takes some seconds.
//   node Temp/gas-way/moments.cjs <out folder> <seconds, by commas: 7.4,16.6> [k p] [--raw: each as cells too, 600 x 323 x 4 bytes]
setTimeout(() => process.exit(3), 170_000).unref();
const fs = require('node:fs'), path = require('node:path'), P = require('./page.cjs'), { kit, world, WAY, K } = P, args = process.argv.slice(2), raw = args.includes('--raw'), [out, when, k = '7', p = '3'] = args.filter((a) => !a.startsWith('--'));
const [W, H] = [600, 323], want = when.split(',').map((s) => Math.round(+s * 30)).sort((a, b) => a - b);
WAY.GAS_WAY.on = true;
const w = P.open(W, H), state = world.follow(w, +k, +p), px = new Uint32Array(W * H);
P.ready(state, +k, +p); fs.mkdirSync(out, { recursive: true });
for (let n = 0; n < 190; n += 1) { world.run(w, state, 1); P.draw(w, state, px); }
state.visit.zoom = 0.8; for (let n = 0; n < 60; n += 1) { world.run(w, state, 1); if (n > 40) P.draw(w, state, px); }
(async () => {
  let next = 30;
  for (let f = 0; f <= want[want.length - 1]; f += 1) {
    const z = state.visit.zoom;
    if (f < 400 && f >= next && z > 0.0062) { P.act(w, state, 'zoom-in'); next = f + (z > 0.05 ? 9 : 16); }
    if (f >= 440 && f >= next && z < 0.78) { P.act(w, state, 'zoom-out'); next = f + (z > 0.03 ? 8 : 18); }
    world.run(w, state, 2);
    if (want.some((n) => f <= n && f > n - 45)) P.draw(w, state, px);
    if (!want.includes(f)) continue;
    const at = Array.from(px, (v) => (v === 0 ? kit.ground : v)), file = path.join(out, `t${(f / 30).toFixed(f % 3 ? 2 : 1)}`);
    await K.png(at, W, H, `${file}.png`, 2); if (raw) fs.writeFileSync(`${file}.raw`, Buffer.from(Uint32Array.from(at).buffer));
    console.log(`${file}.png  zoom ${state.visit.shown.toFixed(4)}  height ${((state.visit.under ?? NaN) / WAY.DEEP).toFixed(2)} of the decks' depth`);
  }
  process.exit(0);
})();
