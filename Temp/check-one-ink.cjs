// ONE INK, ONE AIR (docs/lanes/one-ink-one-air/BRIEF.md): node Temp/check-one-ink.cjs [--plants]   (--plants: each claim's own fault put in; it must turn red.) Some ten seconds; needs no bench: the two drawings' looks are kept in Temp/one-ink/kept.bin.gz.
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { makeLoader, TERRAIN } = require('./terrain-bake2/loader.cjs'), C = require('./one-ink/compose.cjs'), kept = require('./one-ink/digest.cjs').read(), { apart } = require('./one-ink/digest.cjs');
const INK = path.join(TERRAIN, 'one-ink.ts'), AIR = path.join(TERRAIN, 'one-air.ts'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'one-ink-'));
/** A module with one line changed as it is read; the line must stand there once. */
const planted = (file, from, to) => { const t = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'); if (t.split(from).length !== 2) throw new Error(`the plant's line is not there once: ${from}`); const f = path.join(dir, `${Math.random().toString(36).slice(2)}.ts`); fs.writeFileSync(f, t.replace(from, () => to)); return makeLoader({ [file]: f })(file); };

/** 1. The two drawings at 4 km. */
function seam(plant) {
  const said = []; let ok = true;
  for (const [tag, s, heat] of [['noon', 'noon', 0.4], ['low sun', 'low', 0.4], ['red sun', 'noon', 0.05]]) for (const way of [0, 0.5, 1]) {
    const o = { heat, way }, old = { ...o, matters: (T) => ({ ...T.matters, GRASS: [106, 150, 62] }) }, b = C.lay(kept[s], 'map', o), told = apart(kept[s], C.lay(kept[s], 'ground', { ...(plant ? old : o), woods: true }), b), drawn = apart(kept[s], C.lay(kept[s], 'ground', plant ? old : o), b);
    // (Under 10 where the woods are told to both; as the bench draws them the ground has no trees at all, and that is held where it is.)
    if (!(told.middle < 10 && drawn.middle < 13)) ok = false; if (way === 0.5) said.push(`${tag} ${told.middle} (without its woods ${drawn.middle})`);
  }
  return [ok, `cells of 8 x 8, the middle: ${said.join(', ')}`];
}
/** 2. Water, woods and grass under 201 suns, in all three choices; and the law itself: the meadow is the mean of its matters. */
function ladder(plant) {
  const I = plant ? planted(INK, 'kinds.FRESH = matters.WATER = at(map.FRESH, best);', 'kinds.FRESH = matters.WATER = [20, 58, 74];') : C.I; let [water, woods, off] = [9, 9, 0];
  for (const way of [0, 0.5, 1]) for (let n = 0; n <= 200; n += 1) { const T = I.inksFor(n / 200, way); water = Math.min(water, I.waterClear(T)); woods = Math.min(woods, I.woodsUnder(T)); I.meanOf('GRASS', T.matters).forEach((v, c) => { off = Math.max(off, Math.abs(v - T.kinds.GRASS[c])); }); }
  return [water >= I.APART && woods >= 1.4 && off <= 3, `water stands ${water.toFixed(2)} from all that lives at the least (1.6), woods ${woods.toFixed(2)} under grass (1.4), a meadow is the mean of itself to ${off.toFixed(1)} steps (3)`];
}
/** 3. Going up from a place, a hundredth higher each time. */
function rise(plant) {
  const A = plant ? planted(AIR, 'const slope = m.sub(', 'high = m.n(1e7); const slope = m.sub(') : C.A; let [jump, back, far, none] = [0, 0, 0, 0];
  for (const w of [{ thick: 0.8 }, { thick: 0.15 }, { thick: 1, dust: 1, wet: 0.2 }, { thick: 0.8, radius: 2500, weight: 0.4 }]) { const air = A.airOf(w), o = [0, 0, 0]; let was = null; for (let h = 0.0017; h <= 400; h *= 1.01) { const x = Math.hypot(2, h / Math.tan(0.9)); A.veil(air, 0.57 + h, 0.57, Math.hypot(x, h), o); if (was) for (let c = 0; c < 3; c += 1) { jump = Math.max(jump, Math.abs(o[c] - was[c]) * 255); back = Math.max(back, (was[c] - o[c]) * 255); } was = o.slice(); } if (w.thick === 0.8 && !w.radius) far = was[1]; }
  { const o = [1, 1, 1]; for (const h of [0.002, 4, 400]) { A.veil(A.airOf({ thick: 0 }), h, 0, h * 2, o); none = Math.max(none, ...o); } }
  return [jump <= 2 && back <= 2 && far < 1 / 3 && none === 0, `1.7 m to 400 km: no jump over ${jump.toFixed(2)} steps (2); from 400 km ${(far * 100).toFixed(0)} in 100 of the green is veiled (33); without air ${none}`];
}
/** 4. The card's sums are the processor's; and both are near the sum done the long way. */
async function card(plant) {
  const { A } = C, ways = []; let s = 7; const r = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let n = 0; n < 8192; n += 1) { const h = 0.0017 * 235000 ** r(), to = 3 * r() * r(), d = Math.max(Math.abs(h - to), 0.001) * (1 + 60 * r() ** 6) + 0.01 * r(); ways.push([h + (n & 1 ? to : 0), to, n % 8 === 0 ? 0.001 * 3e5 ** r() + Math.abs(h - to) : d, 0]); }
  const text = plant ? A.VEIL_FOR_CARD.replace('2.7889', '2.6') : A.VEIL_FOR_CARD, airs = [{ thick: 0.8 }, { thick: 0.15 }, { thick: 1, dust: 1, wet: 0.2 }, { thick: 0 }].map(A.airOf), { worst, at } = await require('./one-ink/card.cjs')(A, airs, ways, text);
  const air = airs[0], o = [0, 0, 0]; let long = 0; for (const [h0, h1, d] of ways.filter(([a, b, d], n) => n % 40 === 0 && d < 3000 && Math.min(a, b) - (d * d * air.bend) / 4 > -2)) { const up = h0 > h1, N = 3000, S = [0, 0]; const lo = Math.min(h0, h1), hi = Math.max(h0, h1); for (let i = 0; i < N; i += 1) { const t = (i + 0.5) / N, u = t * t * t, z = lo + (hi - lo) * u - u * (1 - u) * d * d * air.bend; S[0] += (Math.exp(-z / air.high) * 3 * t * t * d) / N; S[1] += (Math.exp(-z / air.lowHigh) * 3 * t * t * d) / N; } void up; A.veil(air, h0, h1, d, o); for (let c = 0; c < 3; c += 1) long = Math.max(long, Math.abs(1 - Math.exp(-S[0] * air.clean[c] - S[1] * air.low[c]) - o[c]) * 255); }
  return [worst <= 1 && long <= 2, `8192 ways through four airs: the card's and the processor's at most ${worst.toFixed(3)} steps apart (1)${worst > 1 ? ` at ${at}` : ''}; the short sums against the long way ${long.toFixed(2)} (2)`];
}
(async () => {
  const plants = process.argv.includes('--plants'); let bad = 0;
  for (const [name, f, what] of [['SEAM', seam, 'grass given its old ink back in one of them'], ['LADDER', ladder, 'water’s ink taken from the ground’s page as it is'], ['RISE', rise, 'air equally thick at every height'], ['CARD', card, 'one number changed in one of them']]) {
    const [ok, said] = await f(false); if (!ok) bad += 1; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${said}`);
    if (plants) { const [still, says] = await f(true); if (still) bad += 1; console.log(`   ${still ? 'NOT CAUGHT' : 'caught'}: ${what}: ${says}`); }
  }
  fs.rmSync(dir, { recursive: true, force: true }); if (bad) { console.log(`${bad} failed`); process.exit(1); } console.log('all hold');
})();
