/** Real galaxies of cycle 420 as OMEGA makes them, each with its sky (as much of one as the book reads), its fate, its book and what that was written from. */
function galaxiesOf(K, patches) {
  const B = K.at('cyclical/book');
  const H = K.at('cyclical/book-held');
  const cycle = K.R.makeCycle(0, 420, { detail: 'low' });
  const rails = K.R.patchRailsOf(cycle);
  const places = K.P.placesOf(cycle);
  const { buildGalaxy } = K.at('cyclical/structure');
  const { seeded } = K.at('starfieldplus/universe');
  const wanted = Array.isArray(patches) ? patches : patches(rails, places);
  return wanted.map((patch) => {
    const kind = K.P.KIND_IDS[places.kind[patch]];
    const seed = K.R.hash(1205, 12, 0, 420, patch % 190, Math.floor(patch / 190));
    const { systems, portrait } = buildGalaxy(seed, { kind, heart: K.P.heartOf(kind, seed) });
    const random = seeded(K.R.hash(1205, 77, 420, patch));
    const tau = K.P.PLACE_IDS[places.place[patch]] === 'void' ? 0.12 + 0.08 * random() : 0.035 + 0.025 * random();
    const fate = { ignite: rails.ignite[patch], tau, swallow: rails.swallow[patch] };
    const input = H.bookInput(systems, portrait.field, seed, fate);
    return { patch, kind, seed, fate, sky: { systems, portrait }, input, book: B.bookOf(input) };
  });
}
module.exports = { galaxiesOf };
