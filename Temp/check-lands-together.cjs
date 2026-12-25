// THE LANDS TOGETHER (docs/lanes/lands-together/): land grown by rain, who lives where, dunes, thirst, dried seas and fire on one world. Files it reads and plants on (named in full so
// checks:changed picks it up): app/lib/backdrops/starfieldplus/terrain/biome.ts, palette.ts, read.ts, tiles.ts, globe.ts, planet.ts, grown/life.ts, grown/dunes.ts, grown/thirst.ts, grown/water.ts,
// grown/fire-land.ts, app/lib/backdrops/seeing/looking.ts, app/lib/backdrops/cyclical/ground-words.ts.
//   AIMED   every plant's target text is still in its file
//   OFF     every land's switch is off as it ships
//   RIVER   a wood asks a grown river: beside a well fed one, low over it, in warm dry land, three places in four are green; ten times as far off one in five at most; and reed stands by some
//   SAND    no loose sand and no dune in a grown river or on the bank it wets; no band of thirst where loose sand lies
//   FLOOR   nothing lies on a dried floor but what the sea left: a SALT world's pans are the same, sample for sample, with every other land on as off; and there is sand on its old shores
//   LIE     sand and thirst go by the grown land's own height and slope, not by the hills that stood there before
//   STRONG  thirst's bands are as strong as one is large in the picture: no step between two samples side by side, none drawn in a place whose tile knows no bands, all of them faint far off and whole near
//   FEWER   straight across a belt eight bands at the most in the middle, and more than ten at one place in twenty at most
//   SEAMS   under 1.2% of the land in small patches with whole tiles laid together, 0.75% without those alone among water, rock and snow; two tiles never unlike on a sample they share
//   FIRE    a fire's ground is the tiles': the same places can burn (nineteen in twenty), and a river drawn is water to it
//   AWAITED a world met is not shown before its coarse land is in, and the first of it that is drawn is that land, with nothing of the old left to ease out; if none comes it is shown after a while all the same
//   ALONE   every land alone, and every two of them, and all: tiles baked on four worlds without an error, no height or slope that is no number
//   LOW     a low sun shows the shape of the land more, not less: with it 20 and 12 degrees up a side valley is seen, lit and shaded, at 17 of LAND BY RAIN's 18 places at the least
//   SUNSET  and still no country jumps a tone: from one picture to the next of a sunset (twice as fast as the site's) at most 4% of the ground changes by a tone
//   KINDS   every kind of ground has a name and a number of its own, none left out, their count is counted; each has its inks in every world's palette, its warmth in HEAT, and every table by kind holds them all, twice
// Run: node Temp/check-lands-together.cjs [--only KINDS] [--plants: every plant, three at a time]
const fs = require('node:fs'); const path = require('node:path'); const { spawn } = require('node:child_process'); const assert = require('node:assert/strict');
const B = require('./lands-together/lib.cjs'); const ROOT = path.join(__dirname, '..'); const TERRAIN = path.join(ROOT, 'app/lib/backdrops/starfieldplus/terrain'); const text = (f) => fs.readFileSync(path.join(TERRAIN, f), 'utf8').replace(/\r\n/g, '\n');
const { find } = require('./lands-together/places.cjs'); const { grower } = require('./who-lives-where/measure.cjs');
/** A place on temperate 28 where grass thins out down a long slope. */
const BELT = { g: [-0.7732, 0.6077, 0.1812], t: [0.2327, 0.0061, 0.9725] };
/** Where hot dry land has both loose sand's country and a slope for bands (the best of 9000 places). */
const hotEdge = (L, W) => { const pts = L.T.fibonacci(9000); let best = null, top = 0; const { UNDER } = L.TL; for (let k = 0; k < 9000; k += 1) { const q = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]]; L.TL.landUnder.read(W.w, ...q, 0.0062); const h = UNDER[0]; if (h < 0.01) continue; const s = Math.hypot(UNDER[1], UNDER[2], UNDER[3]) * L.T.RELIEF; if (s < 0.002) continue; L.T.climateAt(W.w, ...q, h); const wet = L.T.CLIMATE[1]; const sand = L.SANDS.sandOf(W.w, h, s * 3); const mark = Math.min(sand, 0.5) * Math.max(0, 1 - Math.abs(wet - 0.13) / 0.05) * Math.min(1, s / 0.004); if (mark > top) { top = mark; best = { g: q }; } } if (best === null) throw new Error('none'); return best; };
/** Places strewn evenly over a square of ground, `half` radians each way. */
const square = (g, half) => { const [e, n] = B.axes(g); return (k) => { const u = ((k * 0.7548776662) % 1) * 2 - 1, v = ((k * 0.5698402909) % 1) * 2 - 1; return B.unit(g.map((c, i) => c + (e[i] * u + n[i] * v) * half)); }; };
const PLANTS = [
  { red: 'KINDS', what: "two lanes' kinds with one number", at: [['biome.ts', 'BARE: 31,', 'BARE: 30,']] },
  { red: 'KINDS', what: 'a kind without inks', at: [['palette.ts', "  [BIOME.MUD]: ['sepia-paper', 'sepia-ink', 0.26, 'tangerine', 0.08],\n", '']] },
  { red: 'KINDS', what: 'the count written by hand', at: [['biome.ts', 'export const BIOMES = Object.keys(BIOME).length;', 'export const BIOMES = 36;']] },
  { red: 'RIVER', what: 'life on grown land is told of no water', at: [['tiles.ts', 'w.grown && landUnder.water !== null ? landUnder.water(w, P[0], P[1], P[2], h, fp) : null', 'null']] },
  { red: 'SAND', what: 'dunes lie where they like', at: [['tiles.ts', 'const stays = drySand(grown, sand, water);', 'const stays = 1; void drySand;']] },
  { red: 'SAND', what: 'sand wherever grass is thirsty', at: [['dunes.ts', 'smooth(0.16, 0.07, wet)', 'smooth(0.8, 0.7, wet)']] },
  { red: 'FLOOR', what: 'sand blows over the dried floor', at: [['salt.ts', 'return out <= 0 || out >= last || ON_STEP[0] !== 0 ? 0 : smooth(0, SWEPT_RIM, out) *', 'return out >= last || ON_STEP[0] !== 0 ? 0 :'], ['grown/dunes.ts', 'if (was !== BIOME.DUNES && was', 'if (was !== BIOME.MUD && was !== BIOME.DUNES && was']] },
  { red: 'LIE', what: 'the lie of the land is the old one', at: [['under.ts', 'if (!landUnder.on || ', 'if (landUnder.on || ']] },
  { red: 'STRONG', what: 'strong before the tiles know of them', at: [['grown/thirst.ts', 'const SMALL = 12;', 'const SMALL = 3;']] },
  { red: 'STRONG', what: 'all or nothing', at: [['grown/thirst.ts', 'return s <= 0 ? 0 : s >= 1 ? 1 : s;', 'return s <= 0.3 ? 0 : 1;']] },
  { red: 'FEWER', what: 'bands on any ground', at: [['grown/thirst.ts', 'const EASY = 0.36;', 'const EASY = 9;']] },
  { red: 'SEAMS', what: 'nobody looks past the edge', at: [['tiles.ts', 'fine ? null : (i, j) => beside(w, t, i, j, wet)', 'null']] },
  { red: 'SEAMS', what: 'the ground past the edge told by a wrong slope', at: [['tiles.ts', 'SLOPE_BESIDE[0] = slopeBeside(w, t, a, b);', 'SLOPE_BESIDE[0] = 0;']] },
  { red: 'FIRE', what: 'a fire reads the old ground', at: [['grown/fire-land.ts', 'this.onGrown = landUnder.read !== null && landUnder.read(w, P[0], P[1], P[2], 1);', 'this.onGrown = false;'], ['grown/fire-land.ts', 'this.lands = this.onGrown || w.thirst || w.dunes;', 'this.lands = false;']] },
  { red: 'AWAITED', what: 'shown at once, with today\'s rivers', at: [['grown/switch.ts', 'if (!GROWN.rain || now - since > AWAITED_MS) return false;', 'if (now - since > -1) return false;']] },
  { red: 'AWAITED', what: 'the first tiles are the old ones', at: [['globe.ts', '|| (GROWN.rain && bakeUnseen(tiles))', '']] },
  { red: 'ALONE', what: 'a slope that is no number', at: [['grown/dunes.ts', 'COVER[0] = mean * (1 - seen) + cover * seen;', 'COVER[0] = mean * (1 - seen) + cover * seen; if (landUnder.on) DUNE[1] = NaN;']] },
  { red: 'LOW', what: 'every slope evened out alike', at: [['globe.ts', 'tv += (toneNear(level, toneBy(level, 0.55 + (broad > 0 ? broad * day : 0) * 3.9) + adds) - tv) * evens;', 'tv += (toneBy(level, tv) - tv) * evens; void adds;']] },
  { red: 'SUNSET', what: 'every slope evened out alike', at: [['globe.ts', 'tv += (toneNear(level, toneBy(level, 0.55 + (broad > 0 ? broad * day : 0) * 3.9) + adds) - tv) * evens;', 'tv += (toneBy(level, tv) - tv) * evens; void adds;']] },
];
const say = (name, t) => console.log(`ok   ${name.padEnd(7)} ${t}`);
const CLAIMS = {
  AIMED() { for (const p of PLANTS) for (const [f, find] of p.at) assert.ok(text(f).includes(find), `AIMED: ${p.what}: ${f} has no "${find.slice(0, 60)}"`); say('AIMED', `${PLANTS.length} plants, each still has its text`); },
  OFF() {
    const L = B.open('none', { read: false });
    const on = { 'GROWN.on (who lives where)': L.LIFE.GROWN.on, 'GROWN.dunes': L.LIFE.GROWN.dunes, 'GROWN.thirst': L.LIFE.GROWN.thirst.on };
    for (const [f, find] of [['grown/by-rain.ts', 'export const GROWN = { rain: false as boolean };'], ['grown/dry.ts', 'export const GROWN: { dry: boolean } = { dry: false };'], ['grown/thirst.ts', 'GROWN.thirst = { on: false };'], ['grown/life.ts', '= { on: false, dunes: false, thirst: { on: false } };'], ['planet.ts', '= { salt: false, drowned: false, shattered: false };']]) assert.ok(text(f).includes(find), `OFF: ${f} does not ship "${find}"`);
    assert.match(text('grown/fire.ts'), /GROWN_FIRE[^=]*= \{ on: false/, 'OFF: fire'); for (const [k, v] of Object.entries(on)) assert.equal(v, false, `OFF: ${k}`); say('OFF', 'rain, who lives where, dunes, thirst, dried seas, the three new kinds of world and fire: all off');
  },
  RIVER(plants) {
    const n = { by: [0, 0], off: [0, 0], reed: 0 }; const L = B.open('rain,life', { plants }); const K = L.T.BIOME; const green = new Set([K.GRASS, K.SAVANNA, K.FOREST, K.BOREAL, K.JUNGLE, K.WETLAND]);
    for (const [name, nth] of [['desert:1', 0], ['desert:1', 1], ['desert:3', 0], ['temperate:3', 0], ['desert:2', 0], ['desert:5', 0], ['desert:0', 0], ['desert:3', 1]]) { const W = B.world(L, name); const p = find(L, W, 'side', nth); B.grow(L, W.land, p.g, 0.01, 1.4); const G = grower(L, W.w, null); const { UNDER } = L.TL; const at = square(p.g, 0.06);
      for (let k = 0; k < 9000; k += 1) { const q = at(k); L.TL.landUnder.read(W.w, ...q, 0.001); const [h, off, half] = [UNDER[0], UNDER[4], UNDER[5]]; if (h < 0.005) continue; L.T.climateAt(W.w, ...q, h); const [t, wet] = L.T.CLIMATE; if (t < 6 || t > 44) continue; const kind = G.at(...q, 8); if (L.T.isSea(kind) || kind === K.ROCK || kind === K.SNOW) continue; if (kind === K.WETLAND) n.reed += 1; if (wet > 0.12) continue;
        L.TL.landUnder.read(W.w, ...q, 0.001); const water = L.banks.banksAt(W.land, ...q, h, 0.001); if (half > 0.0005 && off > half + 0.0005 && off < half * 3 && water.up < 0.02) { if (water.stream < 0.5) continue; n.by[0] += 1; if (green.has(kind)) n.by[1] += 1; } else if (off === 9) { n.off[0] += 1; if (green.has(kind)) n.off[1] += 1; } } }
    const [by, off] = [n.by[1] / n.by[0], n.off[1] / n.off[0]]; assert.ok(n.by[0] > 60 && n.off[0] > 300 && by >= 0.75 && off <= 0.2 && n.reed > 20, `RIVER: ${(100 * by).toFixed(0)}% of ${n.by[0]} banks green, ${(100 * off).toFixed(0)}% of ${n.off[0]} places far from any river, ${n.reed} of reed`); say('RIVER', `in dry land ${(100 * by).toFixed(0)}% of ${n.by[0]} places beside a fed grown river are green, ${(100 * off).toFixed(0)}% of ${n.off[0]} far from any; ${n.reed} samples of reed`);
  },
  SAND(plants) {
    const L = B.open('all', { plants }); const K = L.T.BIOME; const loose = new Set([K.LOOSE_SAND, K.HALF_SAND]); const bands = new Set(L.G_BELTS.map(([k]) => k)); const n = { sand: 0, water: 0, damp: 0, tall: 0, bands: 0, on: 0 };
    for (const [name, what] of [['desert:1', 'side'], ['desert:3', 'side'], ['temperate:28', 'belt'], ['temperate:3', 'side'], ['temperate:4', 'hot'], ['temperate:16', 'hot']]) { const W = B.world(L, name); let p; try { p = what === 'hot' ? hotEdge(L, W) : find(L, W, what, 0); } catch { continue; } B.grow(L, W.land, p.g, 0.01, 1.4); const G = grower(L, W.w, null); const { UNDER } = L.TL; const at = square(p.g, 0.07);
      for (let k = 0; k < 6000; k += 1) { const q = at(k); const kind = G.at(...q, 9); L.TL.faceOf(...q); const [f, a, b] = L.TL.FA; const g = [a, b].map((v) => (Math.round(((v + 1) / 2) * 8192) / 8192) * 2 - 1); const P = new Float64Array(3); L.TL.facePoint(f, ...g, P); const fp = L.TL.footprintAt(9, ...g); L.TL.landUnder.read(W.w, ...P, fp); const [h, off, half] = [UNDER[0], UNDER[4], UNDER[5]]; const slope = Math.hypot(UNDER[1], UNDER[2], UNDER[3]) * L.T.RELIEF * 3; const water = L.banks.banksAt(W.land, ...P, h, fp); const damp = water === null ? 0 : Math.max(water.stream, water.lake);
        if (loose.has(kind)) { n.sand += 1; if (half > 0 && off < half) n.water += 1; else if (damp > 0.25) n.damp += 1; } if (bands.has(kind)) { n.bands += 1; L.T.climateAt(W.w, ...P, h); if (L.SANDS.sandOf(W.w, h, slope) > 0.2) n.on += 1; } } }
    assert.ok(n.sand > 1500 && n.bands > 250 && n.water === 0 && n.damp === 0 && n.on <= n.bands * 0.01, `SAND: ${JSON.stringify(n)}`); say('SAND', `of ${n.sand} samples of loose sand none in a grown river, none on a bank it wets; of ${n.bands} in thirst's belts ${n.on} on sand`);
  },
  FLOOR(plants) {
    let [pan, sand] = [0, 0]; const [A, Z] = ['dry', 'all'].map((on) => { const L = B.open(on, { plants }); return { L, G: ['s203p0', 's63p0'].map((id) => { const W = B.world(L, id); return [grower(L, W.w, null), W.w]; }) }; }); const K = Z.L.T.BIOME; const left = new Set([K.MUD, K.SALT, K.CRUST, K.BLUSH, K.BLOOM, K.DEEP, K.SEA, K.SHELF]); const pts = Z.L.T.fibonacci(6000);
    for (const n of [0, 1]) for (let k = 0; k < 6000; k += 1) { const q = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]]; const a = A.G[n][0].at(...q, 6), z = Z.G[n][0].at(...q, 6); if (left.has(a)) { pan += 1; assert.equal(z, a, `FLOOR: ${Z.L.T.BIOME_NAMES[z]} on ${Z.L.T.BIOME_NAMES[a]}`); } else { assert.ok(!left.has(z), 'FLOOR: a floor where there was none'); if (z === K.LOOSE_SAND) sand += 1; } }
    assert.ok(pan > 3000 && sand > 200, `FLOOR: ${pan} on the floors, ${sand} of loose sand on the shores`); say('FLOOR', `${pan} samples of two worlds' dried floors, each as with that land alone; ${sand} of loose sand on their old shores`);
  },
  LIE(plants) {
    const L = B.open('all', { plants }); const U = L.get('under.ts'); let [far, other] = [0, 0]; for (const name of ['temperate:3', 'desert:1']) { const { w } = B.world(L, name); const pts = L.T.fibonacci(600); L.TL.landUnder.on = true; for (let k = 0; k < 600; k += 1) { const q = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]]; L.TL.landUnder.read(w, ...q, 0.02); const h = L.TL.UNDER[0]; const s = L.TL.UNDER[1]; const got = U.lieOf(w, ...q, 0.012, 0.02); far = Math.max(far, Math.abs(got - h), Math.abs(L.PLANET.OUT[1] - s)); other = Math.max(other, Math.abs(L.T.sample(w, ...q, 0.012, false) - h)); } }
    for (const f of ['grown/dunes.ts', 'grown/thirst.ts']) assert.ok(!/\bsample\(/.test(text(f)), `LIE: ${f} asks the old ground`); assert.ok(far < 1e-9 && other > 0.1, `LIE: up to ${far.toFixed(3)} off the grown land (the old one is ${other.toFixed(2)} off)`); say('LIE', `where sand gathers and how a slope falls are read off the grown land (the old hills are up to ${other.toFixed(2)} off it)`);
  },
  STRONG(plants) {
    const L = B.open('all', { plants }); const even = new Set(L.G_BELTS.slice(0, 6).map(([k]) => k)); const banded = new Set(L.G_BELTS.slice(6).map(([k]) => k)); const W = B.world(L, 'temperate:28'); const over = BELT; let [step, blind, seen] = [0, 0, 0]; const shown = [];
    for (const away of [1.1, 1.05, 1.02, 1.006]) { const f = B.still(L, W, { over, away }); const { sHit, sBiome, sBand, PROBE_AT: { GW } } = f.probe; let [sum, n] = [0, 0]; const rows = Math.floor(f.H / f.probe.PROBE_AT.SN);
      for (let s = 0; s < GW * rows; s += 1) { if (sHit[s] !== 1 || sBiome[s] === 255) continue; const k = sBiome[s] % L.T.BIOMES; if (even.has(k) && sBand[s] >= 2) blind += 1; if (!banded.has(k)) continue; seen += 1; sum += sBand[s]; n += 1; for (const o of [s + 1, s + GW]) if (o < GW * rows && sHit[o] === 1 && banded.has(sBiome[o] % L.T.BIOMES)) step = Math.max(step, Math.abs(sBand[o] - sBand[s])); } shown.push(n < 30 ? 0 : sum / n / 24); }
    assert.ok(seen > 1000 && blind === 0 && step <= 4 && shown[0] < 0.05 && shown.every((v, n) => n === 0 || v >= shown[n - 1]) && shown[3] > 0.45, `STRONG: ${blind} blind, a step of ${step} of 24, ${shown.map((v) => v.toFixed(2)).join(' ')}`); say('STRONG', `over ${seen} samples of bands the greatest step to the next is ${step} of 24, none strong where the tile knows of none; from 1.1 down to 1.006 on the whole ${shown.map((v) => v.toFixed(2)).join(', ')} strong`);
  },
  FEWER(plants) {
    const L = B.open('rain,life,thirst', { plants }); const banded = new Map(L.G_BELTS.slice(6).map(([k, , , , own]) => [k, own])); const all = []; for (const name of ['temperate:28', 'temperate:3', 'temperate:11']) { const W = B.world(L, name); let p; try { p = name === 'temperate:28' ? BELT : find(L, W, 'belt', 0); } catch { continue; } B.grow(L, W.land, p.g, 0.01, 1.4); const G = grower(L, W.w, null); const [e, n] = B.axes(p.g);
      for (let r = 0; r < 24; r += 1) for (let turn = 0; turn < 4; turn += 1) { const c = Math.cos(turn * 0.785), s = Math.sin(turn * 0.785); const o = (r / 23 - 0.5) * 0.14; let [was, many, out] = [-1, 0, 0]; const end = () => { if (many >= 2) all.push(many); many = 0; was = -1; }; for (let k = 0; k < 420; k += 1) { const d = (k / 419 - 0.5) * 0.16; const q = B.unit(p.g.map((v, i) => v + e[i] * (d * c - o * s) + n[i] * (d * s + o * c))); const own = banded.get(G.at(...q, 9)); if (own === undefined) { out += 1; if (out > 6) end(); continue; } out = 0; if (own === 1 && was !== 1) many += 1; was = own; } end(); } }
    all.sort((a, b) => a - b); const [mid, most] = [all[all.length >> 1], all[Math.floor(all.length * 0.95)]]; assert.ok(all.length > 40 && mid <= 8 && most <= 10, `FEWER: ${all.length} belts crossed, ${mid} bands in the middle, ${most} at 95%`); say('FEWER', `${all.length} belts crossed: ${mid} bands in the middle one, ${most} at 95 in 100`);
  },
  SEAMS(plants) {
    const { measure } = require('./lands-together/seams.cjs'); const said = []; for (const on of ['life', 'rain,life']) { const L = B.open(on, { plants }); const all = { land: 0, bad: 0, lone: 0, unlike: 0, shared: 0 }; for (const name of ['temperate:0', 'temperate:1', 'ocean:0']) { for (const [k, v] of Object.entries(measure(L, name, 3))) all[k] += v; const near = measure(L, name, 6); all.unlike += near.unlike; all.shared += near.shared; } const [bad, own] = [all.bad / all.land, (all.bad - all.lone) / all.land]; assert.ok(all.unlike === 0 && bad <= 0.012 && own <= 0.0075, `SEAMS: ${on}: ${(100 * bad).toFixed(2)}%, ${(100 * own).toFixed(2)}% without the lone, unlike on ${all.unlike}`); said.push(`${on}: ${(100 * bad).toFixed(2)}% of ${all.land}, ${(100 * own).toFixed(2)}% without lone ones, ${all.shared} shared samples alike`); } say('SEAMS', said.join('; '));
  },
  FIRE(plants) {
    const L = B.open('all', { plants }); const FL = L.get('grown/fire-land.ts'); const K = L.T.BIOME; const burn = new Set([K.GRASS, K.SAVANNA, K.FOREST, K.BOREAL, K.JUNGLE, K.WETLAND, ...L.G_BELTS.filter((r) => r[4] >= 0.5).map((r) => r[0])]); let [all, same, river, wet] = [0, 0, 0, 0];
    for (const [name, nth] of [['temperate:3', 0], ['temperate:28', 0], ['temperate:11', 0], ['temperate:3', 1], ['temperate:6', 0], ['temperate:11', 1]]) { const W = B.world(L, name); const net = L.T.makeRivers(W.w); L.T.bakeRiversSome(net, Infinity); const p = find(L, W, 'side', nth); B.grow(L, W.land, p.g, 0.01, 1.4); const G = grower(L, W.w, net); L.TL.faceOf(...p.g); const [f, a, b] = L.TL.FA; const [i, j] = [a, b].map((v) => Math.floor((v + 1) * 32)); const page = FL.grownLand(W.w, net).page((f << 12) | (j << 6) | i); for (let k = 0; k < 64; k += 1) page.read(k); const P = new Float64Array(3);
      for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) { L.TL.facePoint(f, -1 + (2 * (i * 128 + x + 0.5)) / 8192, -1 + (2 * (j * 128 + y + 0.5)) / 8192, P); const kind = G.at(...P, 11); const k = y * 128 + x; const drawn = L.T.isSea(kind); if (drawn) { river += 1; if (page.wet[k] === 1 || page.kind[k] < 2) wet += 1; continue; } if (page.wet[k] === 1) continue; all += 1; if (page.kind[k] >= 2 === burn.has(kind)) same += 1; } }
    assert.ok(all > 1500 && same / all >= 0.95 && river > 40 && wet / river >= 0.93, `FIRE: ${same} of ${all} alike, ${wet} of ${river} of a river are water`); say('FIRE', `${same} of ${all} places burn as the tiles have them; ${wet} of ${river} samples of drawn water stop a fire`);
  },
  async AWAITED(plants) {
    const L = B.open('rain,life', { plants }); const W = B.world(L, 'temperate:3'); const { land } = W; const hand = L.switch.landHand; const wait = (ms) => new Promise((r) => setTimeout(r, ms)); const said = [];
    for (const comes of [true, false]) { const real = L.TL.landUnder.read; let asked = 0; L.TL.landUnder.read = (...a) => comes && asked > 8 && real(...a); hand.see = () => { asked += 1; if (asked === 8 && comes) { asked = 9; for (const wt of ts.made?.values() ?? []) L.TL.landCame(wt, () => true); } }; hand.landOf = () => (comes && asked > 8 ? land : { world: null }); hand.gaveUp = () => false;
      const ts = Object.assign(L.T.makeTerrainState(), { sliced: true }); const from = performance.now(); let w = null; while (w === null && performance.now() - from < 12000) { w = L.G.terrainWorld(ts, L.systems, W.system, W.planet); if (w !== null && comes) assert.ok(asked > 8, `AWAITED: shown after ${asked} looks, its land not in`); await wait(12); }
      assert.ok(w !== null, 'AWAITED: never shown'); const took = (performance.now() - from) / 1000; if (comes) { const wt = ts.made.get(w.key); const P = new Float64Array(3); let far = 0, sea = 0; for (const t of wt.roots) for (let k = 0; k < 289; k += 1) { L.TL.facePoint(t.face, t.a0 + ((k % 17) / 16) * t.side, t.b0 + (Math.floor(k / 17) / 16) * t.side, P); real(W.w, ...P, 0.1); far = Math.max(far, Math.abs(t.height[k] - Math.fround(L.TL.UNDER[0]))); sea += 1; } assert.ok(far < 1e-6 && sea > 1000 && !L.TL.landTurns(wt), `AWAITED: its first tiles are up to ${far.toFixed(2)} off the grown land`); } else assert.ok(took > 5 && took < 9, `AWAITED: with no land to come it was shown after ${took.toFixed(1)} s`); said.push(took.toFixed(1)); L.TL.landUnder.read = real; }
    say('AWAITED', `shown once its land was in (${said[0]} s here), its first tiles that land to the bit; with none to come, after ${said[1]} s`);
  },
  ALONE(plants) {
    const sets = [...B.LANDS, 'none', 'all', ...B.LANDS.flatMap((a, n) => B.LANDS.slice(n + 1).map((b) => `${a},${b}`))]; let tiles = 0; for (const on of sets) { const L = B.open(on, { plants }); for (const name of ['temperate:28', 'desert:1', 'ocean:0', 's203p0']) { const W = B.world(L, name); const net = L.T.makeRivers(W.w); if (W.land === null) L.T.bakeRiversSome(net, Infinity); const G = grower(L, W.w, net); for (const [f, l, i, j] of [[0, 3, 2, 3], [1, 5, 9, 17], [3, 7, 60, 50], [4, 7, 70, 44]]) { const t = G.tile(f, l, i, j); tiles += 1; for (const a of [t.height, t.slope, t.raw, t.biomeSlope]) for (const v of a) if (!Number.isFinite(v)) assert.fail(`ALONE: ${on}: ${name}: no number in a tile`); for (const b of t.biome) if (b >= L.T.BIOMES) assert.fail(`ALONE: ${on}: ${name}: kind ${b}`); } } }
    say('ALONE', `${sets.length} sets of switches, ${tiles} tiles on four worlds, every number a number`);
  },
  async LOW(plants) {
    const WORLDS = [['temperate', 3], ['temperate', 11], ['desert', 4]]; const part = opt('part', ''); const seen = {}; let of = 0;
    // (A process a world.)
    if (part === '') { const n = opt('plant', ''); for (const r of await Promise.all(WORLDS.map((_, k) => run(['--one', 'LOW', '--part', String(k), ...(n === '' ? [] : ['--plant', n])])))) { assert.equal(r.code, 0, `LOW part: ${r.out.slice(-600)}`); const got = JSON.parse(r.out); of += got.of; for (const d of [20, 12]) seen[d] = (seen[d] ?? 0) + got.seen[d]; } }
    else {
    const { withLand, bench } = require('./land-by-rain/view.cjs'); const V = require('./land-by-rain/valleys.cjs'); const P = withLand({ plants }); P.FIN.READ.on = true;
    for (const [kind, nth] of [WORLDS[+part]]) { const { w } = bench.worldOf(P, kind, nth); const land = P.pieces.makeLand(w); land.world = P.pieces.whole(P.pieces.worldSteps(w)); for (const [deg, sun] of [[20, 0.342], [12, 0.208]]) { const got = V.look(P, land, { kind, nth, sun }); if (deg === 12) of += got.length; seen[deg] = (seen[deg] ?? 0) + got.filter((g) => g.wide >= V.H / 10).length; } }
    console.log(JSON.stringify({ of, seen })); return; }
    assert.ok(of === 18 && seen[20] >= 17 && seen[12] >= 17, `LOW: side valleys at ${seen[20]} of ${of} places with the sun 20 degrees up, ${seen[12]} at 12`); say('LOW', `side valleys seen at ${seen[20]} of ${of} places with the sun 20 degrees up, at ${seen[12]} with it 12 up`);
  },
  SUNSET(plants) {
    const r = require('./lands-together/sunset.cjs').sunset({ frames: 1800, plants }); const f = (v) => (100 * v).toFixed(1); assert.ok(r.most <= 0.04, `SUNSET: ${f(r.most)}% of the ground changes its tone in one picture, the sun ${r.at.toFixed(2)} high`); say('SUNSET', `at most ${f(r.most)}% of the ground changes its tone in one of ${r.n} pictures`);
  },
  KINDS(plants) {
    const L = B.open('all', { plants }); const K = L.T.BIOME; const names = Object.keys(K); const numbers = Object.values(K);
    assert.equal(new Set(numbers).size, names.length, `KINDS: ${names.length} names, ${new Set(numbers).size} numbers`); assert.deepEqual([...numbers].sort((a, b) => a - b), names.map((_, n) => n), 'KINDS: a number left out'); assert.equal(L.T.BIOMES, names.length, `KINDS: counted ${L.T.BIOMES} of ${names.length}`); assert.ok(L.T.BIOMES * 2 < 255, 'KINDS: more than a byte holds twice');
    const palette = L.bench.paletteOf(L); let inks = 0;
    for (const kind of ['temperate', 'ocean', 'desert', 'ice', 'eye', 'salt']) { const { w } = L.bench.worldOf(L, kind, 0); let pal; try { pal = L.T.huedPaletteOf(w, palette, { world: 0xff88aacc, sun: 0xffaaddff }, true); } catch (e) { assert.fail(`KINDS: a kind has no inks on ${kind}: ${e.message}`); } assert.equal(pal.length, L.T.BIOMES * L.T.TONES * 2, `KINDS: ${kind}: ${pal.length} inks`); const four = L.READ.fourInks(w, pal, L.HUE.hueOf(w), L.READ.kindsOn(w), palette, 0xffffffff);
      for (const p of [pal, four]) for (const [name, b] of Object.entries(K)) for (const half of [0, L.T.BIOMES]) { const c = p[(b + half) * L.T.TONES + 2]; const lum = (c & 255) * 0.3 + ((c >>> 8) & 255) * 0.59 + ((c >>> 16) & 255) * 0.11; inks += 1; assert.ok(c >>> 24 === 255 && (lum > 24 || ['MARE', 'BASALT', 'DEEP'].includes(name)), `KINDS: ${name} has no ink on ${kind} (${lum.toFixed(0)})`); } }
    const list = /const GROUND: Readonly<Record<keyof typeof BIOME, number>> = \{([^}]*)\}/.exec(fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/seeing/looking.ts'), 'utf8'))[1]; const warm = [...list.matchAll(/(\w+): /g)].map((m) => m[1]); assert.deepEqual([...warm].sort(), [...names].sort(), 'KINDS: HEAT');
    // Nobody writes the count down: the only 27, 31, 32, 33, 36 or 42 beside the word for it is no number at all.
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.ts') ? [path.join(d, e.name)] : [])); for (const f of walk(path.join(ROOT, 'app/lib/backdrops'))) for (const l of fs.readFileSync(f, 'utf8').split('\n')) assert.ok(!/BIOMES = \d|biome\w*(?:\[\w+\])? [%<] \d\d/i.test(l), `KINDS: ${path.basename(f)}: ${l.trim().slice(0, 90)}`);
    say('KINDS', `${names.length} kinds, each once, counted; ${inks} inks on six kinds of world; HEAT knows them all`);
  },
};
module.exports = { CLAIMS, PLANTS };
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const run = (args) => new Promise((ok) => { let out = ''; const c = spawn(process.execPath, [__filename, ...args]); c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; }); c.on('close', (code) => ok({ code, out })); });
const side = async (jobs, many) => { const left = [...jobs]; await Promise.all(Array.from({ length: many }, async () => { while (left.length > 0) await left.shift()(); })); };
(async () => {
  if (process.argv.includes('--plants')) {
    let missed = 0; const all = PLANTS.map((p, n) => ({ ...p, n })).filter((p) => opt('only', p.red).split(',').includes(p.red));
    await side(all.map((p) => async () => { const r = await run(['--one', p.red, '--plant', String(p.n)]); const seen = r.code !== 0 && new RegExp(`${p.red}: `).test(r.out); if (!seen) missed += 1; console.log(`${seen ? 'red ' : 'MISSED'} ${p.red.padEnd(7)} ${p.what}: ${(new RegExp(`${p.red}: [^\\n]*`).exec(r.out)?.[0] ?? r.out.slice(-300)).slice(0, 170)}`); }), 3);
    assert.equal(missed, 0, `${missed} plants missed`); return;
  }
  const one = opt('one', ''); if (one !== '') { const n = opt('plant', ''); await CLAIMS[one](n === '' ? [] : PLANTS[+n].at); return; }
  let bad = 0; await side(Object.keys(CLAIMS).filter((c) => opt('only', c).split(',').includes(c)).map((c) => async () => { const r = await run(['--one', c]); process.stdout.write(r.code === 0 ? r.out : `RED  ${c}\n${r.out.slice(-1500)}\n`); if (r.code !== 0) bad += 1; }), 3);
  if (bad > 0) { console.log(`check-lands-together: ${bad} claims fail`); process.exit(1); } console.log('check-lands-together: all claims held');
})();
