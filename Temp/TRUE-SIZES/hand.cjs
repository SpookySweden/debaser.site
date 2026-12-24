/* TRUE SIZES 3: a hand drags the ground, from above the deck, in it and under it, deck off and on: does the place under the hand go as far, and do the clouds go with it with no flash? node hand.cjs <out.png> */
const B = require('./bench.cjs');
const { over } = require('./low.cjs');
if (require.main === module) (async () => {
  const at = {}, stills = [];
  for (const on of [[], ['deck']]) {
    const p = B.start(B.ROOT, { on }).open(24), it = over(p, { nth: 4 });
    for (const high of [0.02, 0.0045, 0.0015]) {
      it.to(high); p.st.passage = undefined;
      for (let k = 0; k < 40; k += 1) { p.skip(1); p.draw(); }
      const c = p.sky.visit.terrain.c, from = [...c.g], [x, y] = [240, 200];
      let last = Uint32Array.from(p.px), most = 0, sum = 0, flash = 0, light = null;
      const mean = (px) => { let s = 0; for (const v of px) s += (v & 255) + ((v >> 8) & 255) + ((v >> 16) & 255); return s / px.length / 3; };
      for (let k = 0; k <= 40; k += 1) {
        p.env.pointer = { x: x + k * 2, y: y - k * 0.5, down: k < 40 };
        if (k === 0) p.O.omegaEngine.press(p.st, x, y, p.v, p.env);
        p.skip(1); p.draw();
        let n = 0; for (let i = 0; i < last.length; i += 1) if (last[i] !== p.px[i]) n += 1;
        const now = mean(p.px); if (light !== null) flash = Math.max(flash, Math.abs(now - light)); light = now;
        most = Math.max(most, n / last.length); sum += n / last.length / 41; last = Uint32Array.from(p.px);
        if (k === 20) stills.push([`${on.length ? 'DECK' : 'BEFORE'} · DRAGGED AT ${high}`, B.shown(p)]);
      }
      p.env.pointer = null;
      const turn = Math.acos(Math.min(1, from[0] * c.g[0] + from[1] * c.g[1] + from[2] * c.g[2]));
      (at[high] ??= []).push({ turned: (turn / high).toFixed(3), changed: (100 * sum).toFixed(1) + '% a picture', most: (100 * most).toFixed(1) + '%', flash: flash.toFixed(2) });
    }
  }
  console.log(JSON.stringify(at, null, 1));
  const n = stills.length / 2;
  if (process.argv[2]) for (let i = 0; i < n; i += 1) await B.beside([stills[i], stills[i + n]], process.argv[2].replace('.png', `-${i}.png`));
  process.exit(0);
})();
