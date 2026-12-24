// How a reef's pieces look from each height: pieces of the ground REEF, and those of under 8 cells, in square views about warm coasts and strings.
//   node Temp/reefs/specks.cjs [ocean|temperate] [from] [most]
const D = require('./lib.cjs');
/** Pieces and small pieces of the samples set in `m` (n x n; one that touches the view's rim is not judged small). */
function pieces(m, n, least = 8) {
  const seen = new Uint8Array(n * n);
  let [all, small] = [0, 0];
  for (let j = 0; j < n * n; j += 1) {
    if (!m[j] || seen[j]) continue;
    const list = [j];
    let rim = false;
    seen[j] = 1;
    for (let a = 0; a < list.length; a += 1) {
      const x = list[a] % n, y = (list[a] / n) | 0;
      if (x === 0 || y === 0 || x === n - 1 || y === n - 1) rim = true;
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { if (x + dx < 0 || y + dy < 0 || x + dx >= n || y + dy >= n) continue; const q = (y + dy) * n + x + dx; if (m[q] && !seen[q]) { seen[q] = 1; list.push(q); } }
    }
    all += 1;
    if (list.length < least && !rim) small += 1;
  }
  return [all, small];
}
/** The ground as it is drawn: the kinds of the tiles of one level laid together about a place, `across` tiles to a side (all on one face of the cube). */
function laid(L, w, c, level, across = 12, rivers = null) {
  L.TL.faceOf(...c);
  const [f, a, b] = L.TL.FA, m = 1 << level, side = Math.min(across, m), n = side * 16;
  const from = (v) => Math.max(0, Math.min(m - side, Math.floor(((v + 1) / 2) * m - side / 2)));
  const [i0, j0] = [from(a), from(b)], kinds = new Uint8Array(n * n);
  for (let j = 0; j < side; j += 1) for (let i = 0; i < side; i += 1) {
    const t = L.TL.makeTile(f, level, i0 + i, j0 + j, null, w.eight);
    L.TL.bakeTile(w, t, 0, rivers);
    for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) kinds[(j * 16 + y) * n + i * 16 + x] = t.biome[y * 17 + x];
  }
  return { kinds, n };
}
/** From orbit (a face is 32 samples wide at level 1) to 0.02 radians to a view. */
const LEVELS = [3, 4, 5, 6, 7, 8];
/** By the level of the tiles: [pieces of reef, small ones]. */
function count(L, w, c, into = {}, levels = LEVELS) {
  for (const level of levels) {
    const { kinds, n } = laid(L, w, c, level);
    const [all, small] = pieces(kinds.map((b) => (b === L.G_BIOME.REEF ? 1 : 0)), n);
    into[level] = [(into[level]?.[0] ?? 0) + all, (into[level]?.[1] ?? 0) + small];
  }
  return into;
}
module.exports = { pieces, laid, count, LEVELS };
if (require.main === module) {
  D.switchOn();
  const L = require('../terrain-readable/lib.cjs').load(), { overCoast } = require('./look.cjs');
  const [kind = 'ocean', from = 0, most = 8] = process.argv.slice(2);
  const [coast, string] = [{}, {}];
  for (const { w } of D.worldsOf(L, kind, Number(most), Number(from))) {
    if (w.reefs === undefined) continue;
    count(L, w, overCoast(L, w).g, coast);
    const s = D.stringsOf(L, w).sort((a, b) => D.warmth(b) - D.warmth(a))[0];
    if (s !== undefined) count(L, w, s[Math.min(3, s.length - 1)].at, string);
  }
  const say = (o) => LEVELS.map((h) => `${h}: ${o[h]?.[1]}/${o[h]?.[0]}`).join('  ');
  console.log(`${kind} ${from}: small of all pieces by the tiles' level | coasts ${say(coast)} | strings ${say(string)}`);
}
