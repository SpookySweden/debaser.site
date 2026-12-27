/*
 * LOOK BACK: OMEGA in pure Node at Luke's window's size (600 x 323 cells, CYCLE 10, DETAIL HIGH), at one planet, the page's own inks on near-black, with the law on or off. Shared by the scripts beside it.
 *   stand(on, { stage, out, turn, detail })   there, at rest; `out`: so many rolls back out; `turn`: turned so many presses of an arrow
 *   me.at(minute)                             the hour's minute, straight to it (the sky has no memory), and some pictures for what eases
 *   me.alone                                  those alone, on black (for a builder's eye, never a picture of OMEGA)
 *   me.specks                                 how many far galaxies the last picture drew
 */
const fs = require('node:fs'), path = require('node:path');
const E = require('../even-wheel/kit.cjs');
const [W, H] = [600, 323];
const HOUR = 414 * 600_000; // (`../no-hitch/kit.cjs`: the cycle it plays in, of ten minutes each)
function stand(on, { stage = 'world', out = 0, turn = [], w = W, h = H, root = E.ROOT, plants = [], plain = false } = {}) {
  const told = {};
  const me = E.place(root, stage, { w, h, plants, before: (L) => {
    const N = L('starfieldplus/nightsky.ts'), real = N.drawSmall;
    // (`plain`: nothing of the bench's own in the picture's time.)
    if (plain) N.drawSmall = (...a) => (told.specks = real(...a));
    else N.drawSmall = (...a) => { const alone = (told.alone ??= new Uint32Array(w * h)); alone.fill(0xff000000 >>> 0); const bare = new Uint32Array(w * h); real(bare, ...a.slice(1)); for (let i = 0; i < bare.length; i += 1) if (bare[i] !== 0) alone[i] = bare[i]; return (told.specks = real(...a)); };
    // (The page's own colours, put in before the first picture is drawn: what sees keeps the inks of the palette it first met, so later is too late.)
    const sky = L('cyclical/survey.ts').surveyEngine, draw = sky.render, X = L('engine.ts'), css = fs.readFileSync(path.join(E.ROOT, 'app/theme/tokens.css'), 'utf8');
    let own = false;
    sky.render = (s, v, px, palette, env) => {
      if (!own) { for (const n of X.DYES) palette[n] = X.pixelFromHex(new RegExp(`--dye-${n}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1]); env.ground = X.pixel(3, 7, 5); own = true; }
      return draw(s, v, px, palette, env);
    };
    if (on !== null) L('look-back-key.ts').LOOK_BACK.on = on;
  } });
  me.point(null);
  for (let k = 0; k < out; k += 1) { me.act('wheel-out'); E.rest(me, 12); }
  for (const way of turn) { me.act(way); E.rest(me, 6); }
  E.rest(me, 60);
  const epoch = me.L('cyclical/cycle.ts').CYCLE_EPOCH;
  Object.defineProperty(me, 'specks', { get: () => told.specks });
  Object.defineProperty(me, 'alone', { get: () => told.alone });
  me.minute = (m) => { me.now = epoch + HOUR + (m / 60) * 600_000; };
  me.at = (m, n = 40) => { me.minute(m - n / 600); E.rest(me, n); me.minute(m); me.picture(); return me; };
  return me;
}
module.exports = { stand, rest: E.rest, W, H, ROOT: E.ROOT };
