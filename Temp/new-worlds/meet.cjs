// How a visitor meets them: of the 320 systems, how many hold a DROWNED, a SALT or a SHATTERED world, and how likely it is that a tour of NEXT (keys.ts: the
// nearest sun with planets not seen yet) passes one, from every sun as its start.  node Temp/new-worlds/meet.cjs
// (What this asks about is behind switches that are off: they are turned on in memory here, in every process it starts.)
{ const S = require('../terrain-bake2/loader.cjs'); S.switchOn(...S.KINDS_ON, 'READ.on'); }
const { load } = require('../terrain-readable/lib.cjs');
const L = load();
const all = L.Bo.makeBodies(L.systems);
const KINDS = ['drowned', 'salt', 'shattered'];
const has = all.map((e) => new Set(e.bodies.filter((b) => b.kind === 'rocky' && b.moon === -1).map((b) => L.T.makeWorld(b, e.suns[0]).kind).filter((k) => KINDS.includes(k))));
const at = L.systems.map((s) => [s.x, s.y, s.z]);
const full = L.systems.map((s) => s.planets.length > 0);
for (const count of [320, 220]) {
  const n = Math.min(count, L.systems.length);
  const held = has.slice(0, n).filter((s) => s.size > 0).length;
  console.log(`${n} suns: ${KINDS.map((k) => `${k} in ${has.slice(0, n).filter((s) => s.has(k)).length}`).join(', ')}; any of them in ${held}; suns with planets ${full.slice(0, n).filter(Boolean).length}`);
  for (const stops of [5, 10, 20]) {
    let met = 0;
    const each = Object.fromEntries(KINDS.map((k) => [k, 0]));
    let from = 0;
    for (let s = 0; s < n; s += 1) {
      if (!full[s]) continue;
      from += 1;
      const seen = new Set([s]);
      let here = s;
      while (seen.size < stops) {
        let best = -1;
        let near = Infinity;
        for (let k = 0; k < n; k += 1) {
          if (seen.has(k) || !full[k]) continue;
          const d = Math.hypot(at[k][0] - at[here][0], at[k][1] - at[here][1], at[k][2] - at[here][2]);
          if (d < near) [near, best] = [d, k];
        }
        if (best < 0) break;
        seen.add(best);
        here = best;
      }
      const kinds = new Set([...seen].flatMap((k) => [...has[k]]));
      if (kinds.size > 0) met += 1;
      for (const k of kinds) each[k] += 1;
    }
    console.log(`  ${stops} suns seen: one of the three ${Math.round((100 * met) / from)}%  (${KINDS.map((k) => `${k} ${Math.round((100 * each[k]) / from)}%`).join(', ')})`);
  }
}
