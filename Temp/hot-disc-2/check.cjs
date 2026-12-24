/*
 * HOT DISC 2's proof (docs/lanes/hot-disc-2/BRIEF.md): the dark lanes round a great hole.
 *   node Temp/hot-disc-2/check.cjs            about twenty seconds          --plants    each law broken on purpose: each has to be seen red
 * The 18 views of HOT DISC's own check (three holes, six ways of standing), each at three levels of detail: 54 drawings, on a sky of one marked colour.
 *   1. Nothing outside the shadow is black, and nothing is darker than a lane's ink; that ink is plainly darker than what hid the sky before, and still plainly lighter than the shadow.
 *   2. No straight end over 8 cells, and at most 2 of 7 or 8 in all 54: of the disc against the sky, and of the lanes against what is beside them. A lane thins out to nothing; and no block is passed over that has something in it.
 *   3. The shadow's cells are what they were; and without a page (STARFIELDPLUS) every cell is.
 *   4. A lane stays itself: a thirtieth of a second on nearly all its cells are the same, and it goes round no faster than the matter at its inner edge, no slower than at its outer.
 *   5. Strongest on the side that comes toward us; many close to the hole, few farther out, then none; fewer round a smaller hole.
 *   6. Where there are lanes the matter beside them is brighter than it was, and nowhere else.
 *   7. The matter burns brighter on one side of a lane only, the side toward the hole; and no lane is as broad as half its ring for longer than a tenth of its way round.
 */
const K = require('../hot-disc/kit.cjs');
const C = require('../hot-disc/check.cjs');
const [W, H, ROWS] = [480, 270, 3];
const NOW = K.read(process.env.GRAND_SRC ?? K.ROOT + '/app/lib/backdrops/starfieldplus/grand.ts');
const NO_MATTER = K.plant(K.BEFORE, '  return lit > 0 ? lit : 0;', '  return lit > 1e9 ? lit : 0;');
const SEEDS = { small: [6000049, 0.5], middling: [10931379, 0.8], giant: [13968681, 1] };
/** What only the file itself knows, handed out for this check. */
const INSIDE = '\nexport const INSIDE = { strandsOf, strandAt, ringOf, ringSpeed, bandRadius, RINGS, BANDS, ROUND, DISC_IN, inks: () => [...veils] };\n';
const lum = (c) => 0.2126 * (c & 255) + 0.7152 * ((c >>> 8) & 255) + 0.0722 * ((c >>> 16) & 255);
/** The straight ends between what `a` says yes to and what `b` does, `ROWS` deep each, neither in the shadow: how many of each length. */
function ends(a, b, dark, count) {
  for (const [n, m, at] of [[W, H, (p, q) => q * W + p], [H, W, (p, q) => p * W + q]]) for (let q = ROWS; q <= m - ROWS; q += 1) {
    const run = [0, 0];
    for (let p = 0; p <= n; p += 1) for (const way of [0, 1]) {
      let yes = p < n;
      for (let k = 1; k <= ROWS && yes; k += 1) {
        const i = at(p, q - k), j = at(p, q + k - 1);
        yes = !dark[i] && !dark[j] && (way === 0 ? a[i] && b[j] : b[i] && a[j]);
      }
      if (yes) run[way] += 1;
      else { if (run[way] > 0) count[run[way]] = (count[run[way]] ?? 0) + 1; run[way] = 0; }
    }
  }
}
const views = C.views();
const [main, bare] = [K.BEFORE, NO_MATTER].map((t) => K.load(t)('starfieldplus/grand.ts'));
const kept = new Map();
function broken(text) {
  const G = K.load(text + INSIDE)('starfieldplus/grand.ts');
  const I = G.INSIDE;
  // (The same, that passes no block over as empty.)
  const never = K.load(K.plant(text, '  if (half > NEAR_BY) return false;', '  if (half > -1) return false;'))('starfieldplus/grand.ts');
  const bad = new Map();
  const say = (law, what) => { if (!bad.has(law)) bad.set(law, what); };
  const sky = {}, lane = {};
  let [same, moved, lanes, toward, away] = [0, 0, 0, [0, 0], [0, 0]];
  for (const [n, view] of views.entries()) for (const share of [1, 0.7, 0.3]) {
    const name = `${view.hole}, view ${(n % 6) + 1}, detail ${share}`;
    const [seed, big] = SEEDS[view.hole];
    if (!kept.has(name)) kept.set(name, { plain: C.drawn(main, view, { share, page: undefined }), dark: C.drawn(bare, view, { share, page: undefined }).map((c) => (c === C.MARK ? 0 : 1)) });
    const { plain, dark } = kept.get(name);
    const px = C.drawn(G, view, { share, page: view.page, seed, big });
    const ink = G.LANE_INK.is;
    const then = C.drawn(G, { ...view, look: { ...view.look, clock: view.look.clock + 0.03 } }, { share, page: view.page, seed, big });
    G.LANES.on = false;
    const off = C.drawn(G, view, { share, page: view.page, seed, big });
    G.LANES.on = true;
    if (C.drawn(never, view, { share, page: view.page, seed, big }).some((c, i) => c !== px[i])) say(2, `a block passed over as empty had something in it (${name})`);
    const without = C.drawn(G, view, { share, page: undefined, seed, big });
    const veil = Math.min(...I.inks().map(lum));
    const hiding = new Set(I.inks());
    if (lum(ink) > 0.75 * veil && lum(ink) > 14) say(1, `a lane's ink is no darker than what hides (${lum(ink).toFixed(1)} against ${veil.toFixed(1)}, ${name})`);
    if (lum(ink) < 5) say(1, `a lane's ink is as black as the shadow (${lum(ink).toFixed(1)}, ${name})`);
    let [black, shadow, plus, dim] = [0, 0, 0, 0];
    for (let i = 0; i < px.length; i += 1) {
      if (without[i] !== plain[i]) plus += 1;
      if (dark[i]) { if (px[i] !== plain[i]) shadow += 1; continue; }
      if (px[i] !== C.MARK && lum(px[i]) < lum(ink) - 0.01) black += 1;
      if (px[i] === ink) { lanes += 1; if (then[i] === ink) same += 1; else moved += 1; } else if (px[i] !== off[i] && lum(px[i]) < lum(off[i]) - 0.01 && off[i] !== C.MARK && !hiding.has(off[i])) dim += 1;
    }
    if (black > 0) say(1, `${black} cells darker than a lane (${name})`);
    if (shadow > 0) say(3, `${shadow} of the shadow's cells changed (${name})`);
    if (plus > 0) say(3, `${plus} cells differ without a page (${name})`);
    // (Two in ten thousand may: the nearer matter, brighter now, over a farther cell that was brighter still.)
    if (dim > 2 + 0.0002 * lanes) say(6, `${dim} cells beside a lane dimmer than they were (${name})`);
    const on = px.map((c) => (c !== C.MARK ? 1 : 0));
    ends(on, on.map((v) => 1 - v), dark, sky);
    const inLane = px.map((c) => (c === ink ? 1 : 0));
    ends(inLane, inLane.map((v) => 1 - v), dark, lane);
    if (process.env.WHERE) { const c = {}; ends(on, on.map((v) => 1 - v), dark, c); const l = {}; ends(inLane, inLane.map((v) => 1 - v), dark, l); const t = (q) => Object.entries(q).filter(([k]) => k > 6).map(([k, m]) => m + 'x' + k).join(' '); console.log(name, '| disc', t(c), '| lanes', t(l)); }
  }
  for (const [what, count] of [['the disc', sky], ['a lane', lane]]) {
    const longest = Math.max(0, ...Object.keys(count).map(Number)), nearly = (count[7] ?? 0) + (count[8] ?? 0);
    if (longest > 8) say(2, `${what} has a straight end of ${longest} cells`);
    if (nearly > 2) say(2, `${what} has ${nearly} straight ends of 7 or 8 cells`);
  }
  if (moved > 0.1 * lanes) say(4, `a thirtieth of a second on ${Math.round((100 * moved) / lanes)}% of the lanes' cells are others`);
  let from = 0;
  I.RINGS.forEach((many, n) => {
    const pace = (b) => (I.DISC_IN / I.bandRadius(b)) ** 1.5;
    if (I.ringSpeed[n] > pace(from) || I.ringSpeed[n] < pace(from + many - 1)) say(4, `ring ${n} keeps no pace with its matter`);
    from += many;
  });
  // How much of each ring is lane, by the table alone.
  const cover = (hole) => { const t = I.strandsOf(...SEEDS[hole]); const by = I.RINGS.map(() => [0, 0]); for (let b = 0; b < I.BANDS; b += 1) for (let a = 0; a < I.ROUND; a += 1) { const r = by[I.ringOf[b]]; if (r) { r[1] += 1; if (t[b * I.ROUND + a] > 40) r[0] += 1; } else if (t[b * I.ROUND + a] !== 0) say(5, 'a lane past the last ring'); } return by.map(([x, y]) => x / y); };
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const [small, middling, giant] = ['small', 'middling', 'giant'].map(cover);
  if (!(mean(small) < 0.9 * mean(middling) && mean(middling) < 0.9 * mean(giant))) say(5, `a smaller hole has no fewer (${[small, middling, giant].map((c) => mean(c).toFixed(3)).join(', ')})`);
  for (const c of [middling, giant]) if (!(mean(c.slice(0, 3)) > 1.5 * mean(c.slice(-3)))) say(5, `no more of them close to the hole (${mean(c.slice(0, 3)).toFixed(3)} against ${mean(c.slice(-3)).toFixed(3)})`);
  if (process.env.WHERE) console.log('how much of the rings is lane:', small, middling, giant);
  for (const hole of ['small', 'middling', 'giant']) {
    const t = I.strandsOf(...SEEDS[hole]);
    let [wrong, bright] = [0, 0];
    for (let b = 0; b < I.BANDS; b += 1) for (let a = 0; a < I.ROUND; a += 1) if (t[b * I.ROUND + a] < 0) {
      bright += 1;
      let out = false;
      for (let k = 1; k <= 6 && b + k < I.BANDS; k += 1) if (t[(b + k) * I.ROUND + a] > 0) out = true;
      if (!out) wrong += 1;
    }
    if (wrong > 0.02 * bright) say(7, `of ${bright} bright places beside a lane ${wrong} lie on its far side (${hole})`);
    let [ends, blunt] = [0, 0];
    for (let b = 0; b < I.BANDS; b += 1) for (let a = 0; a < I.ROUND; a += 1) { const v = t[b * I.ROUND + a]; if (v > 0) for (const by of [-1, 1]) if (t[b * I.ROUND + ((a + by) & (I.ROUND - 1))] <= 0) { ends += 1; if (v > 50) blunt += 1; } }
    if (process.env.WHERE) console.log(hole, 'ends', ends, 'blunt', blunt);
    if (blunt > 0.03 * ends) say(2, `${blunt} of ${ends} ends of lanes are blunt (${hole})`);
    let b0 = 0;
    I.RINGS.forEach((many, n) => {
      let broad = 0;
      for (let a = 0; a < I.ROUND; a += 1) { let run = 0, most = 0; for (let b = b0; b < b0 + many; b += 1) { run = t[b * I.ROUND + a] > 64 ? run + 1 : 0; most = Math.max(most, run); } if (most > many / 2) broad += 1; }
      if (broad > 0.1 * I.ROUND) say(7, `ring ${n}: a lane broader than half of it for ${Math.round((100 * broad) / I.ROUND)}% of its way round (${hole})`);
      if (process.env.WHERE) console.log(hole, 'ring', n, 'broad for', (100 * broad / I.ROUND).toFixed(1) + '%');
      b0 += many;
    });
  }
  let [near, far] = [0, 0];
  C.drawn(G, views[2], { share: 1, page: views[2].page, seed: SEEDS.giant[0], big: 1 });
  for (let k = 0; k < 4000; k += 1) { const u = 1 / (3 + (k % 40) * 0.08), turn = -3 + (k * 0.618) % 6; near += Math.max(0, I.strandAt(u, turn, 1.6)); far += Math.max(0, I.strandAt(u, turn, 0.3)); }
  if (!(near > 1.3 * far)) say(5, `as strong on the side that goes away (${near.toFixed(0)} against ${far.toFixed(0)})`);
  return { bad, sky, lane, lanes, moved };
}
const PLANTS = {
  'lanes of true black': ['mix(mix(black, page, LANE.page), shades[SHADES >> 1], LANE.ember)', 'black', 1],
  'lanes no darker than what hides': ['mix(mix(black, page, LANE.page), shades[SHADES >> 1], LANE.ember)', 'mix(page, shades[SHADES >> 1], 0.16)', 1],
  'a block with a lane in it taken for empty': ['  const lanes = strands.length > 0 ? (NOTHING + THIN) / LANE.from : 0;', '  const lanes = 0;', 2],
  'lanes that end all at once, and never thin out': ['const end = clamp01((1 - Math.abs(t)) / (1 - whole));', 'const end = 4;', 2],
  'lanes in the shadow too': ['    const thins = veiled && !ray.dark;', '    const thins = veiled;', 3],
  'lanes in STARFIELDPLUS': ['  const veiled = page !== undefined;', '  const veiled = true;', 3],
  'lanes that jump from picture to picture': ['look.clock * 1.1 * ringSpeed', 'look.clock * 101.1 * ringSpeed', 4],
  'all rings at one pace': ['many / 2 - 0.5)) ** 1.5)', 'many / 2 - 0.5)) ** 0)', 4],
  'as many round a small hole': ['** 1.6) * big * (many', '** 1.6) * (many', 5],
  'as many far out as near': ['26 * Math.min(0.72, (1 - far) ** 1.6)', '26 * far', 5],
  'bright on both sides of a lane': ['out[i] <= 0 && away < 0 && off', 'out[i] <= 0 && off', 7],
  'lanes twice as broad': ['const wide = Math.min(', 'const wide = 2.6 * Math.min(', 7],
  'as strong on both sides': ['* glow - LANE.from) * LANE.rise', '- LANE.from) * LANE.rise', 5],
  'the matter beside a lane dimmer': ['lit: 2.8 }', 'lit: -0.6 }', 6],
};
const from = Date.now();
const { bad, sky, lane, lanes, moved } = broken(NOW);
let red = bad.size;
const tell = (c) => Object.entries(c).filter(([n]) => n > 4).map(([n, k]) => `${k} of ${n}`).join(', ');
console.log(`54 drawings, ${lanes} cells of lanes, ${((100 * moved) / lanes).toFixed(1)}% of them others a thirtieth of a second on. Straight ends over 4 cells: the disc ${tell(sky) || 'none'}; the lanes ${tell(lane) || 'none'}`);
for (const [law, what] of bad) console.log(`RED law ${law}: ${what}`);
// (`--plants 0/2`: every other one, for two at a time.)
const part = (process.argv[process.argv.indexOf('--plants') + 1] ?? '').split('/').map(Number);
if (process.argv.includes('--plants')) for (const [name, [a, b, law]] of Object.entries(PLANTS).filter((_, n) => !(part[1] > 0) || n % part[1] === part[0])) {
  let got;
  try { got = broken(K.plant(NOW, a, b)).bad; } catch (e) { got = new Map(); console.log(e.message); }
  if (!got.has(law)) red += 1;
  console.log(`${got.has(law) ? 'seen red' : 'MISSED  '} ${name}: ${[...got].map(([l, w]) => `law ${l}, ${w}`).join('; ') || 'nothing said'}`);
}
console.log(`${red === 0 ? 'check-hot-disc-2: all hold' : `check-hot-disc-2: ${red} RED`} (${((Date.now() - from) / 1000).toFixed(0)} s)`);
process.exitCode = red === 0 ? 0 : 1;
