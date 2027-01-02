// ONE SHORE (`?seas=1`, terrain/grown/seas-switch.ts): with the switch on, the globe one sees from orbit and the new land's own squares (`fly-the-land-grow.ts`, as its helper makes them from that same world) have their seas at the same places; off, both have the old ones.
//   node Temp/check-seas-one-shore.cjs            the claims and the planted fault (the land handed a world made without its seas fallen)
const path = require('node:path');
const { makeLoader, ROOT, TERRAIN } = require('./terrain-bake2/loader.cjs');
/** One copy of the code, as one thread has it: the page's, and a helper's of its own. */
const thread = () => { const get = makeLoader({}), t = (f) => get(path.join(TERRAIN, f)); return { get, t, PLANET: t('planet.ts'), SEAS: t('grown/seas.ts'), SWITCH: t('grown/seas-switch.ts') }; };
const page = thread(), helper = thread();
const SF = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const systems = page.get(path.join(SF, 'universe.ts')).makeUniverse(), bodies = page.get(path.join(SF, 'bodies.ts')).makeBodies(systems);
const { Grower } = helper.get(path.join(ROOT, 'app', 'lib', 'backdrops', 'fly-the-land-grow.ts')), { CORE, EDGE, SIDE, facePoint } = helper.t('round/squares.ts');
page.t('biome.ts');
const sands = bodies.flatMap((s) => s.bodies.filter((b) => b.moon === -1 && b.kind === 'rocky').map((b) => ({ b, sun: s.suns[0] }))).filter(({ b, sun }) => page.PLANET.worldBasics(b, sun).kind === 'desert');
/** A world as the page makes it, and as it goes over to a helper. */
const made = ({ b, sun }, on) => { page.SWITCH.GROWN.seas = on; const w = page.PLANET.makeWorld(b, sun); page.SWITCH.GROWN.seas = false; return w; };
/** How many places in 100 are sea to one and land to the other, over the six coarsest squares (every `step`th sample), and how much of it is sea to each. */
function compare(globe, land) {
  const g = new Grower(structuredClone(land)), P = [0, 0, 0]; let n = 0, off = 0, a = 0, b = 0;
  for (let f = 0; f < 6; f += 1) {
    const S = g.make(`0/${f}/0/0`);
    for (let y = EDGE; y < SIDE - EDGE; y += 2) for (let x = EDGE; x < SIDE - EDGE; x += 2) {
      facePoint(f, -1 + ((x - EDGE) / CORE) * 2, -1 + ((y - EDGE) / CORE) * 2, P);
      const one = page.PLANET.sample(globe, P[0], P[1], P[2], 2 / CORE, false) <= 0, two = S.h[y * SIDE + x] <= 0;
      n += 1; if (one) a += 1; if (two) b += 1; if (one !== two) off += 1;
    }
  }
  return { off: (100 * off) / n, globe: (100 * a) / n, land: (100 * b) / n };
}
let bad = 0;
const claim = (name, ok, said) => { if (!ok) bad += 1; console.log(`${ok ? 'holds' : 'RED  '} ${name}: ${said}`); };
const some = sands.slice(0, Number(process.env.WORLDS ?? 4)), say = (r) => `${r.off.toFixed(2)} in 100 otherwise (sea: globe ${r.globe.toFixed(1)}, land ${r.land.toFixed(1)})`;
const rows = some.map((one) => { const [off, on] = [made(one, false), made(one, true)]; return { id: one.b.id, off, on, today: compare(off, off), now: compare(on, on), planted: compare(on, off) }; });
for (const r of rows) console.log(`${r.id}: today ${say(r.today)}; with the seas ${say(r.now)}; planted ${say(r.planted)}`);
claim('OFF IS OFF', rows.every((r) => r.off.seas === undefined), 'a world made with the switch off has no fallen sea');
claim('THEY FALL', rows.every((r) => r.on.seas !== undefined) && rows.filter((r) => r.now.globe < r.today.globe - 0.5).length >= rows.length - 1, `less of the ball is sea: ${rows.map((r) => `${r.today.globe.toFixed(1)} to ${r.now.globe.toFixed(1)}`).join(', ')}`);
// (Where the rain has cut the land a shore lies a little otherwise than on the globe, today as well: no more than that is allowed.)
claim('ONE SHORE', rows.every((r) => r.now.off <= r.today.off + 1), `the most the two differ: ${Math.max(...rows.map((r) => r.now.off)).toFixed(2)} in 100, today ${Math.max(...rows.map((r) => r.today.off)).toFixed(2)}`);
const caught = rows.some((r) => r.planted.off > r.today.off + 1);
claim('the planted fault is caught', caught, `a land grown from a world made without: up to ${Math.max(...rows.map((r) => r.planted.off)).toFixed(2)} in 100 otherwise`);
const same = (w) => JSON.stringify([w.seaPre, w.sea, w.landScale, [...w.plates.slice(0, 9)]]);
claim('ONLY THE SEAS', rows.every((r) => same(r.off) === same(r.on)), 'plates, sea level and scales are the same numbers either way');
// THE LAST WATER IS WATER: on a world of any own colour it is never greener than blue, and far from what grows there. (It leaned to its world's rock, and on a yellow world it was a meadow.)
const PAL = page.t('palette.ts'), BIOME = page.t('biome.ts').BIOME, E = page.get(path.join(ROOT, 'app', 'lib', 'backdrops', 'engine.ts')), DYES = page.get(path.join(ROOT, 'app', 'lib', 'ui', 'themes.ts')).DYES, OWN = page.get(path.join(SF, 'draw-marks.ts')).PLANET_DYES;
const dyes = Object.fromEntries(Object.entries(DYES).map(([n, hex]) => [n.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`), hex]).filter(([n]) => E.DYES.includes(n)).map(([n, hex]) => [n, E.pixelFromHex(hex)])), parts = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
const greenest = (seas) => OWN.map((own) => { const pal = PAL.paletteOf({ seed: 0, kind: 'desert', ...(seas ? { seas: {} } : {}) }, dyes, { world: dyes[own], sun: dyes.white }), at = (b) => parts(pal[b * 5 + 2]), deep = at(BIOME.BRINE_DEEP), thin = at(BIOME.BRINE), grass = at(BIOME.GRASS); return { own, over: Math.max(deep[1] - deep[2], thin[1] - thin[2]), far: Math.min(...[deep, thin].map((c) => Math.hypot(...c.map((v, n) => v - grass[n])))) }; }).sort((a, b) => b.over - a.over)[0];
const water = greenest(true), leaning = greenest(false);
claim('THE LAST WATER', water.over <= 0 && water.far > 60, `its green over its blue at the most ${water.over} (${water.own} world), ${water.far.toFixed(0)} from the grass`);
claim('...and its planted fault is caught', leaning.over > 10, `leaning to its world as the rock does: ${leaning.over} (${leaning.own} world)`);
console.log(bad === 0 ? 'ALL HOLD' : `${bad} wrong`);
process.exitCode = bad === 0 ? 0 : 1;
