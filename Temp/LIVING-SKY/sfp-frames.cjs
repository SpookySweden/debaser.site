/**
 * STARFIELDPLUS's own sky (no galaxy portrait: the background as it is outside OMEGA), a few pictures, as one hash on stdout.
 * `check-omega-clouds` runs it on these sources and on the ones before LIVING SKY part 2 (SIM_SRC / NEBULAE_SRC), and they must
 * be the same dot for dot. Run: node Temp/LIVING-SKY/sfp-frames.cjs
 */
const crypto = require('node:crypto');
const kit = require('../omega-crowd/portrait-kit.cjs');
const { ST, K } = kit;
const { STARFIELD_PLUS_DEF } = kit.of('starfieldplus', 'def.ts');
const [W, H] = [320, 180];
const hash = crypto.createHash('sha1');
for (const nebulae of [0, 60, 100]) {
  const values = K.parseValues(STARFIELD_PLUS_DEF, { music: 0, moments: 0, nebulae });
  const e = kit.env(W, H);
  const state = ST.newStars(W, H);
  ST.goTo(state, 7, values);
  for (let n = 0; n < 6; n += 1) {
    ST.starfieldplusEngine.step(state, values, e);
    const pixels = new Uint32Array(W * H);
    ST.starfieldplusEngine.render(state, values, pixels, kit.palette, e);
    hash.update(Buffer.from(pixels.buffer));
  }
}
console.log(hash.digest('hex'));
