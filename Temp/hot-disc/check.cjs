/*
 * HOT DISC's proof (docs/lanes/hot-disc/BRIEF.md): the matter round a great hole cuts no black blocks out of the sky.
 *   node Temp/hot-disc/check.cjs            about half a minute          --plants    each law broken on purpose: each has to be seen red
 * (Without the dark lanes of HOT DISC 2, which are darker than the page and have a check of their own: `Temp/hot-disc-2/check.cjs`.)
 * Three great holes of cycle 463 at share 0.4, each from its galaxy down to close before it and from beside it, at full detail and
 * at the two coarser ones. For every view the disc is drawn by itself, as the sky hands it over, on a sky of one marked colour, by:
 * the code as it stands; the code of 24 December (`grand-before.ts.txt`); and that code without matter, which leaves the shadow alone.
 *   1. Outside the shadow no cell the disc paints is darker than the page, in red, green or blue.
 *   2. No straight end: nowhere more than 8 cells in a line with three rows of disc on one side and three of open sky on the other. (6 was the brief's guess and what 270 views
 *      showed; on the map with GALAXIES MEET and NO HITCH one view, the middling hole at the coarsest detail, has a 7. Looked at at full size. Today's blocks: 31.)
 *   3. The shadow's cells are what they were, and so is every lit cell of the disc (but for those that were darker than the page).
 *   4. Without a page (STARFIELDPLUS) every cell is what it was.
 *   5. It still hides: where matter is well lit it covers the sky. (Of the cells that were solid black, from the brightness 0.1 up, at least a quarter still hide.)
 *   6. Lines of 7 or 8 are rare: over all the views at most 2 (one on 24 December 2026, the lower edge of a bright clump; the old blocks: 773).
 */
const K = require('./kit.cjs');
const NOW = K.read(process.env.GRAND_SRC ?? K.ROOT + '/app/lib/backdrops/starfieldplus/grand.ts');
const NO_MATTER = K.plant(K.BEFORE, '  return lit > 0 ? lit : 0;', '  return lit > 1e9 ? lit : 0;');
const PAIRS = '  const layPairs = (bx: number, by: number, size: number, hits: number, dark: boolean): void => {\n';
const PAIRS_REST = '    const xEnd = Math.min(x1, bx + size - 1);\n    const yEnd = Math.min(y1, by + size - 1);\n    const table = dark ? shades : lights;\n    const thins = veiled && !dark;\n';
const PLANTS = {
  "today's black for a hidden cell": ['pixels[y * w + x] = veils[bright >= 1 ? SHADES : (bright * SHADES) | 0];', 'pixels[y * w + x] = 0xff000000;', [1]],
  "today's blocks: all at once at 0.1": ['if (bright <= HIDES_FROM || (rim < 1 ? bright * rim : bright) <= VEILED_AT[at]) continue;', 'if (matterAt(noise, u, turn, glow) <= SOLID) continue;', [2, 6]],
  'a shadow in the page\'s colour': [PAIRS + PAIRS_REST, PAIRS + PAIRS_REST.replace(' && !dark', ''), [3]],
  'a dim light darker than the page': ['lights[n] = veiled ? onPage(shades[n], page) : shades[n];', 'lights[n] = shades[n];', [1]],
  'the new way for STARFIELDPLUS too': ['  const veiled = page !== undefined;', '  const veiled = true;', [4]],
  'matter that hides nothing': ['const HIDES_ALL = 0.35;', 'const HIDES_ALL = 3.5;', [5]],
};
const MARK = 0xff112233;
const [W, H] = [480, 270];
const VIEWS = process.env.VIEWS ? JSON.parse(process.env.VIEWS) : [[2.4], [1], [0.5], [0.35, 0.9, 0.05], [0.2], [0.5, 2.2, -0.5]];
const HOLES = { small: 12944, middling: 17505, giant: 11506 };
const ROWS = 3, MOST = 8, LONG = 7, RARE = 2;

/** What the sky hands `drawGrand` at each view, the camera and the hole with it. */
function seen(dot, page) {
  const L = K.load(K.BEFORE);
  const p = K.into(L, { dot, page, w: W, h: H });
  K.toHeart(p);
  const yaw = p.sky.visit.yaw;
  const real = p.grand.drawGrand;
  const out = [];
  for (const [zoom, turn = 0, pitch] of VIEWS) {
    let got = null;
    p.grand.drawGrand = (px, w, h, look, ink) => { got = { look: { ...look, seed: undefined, camera: { ...look.camera } }, }; return real(px, w, h, look, ink); };
    K.stand(p, zoom, yaw + turn, pitch);
    if (got === null) throw new Error('no great hole drawn at ' + zoom);
    out.push({ zoom, ...got, page: p.env.ground });
  }
  p.grand.drawGrand = real;
  return { p, out };
}
/** One view drawn by `G`, over the marked sky. */
function drawn(G, view, look) {
  const px = new Uint32Array(W * H).fill(MARK);
  G.setArms(view.arms);
  const at = view.at;
  G.setGrand(view.look.camera, at[0], at[1], at[2], at[3], W, H);
  G.drawGrand(px, W, H, { ...view.look, ...look });
  return px;
}
const darker = (c, page) => (c & 255) < (page & 255) || ((c >>> 8) & 255) < ((page >>> 8) & 255) || ((c >>> 16) & 255) < ((page >>> 16) & 255);
/** The longest straight end, and every one of `LONG` cells or more (which way, where it ends, how long), along rows and down columns: disc on one side, open sky on the other, `ROWS` deep each. */
function straight(px, dark) {
  let most = 0;
  const long = [];
  for (const [n, m, at] of [[W, H, (a, b) => b * W + a], [H, W, (a, b) => a * W + b]]) {
    for (let b = ROWS; b <= m - ROWS; b += 1) {
      const run = [0, 0];
      for (let a = 0; a < n; a += 1) for (const way of [0, 1]) {
        let yes = true;
        for (let k = 1; k <= ROWS && yes; k += 1) {
          const i = at(a, b - k), j = at(a, b + k - 1);
          yes = !dark[i] && !dark[j] && (px[i] !== MARK) === (way === 0) && (px[j] !== MARK) === (way === 1);
        }
        if (!yes && run[way] >= LONG) long.push([n === W ? 'across' : 'down', a, b, run[way]]);
        run[way] = yes ? run[way] + 1 : 0;
        if (run[way] > most) most = run[way];
      }
    }
  }
  return { most, long };
}

/** The laws `text` breaks, by number, each with the worst of it. */
function broken(text, views, old, bare) {
  const G = K.load(text)('starfieldplus/grand.ts');
  const bad = new Map();
  const worst = { ends: 0, was: 0, open: 0, veil: 0, long: 0, places: [] };
  const say = (law, what) => { if (!bad.has(law)) bad.set(law, what); };
  for (const view of views) for (const share of [1, 0.7, 0.3]) {
    const name = `${view.hole} at ${view.zoom}, detail ${share}`;
    view.kept ??= {};
    const before = (view.kept[share] ??= { px: drawn(old, view, { share, page: undefined }), dark: drawn(bare, view, { share, page: undefined }).map((c) => (c === MARK ? 0 : 1)) });
    before.ends ??= straight(before.px, before.dark).most;
    const now = drawn(G, view, { share, page: view.page });
    let [black, shadow, lit, plus, through, solid] = [0, 0, 0, 0, 0, 0];
    const as = drawn(G, view, { share, page: undefined });
    for (let i = 0; i < now.length; i += 1) {
      const [c, was, dark] = [now[i], before.px[i], before.dark[i]];
      if (as[i] !== was) plus += 1;
      if (dark) { if (c !== was) shadow += 1; continue; }
      if (c !== MARK && darker(c, view.page)) black += 1;
      if (was !== MARK && (was & 0xffffff) !== 0) { if (c !== was && !(darker(was, view.page) && !darker(c, view.page))) lit += 1; }
      else if (was !== MARK) { solid += 1; if (c === MARK) through += 1; }
    }
    const { most: ends, long } = straight(now, before.dark);
    worst.long += long.length;
    for (const one of long) worst.places.push({ name, one, now, page: view.page });
    worst.ends = Math.max(worst.ends, ends);
    worst.was = Math.max(worst.was, before.ends);
    worst.open += through; worst.veil += solid;
    if (black > 0) say(1, `${black} cells darker than the page (${name})`);
    if (ends > MOST) say(2, `a straight end of ${ends} cells (${name})`);
    if (shadow > 0) say(3, `${shadow} of the shadow's cells changed (${name})`);
    if (lit > 0) say(3, `${lit} lit cells of the disc changed (${name})`);
    if (plus > 0) say(4, `${plus} cells differ without a page (${name})`);
  }
  if (worst.long > RARE) say(6, `${worst.long} straight ends of ${LONG} cells or more (${RARE} at most)`);
  // (Most matter that was solid black is only a little brighter than 0.1, and thins out now.)
  if (worst.open > 0.75 * worst.veil) say(5, `of ${worst.veil} cells it hid, the sky shows through ${worst.open}`);
  return { bad, worst };
}

function views() {
  const all = [];
  for (const [hole, dot] of Object.entries(HOLES)) {
    const { p, out } = seen(dot, hole === 'middling' ? 'light' : 'brown');
    const heart = p.sky.visit.heart;
    for (const v of out) all.push({ ...v, hole, arms: [0.4, 2.3, 4.4], at: [heart.x, heart.y, heart.z, p.grand.grandRadius(heart.r)] });
  }
  return all;
}
if (require.main === module) {
  const from = Date.now();
  const all = views();
  const old = K.load(K.BEFORE)('starfieldplus/grand.ts');
  const bare = K.load(NO_MATTER)('starfieldplus/grand.ts');
  let red = 0;
  const { bad, worst } = broken(NOW, all, old, bare);
  console.log(`${all.length} views, each at 3 details: the longest straight end ${worst.ends} (it was ${worst.was}), ${worst.long} of ${LONG} cells or more; of ${worst.veil} cells that were black outside the shadow the sky now shows through ${Math.round((100 * worst.open) / worst.veil)}%`);
  // (To look at: every such place, as it is drawn, on the page's ground.)
  if (process.env.HOT_PNG) for (const [q, { name, one, now, page }] of worst.places.entries()) {
    console.log(`  ${name}: ${one.join(' ')}`);
    const raw = Buffer.alloc(W * H * 3);
    now.forEach((c, i) => { const v = c === MARK ? page : c; raw[i * 3] = v & 255; raw[i * 3 + 1] = (v >>> 8) & 255; raw[i * 3 + 2] = (v >>> 16) & 255; });
    require('sharp')(raw, { raw: { width: W, height: H, channels: 3 } }).resize(W * 4, H * 4, { kernel: 'nearest' }).png().toFile(`${process.env.HOT_PNG}/end-${q}-${name.replace(/[^a-z0-9]+/g, '-')}-${one.join('-')}.png`).catch(() => {});
  }
  for (const [law, what] of bad) { red += 1; console.log(`RED law ${law}: ${what}`); }
  if (process.argv.includes('--plants')) for (const [name, [a, b, laws]] of Object.entries(PLANTS)) {
    const got = broken(K.plant(NOW, a, b), all, old, bare).bad;
    const caught = laws.every((law) => got.has(law));
    if (!caught) red += 1;
    console.log(`${caught ? 'seen red' : 'MISSED  '} ${name}: ${[...got].map(([l, w]) => `law ${l}, ${w}`).join('; ') || 'nothing said'}`);
  }
  console.log(`${red === 0 ? 'check-hot-disc: all hold' : `check-hot-disc: ${red} RED`} (${((Date.now() - from) / 1000).toFixed(0)} s)`);
  setTimeout(() => process.exit(red === 0 ? 0 : 1), process.env.HOT_PNG ? 4000 : 0);
}
module.exports = { views, drawn, MARK };
