// REEFS AND RINGS' bench (docs/lanes/reefs/): the worlds of the sky with the switch on, from the site's own ground code, and their strings of islands.
const S = require('../terrain-bake2/loader.cjs');
const D = require('../dried-sea/lib.cjs');
const { square, unit } = D;
const WITH = ['READ.on', 'GROWN.reefs'];
/** Switches on for whatever is loaded next: the readable ground, and the reefs (or not). */
const switchOn = (reefs = true, ...more) => { process.env.SWITCH_ON = ['NEW_KINDS.drowned', ...more, 'READ.on', ...(reefs ? ['GROWN.reefs'] : [])].join(','); };
/** The worlds of a kind, in the sky's order: from `from`, `most` of them. */
function worldsOf(L, kind, most = Infinity, from = 0) {
  const out = [];
  let left = from;
  for (const e of L.Bo.makeBodies(L.systems)) for (const b of e.bodies) {
    if (out.length >= most || b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue;
    if (L.PLANET.worldBasics(b, e.suns[0]).kind !== kind || left-- > 0) continue;
    out.push({ id: b.id, w: L.T.makeWorld(b, e.suns[0]), b, sun: e.suns[0] });
  }
  return out;
}
/** A world's strings, each a list of islands with their numbers by name. */
function stringsOf(L, w) {
  const { FIELDS, STRIDE } = L.REEFS, out = [];
  let o = 0;
  for (const n of w.reefs?.strings ?? []) { const s = []; for (let k = 0; k < n; k += 1, o += STRIDE) { const i = { o }; for (const [name, at] of Object.entries(FIELDS)) i[name] = w.reefs.isles[o + at]; i.at = [i.x, i.y, i.z]; s.push(i); } out.push(s); }
  return out;
}
/** What lies at a place, and its height. */
const kindAt = (L, w, p, fp) => { const h = L.T.sample(w, p[0], p[1], p[2], fp, true); return [L.T.biomeAt(w, p[0], p[1], p[2], h, Math.hypot(L.T.OUT[1], L.T.OUT[2], L.T.OUT[3]) * L.T.RELIEF * (w.eight ? 3 : 1), 0.5), h]; };
/** How warm a string is: the mean of how well its coral lives. */
const warmth = (s) => s.reduce((a, i) => a + i.coral, 0) / s.length;
module.exports = { S, WITH, switchOn, worldsOf, stringsOf, kindAt, warmth, square, unit };
