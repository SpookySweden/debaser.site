/**
 * THE BOOK's film: the births and deaths of one ordinary spiral (cycle 420, place 648), from above, its whole life in about 36
 * seconds, straight out of `book.ts` (docs/lanes/omega-book/BRIEF.md). Dots only, on near-black; no artwork, no icons.
 *   faint violet dots  gas, more of them where there is more; a dark patch in them is a place whose sun is not born yet
 *   a dot              a sun, its colour and size from the mass it was born with (small red, white, great blue); it swells red over its last tenth
 *   blue dotted ring   a FRONT: a birth's light pushing the gas, opening from the birth till the push lands, a minute later
 *   white flash, ring  a BLAST            green ring  a SHELL breathed off            grey dot  a dead sun
 *   gold               the one chain followed: the longest in the book that has a BLAST in it. The film goes near and slows for it.
 * The clock is never even (it is slow while the chain is followed, quick after), so the minute is always shown. ONE LIBERTY: the book
 * may put a blast and the birth it sets off in the same 3 seconds of the cycle; the film shows that birth when the blast's ring gets to it.
 * Writes, for each law of life: `book-<lives>.mp4` and `chain-<lives>.png` (a still of the longest chain of all, each birth's minute
 * beside it), and prints both chains. Needs `ffmpeg` on the path.
 * Run: node scripts/omega-book-film.cjs [true|root] [--out=folder]      (default both, into docs/lanes/omega-book/)
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const ts = require('typescript');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical');
const cache = new Map();
const load = (base) => {
  const file = [base, `${base}.ts`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (name) => (name.startsWith('.') ? load(path.resolve(path.dirname(file), name)) : require(name)));
  return mod.exports;
};
const { bookOf, STEPS, RULE } = load(path.join(DIR, 'book.ts'));
const R = load(path.join(DIR, 'rails.ts'));
const P = load(path.join(DIR, 'places.ts'));
const { buildGalaxy } = load(path.join(DIR, 'structure.ts'));
const { fieldFor } = load(path.join(DIR, 'field.ts'));
const { RADIUS } = load(path.join(DIR, 'layout.ts'));
const { seeded } = load(path.join(DIR, '../starfieldplus/universe.ts'));

// ---- the galaxy ----
const [CYCLE, PATCH] = [420, 648];
const cycle = R.makeCycle(0, CYCLE, { detail: 'low' });
const rails = R.patchRailsOf(cycle);
const places = P.placesOf(cycle);
const kind = P.KIND_IDS[places.kind[PATCH]];
const seed = R.hash(1205, 12, 0, CYCLE, PATCH % 190, Math.floor(PATCH / 190));
const suns = buildGalaxy(seed, { kind, heart: P.heartOf(kind, seed) }).systems;
const field = fieldFor(kind, seed, RADIUS[kind], 'young');
const deal = seeded(R.hash(1205, 77, CYCLE, PATCH))();
const tau = P.PLACE_IDS[places.place[PATCH]] === 'void' ? 0.12 + 0.08 * deal : 0.035 + 0.025 * deal;
const input = { seed, suns, gas: (s) => field.at(s.x, s.y, s.z).gas, from: rails.ignite[PATCH], tau, until: Math.min(rails.swallow[PATCH], 0.85) };

// ---- the picture ----
const W = 900;
const VIEW = 784; // the galaxy's part; the words' strip is under it
const H = 900;
const FPS = 30;
const INK = { back: [7, 7, 13], strip: [14, 14, 24], gas: [138, 108, 190], front: [84, 156, 255], blast: [255, 255, 255], shell: [70, 255, 140], dead: [104, 104, 116], chain: [255, 200, 50], word: [178, 178, 196], number: [255, 255, 255] };
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const mixed = (a, b, u) => a.map((v, i) => v + (b[i] - v) * clamp(u));
/** A sun's colour by the mass it was born with. */
const HUES = [[0.1, [255, 84, 44]], [0.5, [255, 140, 70]], [1, [255, 226, 150]], [2.5, [255, 255, 255]], [8, [130, 180, 255]]];
function hueOf(mass) {
  let n = 1;
  while (n < HUES.length - 1 && HUES[n][0] < mass) n += 1;
  const [[m0, a], [m1, b]] = [HUES[n - 1], HUES[n]];
  return mixed(a, b, Math.log(mass / m0) / Math.log(m1 / m0));
}
const sizeOf = (mass) => Math.min(6.5, 2.1 + 1.5 * Math.log10(1 + 6 * mass)); // px, seen from afar

const FONT = {
  A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', E: '11111100001000011110100001000011111', G: '01110100011000010111100011000101110',
  H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110', L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001',
  N: '10001110011010110011100011000110001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110',
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111', 3: '11111000100010000010000011000101110',
  4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000',
  8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100', '.': '00000000000000000000000000110001100', ' ': '0'.repeat(35),
};
const canvas = new Float32Array(W * H * 3);
function dot(x, y, r, ink, a, bottom = VIEW) {
  if (a <= 0.004 || x < -r - 1 || y < -r - 1 || x > W + r + 1 || y > bottom + r + 1) return;
  const [y0, y1] = [Math.max(0, Math.floor(y - r - 1)), Math.min(bottom - 1, Math.ceil(y + r + 1))];
  const [x0, x1] = [Math.max(0, Math.floor(x - r - 1)), Math.min(W - 1, Math.ceil(x + r + 1))];
  for (let j = y0; j <= y1; j += 1) for (let i = x0; i <= x1; i += 1) {
    const cover = a * clamp(r + 0.5 - Math.hypot(i - x, j - y));
    if (cover <= 0) continue;
    const k = (j * W + i) * 3;
    for (let c = 0; c < 3; c += 1) canvas[k + c] += (ink[c] - canvas[k + c]) * cover;
  }
}
/** A soft light: whole in the middle, nothing at `r`. */
function glow(x, y, r, ink, a) {
  for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(VIEW - 1, y + r); j += 1) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(W - 1, x + r); i += 1) {
    const cover = a * clamp(1 - Math.hypot(i - x, j - y) / r) ** 1.6;
    const k = (j * W + i) * 3;
    for (let c = 0; c < 3; c += 1) canvas[k + c] += (ink[c] - canvas[k + c]) * cover;
  }
}
/** A ring of dots: `count` of them, or as many as make it whole. */
function ring(x, y, r, thick, ink, a, count = Math.ceil((Math.PI * 2 * r) / Math.max(1, thick * 0.8))) {
  if (a <= 0.004 || r < 1 || x < -r - 9 || y < -r - 9 || x > W + r + 9 || y > VIEW + r + 9) return;
  for (let n = 0; n < count; n += 1) dot(x + r * Math.cos((n / count) * Math.PI * 2), y + r * Math.sin((n / count) * Math.PI * 2), thick, ink, a);
}
const wide = (text, px) => text.length * 6 * px - px;
function words(text, x, y, px, ink, a = 1, bottom = H) {
  [...text].forEach((ch, n) => {
    for (let k = 0; k < 35; k += 1) {
      if (FONT[ch][k] !== '1') continue;
      const [left, top] = [Math.round(x) + (n * 6 + (k % 5)) * px, Math.round(y) + Math.floor(k / 5) * px];
      for (let j = Math.max(0, top); j < Math.min(bottom, top + px); j += 1) for (let i = Math.max(0, left); i < Math.min(W, left + px); i += 1) for (let c = 0; c < 3; c += 1) canvas[(j * W + i) * 3 + c] += (ink[c] - canvas[(j * W + i) * 3 + c]) * a;
    }
  });
}
const bytes = () => Buffer.from(Uint8ClampedArray.from(canvas).buffer);
const wipe = () => { for (let k = 0; k < canvas.length; k += 1) canvas[k] = INK.back[k % 3]; };
const minuteOf = (step) => (step * 60) / STEPS;

// The gas, as dots: thrown over the disc, kept where there is gas for them.
const gasDots = (() => {
  const random = seeded(648);
  const out = [];
  for (let n = 0; n < 170000; n += 1) {
    const [x, z] = [(random() - 0.5) * 2.9 * RADIUS[kind], (random() - 0.5) * 2.5 * RADIUS[kind]];
    if (random() < 0.9 * field.at(x, 0, z).gas) out.push([x, z]);
  }
  return out;
})();

/** The lines from the first cause to line `i`. */
function chainTo(lines, i) {
  const out = [];
  for (let k = i; k >= 0; k = lines[k].because) out.unshift(k);
  return out;
}
/** The longest chain that ends in a birth (the earliest of two as long), of all or of those with a BLAST in them. */
function longest(lines, blast) {
  let best = [];
  lines.forEach((l, i) => {
    if (l.what !== 'BORN') return;
    const chain = chainTo(lines, i);
    if (chain.length > best.length && (!blast || chain.some((k) => lines[k].what === 'BLAST'))) best = chain;
  });
  return best;
}
const tell = (book, chain) => chain.map((k) => {
  const l = book.lines[k];
  return `${minuteOf(l.at).toFixed(1)} ${l.what === 'BORN' ? `born with ${(book.mass[l.place] / 1000).toFixed(1)}` : l.what}`;
}).join(' > ');

function filmOf(lives) {
  const book = bookOf({ ...input, lives });
  const { lines } = book;
  const followed = longest(lines, true);
  const links = followed.filter((k) => lines[k].what !== 'FRONT');

  // ---- the clock: seconds of film for steps of the cycle, slow along the chain ----
  const clock = [[0, book.from]];
  const go = (seconds, step) => clock.push([clock[clock.length - 1][0] + seconds, Math.max(step, clock[clock.length - 1][1] + 1e-6)]);
  go(4.5, lines[followed[0]].at);
  const chainFrom = clock[1][0];
  links.slice(1).forEach((k, n) => {
    const before = lines[links[n]];
    // A birth to the birth it sets off; a great sun's short life; a blast's ring on its way (a moment after it, at least).
    if (before.what === 'BLAST') go(3.2, Math.max(lines[k].at, before.at + 3));
    else go(lines[k].what === 'BLAST' ? 2.4 : 4.4, lines[k].at);
  });
  const chainTill = clock[clock.length - 1][0];
  go(1.6, clock[clock.length - 1][1] + 4);
  go(3.5, clock[clock.length - 1][1] + 50);
  go(12, book.until);
  const played = clock[clock.length - 1][0];
  const total = played + 1.6;
  const read = (v, from, to) => {
    let n = 1;
    while (n < clock.length - 1 && clock[n][from] <= v) n += 1;
    const [a, b] = [clock[n - 1], clock[n]];
    return a[to] + (b[to] - a[to]) * clamp((v - a[from]) / (b[from] - a[from]));
  };
  const secondOf = (step) => (step >= book.until ? Infinity : read(step, 1, 0));

  // ---- what is shown when (seconds) ----
  const RING = 1.5; // a blast's ring takes this long to reach as far as it pushes
  const far = (a, b) => Math.hypot(suns[a].x - suns[b].x, suns[a].y - suns[b].y, suns[a].z - suns[b].z);
  const bornAt = suns.map(() => Infinity);
  const diesAt = suns.map((_, k) => secondOf(book.dies[k]));
  const reddens = suns.map((_, k) => secondOf(book.dies[k] - (book.dies[k] - book.born[k]) / 10));
  let waited = 0;
  for (const l of lines) {
    if (l.what !== 'BORN') continue;
    bornAt[l.place] = secondOf(l.at);
    const why = lines[l.because];
    if (why?.what !== 'BLAST') continue;
    const arrives = secondOf(why.at) + (RING * far(l.place, why.place)) / RULE.reach;
    if (arrives > bornAt[l.place]) waited += 1;
    bornAt[l.place] = Math.max(bornAt[l.place], arrives);
  }
  const push = lines.filter((l) => l.what === 'FRONT').map((l) => ({ place: l.place, from: bornAt[l.place], till: Math.max(secondOf(l.at), bornAt[l.place] + 0.1) }));
  const blasts = lines.filter((l) => l.what === 'BLAST').map((l) => ({ place: l.place, at: secondOf(l.at) }));
  const shells = lines.filter((l) => l.what === 'SHELL').map((l) => ({ place: l.place, at: secondOf(l.at) }));
  const inChain = new Set(followed.map((k) => lines[k].place));
  // A gas dot is hidden while a place near it, in thick gas, has no sun yet.
  const gas = gasDots.map(([x, z]) => [x, z, suns.reduce((t, s, k) => (book.gas[k] >= RULE.thick && Math.hypot(s.x - x, s.z - z) < 85 ? Math.max(t, bornAt[k]) : t), -1)]);

  const placeIn = (cam, k) => [W / 2 + (suns[k].x - cam.x) * cam.scale, VIEW / 2 + (suns[k].z - cam.z) * cam.scale];
  /** The picture at second `t`, seen by a camera; `marks`: the chain to draw, `sides`: where its minutes stand; `still`: all its lines whole, and no words under it. */
  function draw(t, cam, marks, sides, still = false) {
    wipe();
    const at = (k) => placeIn(cam, k);
    const near = nearOf(cam); // dots grow less than the picture does
    for (const [x, z, from] of gas) if (t > from) dot(W / 2 + (x - cam.x) * cam.scale, VIEW / 2 + (z - cam.z) * cam.scale, 0.8 * near ** 0.7, INK.gas, 0.72 * clamp((t - from) / 0.6));
    const reach = RULE.reach * cam.scale;
    for (const f of push) {
      if (t < f.from || t > f.till + 0.7) continue;
      const own = inChain.has(f.place);
      const [x, y] = at(f.place);
      const u = clamp((t - f.from) / (f.till - f.from));
      ring(x, y, reach * u, own ? 1.3 * near : 0.9 * near ** 0.6, INK.front, (own ? 1 : 0.55) * clamp((f.till + 0.7 - t) / 0.7), own ? 72 : 48);
    }
    // The chain's lines grow from the cause to what it sets off, their dots bigger the nearer they are to it.
    marks.slice(1).forEach((k, n) => {
      const [why, to] = [lines[marks[n]], lines[k]];
      if (why.place === to.place) return;
      const from = why.what === 'BLAST' ? secondOf(why.at) : bornAt[why.place];
      const [a, b] = [at(why.place), at(to.place)];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const count = Math.max(4, Math.round(long / (5.2 * near)));
      const u = still ? 1 : clamp((t - from) / Math.max(0.05, bornAt[to.place] - from));
      for (let i = 1; i < count && i / count <= u; i += 1) dot(a[0] + ((b[0] - a[0]) * i) / count, a[1] + ((b[1] - a[1]) * i) / count, (0.7 + (1.1 * i) / count) * near, INK.chain, 0.95);
    });
    for (let k = 0; k < suns.length; k += 1) {
      if (t < bornAt[k] || t < diesAt[k]) continue;
      dot(...at(k), 1.7 * near, INK.dead, 0.75);
    }
    for (let k = 0; k < suns.length; k += 1) {
      if (t < bornAt[k] || t >= diesAt[k]) continue;
      const mass = book.mass[k] / 1000;
      const old = diesAt[k] < Infinity ? clamp((t - reddens[k]) / Math.max(0.05, diesAt[k] - reddens[k])) * (mass < 8 ? 1 : 0.4) : 0;
      const fresh = clamp(1 - (t - bornAt[k]) / 0.55);
      const size = sizeOf(mass) * near * (1 + 1.2 * old);
      if (fresh > 0) dot(...at(k), size * (1 + 1.6 * fresh), mixed(hueOf(mass), INK.blast, 0.35), 0.5);
      if (mass >= 8) glow(...at(k), size * 3.4, hueOf(mass), 0.6);
      dot(...at(k), size, mixed(hueOf(mass), [255, 48, 24], old), 1);
    }
    for (const s of shells) {
      const u = (t - s.at) / 1.5;
      if (u >= 0 && u < 1) ring(...at(s.place), (5 + 21 * ease(u ** 0.6)) * near, 1.5, INK.shell, 1 - u ** 2);
    }
    for (const b of blasts) {
      const since = t - b.at;
      if (since < 0 || since > RING + 0.6) continue;
      const [x, y] = at(b.place);
      glow(x, y, (46 + 60 * clamp(since / 0.3)) * near ** 0.8, INK.blast, clamp(1.15 - since / 0.9));
      ring(x, y, reach * clamp(since / RING), 2.6 * near ** 0.5, INK.blast, 0.95 * clamp((RING + 0.6 - since) / 0.6));
    }
    // The chain's suns: a gold ring round each from its birth, and its minute beside it while the picture is near.
    const births = birthsOf(marks, cam).map((l) => ({ ...l, shown: t >= bornAt[l.place] }));
    for (const l of births) if (l.shown) ring(l.x, l.y, (sizeOf(book.mass[l.place] / 1000) + 4.5) * near, 1.1 * near ** 0.7, INK.chain, 1, 18);
    const show = still ? 1 : clamp((cam.scale / AFAR.scale - 1.8) / 1.2);
    if (show > 0) labels(births, near, show, sides);
    if (still) return;
    for (let k = VIEW * W * 3; k < canvas.length; k += 1) canvas[k] = INK.strip[k % 3];
    const step = t >= played ? book.until : read(t, 0, 1);
    const alight = suns.reduce((n, _, k) => n + (t >= bornAt[k] && t < diesAt[k] ? 1 : 0), 0);
    const gone = blasts.filter((b) => t >= b.at);
    const said = [['MINUTE', minuteOf(step).toFixed(1), 34], ['SUNS ALIGHT', String(alight), 330], ['BLASTS', String(gone.length), 712]];
    for (const [name, number, x] of said) {
      words(name, x, VIEW + 14, 4, INK.word);
      words(number, x, VIEW + 54, 7, INK.number);
    }
  }
  /** Which side of its sun each minute stands, clear of the others, the lines and the edges: settled once for the whole chain, born or not, so none jumps about. */
  function sidesOf(list, near) {
    const taken = list.map((l) => [l.x - 9 * near, l.y - 9 * near, l.x + 9 * near, l.y + 9 * near]);
    list.slice(1).forEach((l, n) => {
      for (let i = 1; i < 40; i += 1) {
        const [x, y] = [list[n].x + ((l.x - list[n].x) * i) / 40, list[n].y + ((l.y - list[n].y) * i) / 40];
        taken.push([x - 4, y - 4, x + 4, y + 4]);
      }
    });
    return list.map((l) => {
      let best = null;
      for (const side of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const box = boxOf(l, side, near);
        const hits = taken.reduce((n, b) => n + Math.max(0, Math.min(b[2], box[2]) - Math.max(b[0], box[0])) * Math.max(0, Math.min(b[3], box[3]) - Math.max(b[1], box[1])), 0) + (box[0] < 0 || box[1] < 0 || box[2] > W || box[3] > VIEW ? 1e6 : 0);
        if (best === null || hits < best.hits) best = { hits, side, box };
      }
      taken.push(best.box);
      return best.side;
    });
  }
  function boxOf(l, [dx, dy], near) {
    const [w, h, gap] = [wide(l.text, 5), 35, 11 * near];
    const x = l.x + (dx > 0 ? gap : dx < 0 ? -gap - w : -w / 2);
    const y = l.y + (dy > 0 ? gap : dy < 0 ? -gap - h : -h / 2);
    return [x - 5, y - 5, x + w + 5, y + h + 5];
  }
  function labels(list, near, a, sides) {
    list.forEach((l, n) => {
      if (!l.shown) return;
      const box = boxOf(l, sides[n], near);
      for (let j = Math.max(0, Math.floor(box[1])); j < Math.min(VIEW, box[3]); j += 1) for (let i = Math.max(0, Math.floor(box[0])); i < Math.min(W, box[2]); i += 1) for (let c = 0; c < 3; c += 1) canvas[(j * W + i) * 3 + c] += (INK.back[c] - canvas[(j * W + i) * 3 + c]) * 0.72 * a;
      words(l.text, box[0] + 5, box[1] + 5, 5, INK.chain, a, VIEW);
    });
  }
  /** A chain's births as they stand in a camera's picture, and each one's minute. */
  const birthsOf = (chain, cam) => chain.filter((k) => lines[k].what === 'BORN').map((k) => {
    const [x, y] = placeIn(cam, lines[k].place);
    return { x, y, place: lines[k].place, text: minuteOf(lines[k].at).toFixed(1) };
  });

  const round = (chain, room) => {
    const at = chain.map((k) => suns[lines[k].place]);
    const [x0, x1, z0, z1] = [Math.min(...at.map((s) => s.x)), Math.max(...at.map((s) => s.x)), Math.min(...at.map((s) => s.z)), Math.max(...at.map((s) => s.z))];
    return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, scale: Math.min(W / (x1 - x0 + room * 2), VIEW / (z1 - z0 + room * 2)) };
  };
  const NEAR = round(followed, RULE.reach * 0.75);
  /** The camera: from afar, near for the chain, afar again. */
  const camAt = (t) => {
    const u = ease((t - chainFrom - 0.9) / 2.2) * (1 - ease((t - chainTill - 1.6) / 2.6));
    const scale = AFAR.scale * (NEAR.scale / AFAR.scale) ** u;
    // The middle moves with the size, so the chain stays in the picture all the way in.
    const w = (1 / scale - 1 / AFAR.scale) / (1 / NEAR.scale - 1 / AFAR.scale);
    return { x: AFAR.x + (NEAR.x - AFAR.x) * w, z: AFAR.z + (NEAR.z - AFAR.z) * w, scale };
  };
  const top = longest(lines, false);
  const topCam = round(top, 110);
  const [sides, topSides] = [[followed, NEAR], [top, topCam]].map(([chain, cam]) => sidesOf(birthsOf(chain, cam), nearOf(cam)));
  return {
    book, followed, top, total, waited,
    frame: (t) => draw(t, camAt(t), followed, sides),
    still: () => draw(bornAt[lines[top[top.length - 1]].place] + 0.6, topCam, top, topSides, true),
  };
}
/** How much bigger dots are drawn than from afar. */
const nearOf = (cam) => Math.sqrt(cam.scale / AFAR.scale);
const AFAR = { x: 0, z: 0, scale: VIEW / (2 * 1.22 * RADIUS[kind]) };

async function write(lives, out) {
  const film = filmOf(lives);
  const file = path.join(out, `book-${lives}.mp4`);
  const run = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = once(run, 'close');
  const frames = Math.round(film.total * FPS);
  for (let n = 0; n < frames; n += 1) {
    film.frame(n / FPS);
    if (!run.stdin.write(bytes())) await once(run.stdin, 'drain');
  }
  run.stdin.end();
  const [code] = await closed;
  if (code !== 0) throw new Error(`ffmpeg ended with ${code}`);
  film.still();
  await sharp(bytes(), { raw: { width: W, height: H, channels: 3 } }).extract({ left: 0, top: 0, width: W, height: VIEW }).png().toFile(path.join(out, `chain-${lives}.png`));
  const many = (what) => film.book.lines.filter((l) => l.what === what).length;
  console.log(`${file}: ${film.total.toFixed(1)} s, ${(fs.statSync(file).size / 1048576).toFixed(1)} MB; ${many('BLAST')} blasts, ${many('SHELL')} shells, ${many('FRONT')} fronts; ${film.waited} births shown a moment late, when their blast's ring reaches them`);
  console.log(`  followed: ${tell(film.book, film.followed)}`);
  console.log(`  the longest of all (the still): ${tell(film.book, film.top)}`);
}

(async () => {
  const out = path.resolve((process.argv.find((a) => a.startsWith('--out=')) || `--out=${path.join(ROOT, 'docs', 'lanes', 'omega-book')}`).slice(6));
  fs.mkdirSync(out, { recursive: true });
  const asked = process.argv.slice(2).filter((a) => a === 'true' || a === 'root');
  for (const lives of asked.length > 0 ? asked : ['true', 'root']) await write(lives, out);
})();
