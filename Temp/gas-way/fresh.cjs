// THE SAME VIEW DRAWN FRESH: beside each picture of the film the very same view drawn whole and at once (`still`), as clouds are when nothing is carried over from the pictures before; and the
// same view of a world with no cloud on it (the sky, its haze, the stars), so that one can tell what is cloud. What the moving picture has and those haven't is a fault of the moving.
const { anew } = require('./quick.cjs'), path = require('node:path'), { ride, W, H } = require('./ride.cjs'), F = require('./faults.cjs');
/** The curls (`curls.ts`) that leave a world without a cloud: its lower deck under where heads stand (`near.ts` gather), no tower, no veil. */
const BARE = [62, 128];
/**
 * Rides the film with the code of the copy at `root`, and gives each picture that `look(f)` asks for: `see({ f, moved, fresh, bare, over })`, cells all, `over`: which look over the horizon.
 * `bare: false`: without the cloudless one. Each kit has its rings and its map for itself, so nothing here touches the ride.
 */
async function besideFresh(root, { from = 90, to, look, bare: wants = true, see }) {
  const kitFile = path.join(root, 'Temp/gas-way/kit.cjs'), one = anew(kitFile), two = wants ? anew(kitFile) : null, P = anew(path.join(root, 'Temp/gas-way/page.cjs'));
  const D = P.kit.of('starfieldplus', 'gas', 'draw.ts'), was = D.drawGas; let on = false, got = null, whole = null, none = null;
  D.drawGas = (px, w, h, v, look2, skin, ...rest) => {
    if (!on || w !== W) return was(px, w, h, v, look2, skin, ...rest);
    // (What stood there before: the stars, and its ring. And the view as it is asked for: the page may write in it again.)
    const under = px.slice(), view = { ...v, frame: Array.from(v.frame), still: true }, said = was(px, w, h, v, look2, skin, ...rest);
    got = { moved: px.slice(), under, view, look: look2, skin }; return said;
  };
  await ride(P, { to, draw: (f) => { on = f >= from && look(f); return f >= from; }, see: (f) => {
    if (got === null) return; const { moved, under, view, look: ink, skin } = got; got = null;
    whole ??= one.S.makeSkin(skin.air, skin.curls);
    const fresh = under.slice(), again = (K, px, of) => K.D.drawGas(px, W, H, view, ink, of, 1e9); again(one, fresh, whole);
    let bare = null;
    if (wants) { none ??= two.S.makeSkin({ ...skin.air, cells: new Uint8Array(skin.air.cells.length) }, skin.curls.map((c) => Uint8Array.from(c, (_, n) => BARE[n & 1]))); bare = under.slice(); again(two, bare, none); }
    const rays = one.D.gasRays(W, H, view);
    see({ f, moved, fresh, bare, over: F.overHorizon(W, H, rays), height: view.height });
  } });
}
module.exports = { besideFresh, W, H };
