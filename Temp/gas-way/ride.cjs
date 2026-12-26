// THE FILM'S OWN RIDE, picture by picture, for the film, single moments of it and the claims about it: a second whole; in by rolls, slower among the clouds; there four seconds and more; and out.
const [W, H, FRAMES] = [600, 323, 750];
/**
 * `P` is a page (`page.cjs`, this copy's or another's). `draw(f)`: whether picture `f` is drawn (absent: all). `see(f, cells, state)` gets each drawn one, before the next is; it may be waited for.
 * What isn't drawn is only stepped, which costs next to nothing; the clouds near by need a second of drawn pictures before one that is looked at.
 */
async function ride(P, { k = 7, p = 3, to = FRAMES, draw = () => true, see }) {
  const { world, WAY } = P; WAY.GAS_WAY.on = true;
  // (The page sheds a little of the sky's detail by the clock when pictures are slow. Here that clock stands: or a busy machine makes another film, by some cells among the stars.)
  P.kit.of('starfieldplus', 'grand.ts').CARE.now = () => 0;
  const w = P.open(W, H), state = world.follow(w, k, p), px = new Uint32Array(W * H);
  P.ready(state, k, p);
  // (190 pictures: it practises on the first 120, and comes in over the next.)
  for (let n = 0; n < 190; n += 1) { world.run(w, state, 1); P.draw(w, state, px); }
  state.visit.zoom = 0.8; for (let n = 0; n < 60; n += 1) { world.run(w, state, 1); if (n > 40 || draw(0)) P.draw(w, state, px); }
  let next = 30;
  for (let f = 0; f < to; f += 1) {
    const z = state.visit.zoom;
    if (f < 400 && f >= next && z > 0.0062) { P.act(w, state, 'zoom-in'); next = f + (z > 0.05 ? 9 : 16); }
    if (f >= 440 && f >= next && z < 0.78) { P.act(w, state, 'zoom-out'); next = f + (z > 0.03 ? 8 : 18); }
    world.run(w, state, 2);
    if (!draw(f)) continue;
    P.draw(w, state, px); const wait = see(f, px, state); if (wait) await wait;
  }
  return state;
}
module.exports = { ride, W, H, FRAMES };
