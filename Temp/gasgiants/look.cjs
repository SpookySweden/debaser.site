/*
 * GAS GIANTS (DESCENT 7b on OMEGA) as pictures: OMEGA's own HOME galaxy at Luke's setup (600 x 323 cells, 4 px squares), a
 * world followed the way he follows one and rolled down to the bottom, drawn by the real engine. Node only, no browser.
 *   node Temp/gasgiants/look.cjs <out folder> [list] [gas] [ring] [odd] [--w 600 --h 323] [--time]
 */
const path = require('node:path');
const fs = require('node:fs');
const sharp = require('sharp');
const kit = require('../omega-crowd/portrait-kit.cjs');
const world = require('./world.cjs');

setTimeout(() => process.exit(3), 10 * 60_000).unref();
const args = process.argv.slice(2);
const num = (name, d) => (args.includes(name) ? Number(args[args.indexOf(name) + 1]) : d);
const [W, H] = [num('--w', 600), num('--h', 323)];
const out = path.resolve(args[0]);
fs.mkdirSync(out, { recursive: true });

async function png(pixels, file) {
  const raw = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i += 1) {
    const p = pixels[i] === 0 ? kit.ground : pixels[i];
    raw[i * 3] = p & 255;
    raw[i * 3 + 1] = (p >>> 8) & 255;
    raw[i * 3 + 2] = (p >>> 16) & 255;
  }
  await sharp(raw, { raw: { width: W, height: H, channels: 3 } }).resize(W * 4, H * 4, { kernel: 'nearest' }).png().toFile(file);
  console.log(file);
}

(async () => {
  const w = world.open(W, H);
  const list = world.giants(w);
  if (args.includes('list')) for (const one of list) console.log(`${one.name} (system ${one.k}) planet ${one.p}: ${one.kind}, radius ${one.radius.toFixed(2)}${one.ring ? ', ringed' : ''}`);
  const picks = {
    gas: list.filter((one) => one.kind === 'gas' && !one.ring).slice(0, num('--many', 2)),
    ring: list.filter((one) => one.kind === 'gas' && one.ring).slice(0, num('--many', 2)),
    odd: list.filter((one) => one.kind === 'anomaly'),
  };
  for (const what of ['gas', 'ring', 'odd']) {
    if (!args.includes(what)) continue;
    for (const one of picks[what]) {
      const state = world.follow(w, one.k, one.p);
      const name = `${what}-s${one.k}p${one.p}`;
      let n = 0;
      await png(world.picture(w, state), path.join(out, `${name}-0-arrived.png`));
      for (; n < 80 && world.notch(w, state); n += 1);
      world.run(w, state, 240);
      const low = world.picture(w, state);
      await png(low, path.join(out, `${name}-1-bottom.png`));
      console.log(`${name}: ${n} rolls to the bottom, ${world.away(state).toFixed(3)} radii from its middle`);
      world.run(w, state, 300);
      await png(world.picture(w, state), path.join(out, `${name}-2-five-seconds-on.png`));
      if (args.includes('--turn')) {
        for (const yaw of [1.2, 2.6]) {
          state.visit.yaw += yaw;
          world.run(w, state, 60);
          await png(world.picture(w, state), path.join(out, `${name}-3-turned-${yaw}.png`));
        }
      }
      if (args.includes('--time')) console.log(`${name}: ${world.time(w, state)}`);
    }
  }
})();
