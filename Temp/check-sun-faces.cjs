/**
 * SUNS UP CLOSE (app/lib/backdrops/starfieldplus/sun-face.ts), the faces by themselves, no galaxy:
 *   1. the same for everybody: at one moment one sun has one face, to the last cell, whether the pictures came 60, 25 or 11 a second, and whoever came when;
 *   2. paused is paused; and after a jump in time it is that time's face, rough at once and whole within two seconds;
 *   3. it moves: seconds on its cells are others, and the sun has turned;
 *   4. each thing has its cause: a small sun's cells are smaller than ours; spots, loops and ring only where gas boils, the more the younger; a heavy sun has none, is flattened, and is never a plain
 *      plate; no two suns are alike;
 *      a close partner draws a sun to a point, the nearer the more, and never one well inside its room; one of the strange ones has two colours, and only such a one;
 *   5. it grows out of the disc without a swap: where its face only begins to show, it is a plain disc of its colour from afar;
 *   6. its rim is darker than its middle, and it is one strong colour: a light sun red, ours golden, a heavy one blue.
 * Plants (FACE_PLANT=name, or --plants): each must fail at the claim named.   node Temp/check-sun-faces.cjs [--plants]
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { load } = require('./SPARKLE/kit.cjs');
const FILE = 'starfieldplus/sun-face.ts';
const PLANTS = {
  'by-the-picture-not-the-beat': ['1', FILE, 'rowOf(face, (key + 2) * beat, pairsFor(face, key + 2), side, skin.row, skin.c)', 'rowOf(face, clock + 2 * beat, pairsFor(face, key + 2), side, skin.row, skin.c)'],
  'boils-while-paused': ['2', FILE, 'const beat = clock / lasts;', 'const beat = clock / lasts + Math.random() * 0.2;'],
  'stays-rough': ['2', FILE, '(skin.fa[n] - skin.a[n]) * part', '(skin.a[n] - skin.a[n]) * part'],
  'a-painted-face': ['3', FILE, 'const beat = clock / lasts;', 'const beat = 3;', 'const turn = clock * face.spin', 'const turn = 0 * face.spin'],
  'one-size-of-cell': ['4', FILE, '0.125 * scale * (0.9', '0.125 * (0.9'],
  'old-as-young': ['4', FILE, '(1 - 0.82 * aged)', '1'],
  'heavy-plates': ['4', FILE, 'if (face.waves > 0) {', 'if (face.waves > 9) {', 'if (face.patches) {', 'if (face.ember && face.patches) {'],
  'never-drawn-out': ['4', FILE, 'const at = vx * tx + vy * ty;', 'const at = 0 * ty;'],
  'one-colour-strangers': ['4', FILE, '(other ? second : inks)', '(other ? inks : inks)'],
  'there-at-a-stroke': ['5', FILE, 'const shows = grown *', 'const shows = (grown, 1) *'],
  'a-flat-plate': ['6', FILE, 'const light = face.cell > 0 ? LIT : LIT_HOT;', 'const light = LIT.map(() => 9);'],
  'pale-suns': ['6', FILE, 'byHeat ? mix(seen, glowing(heat), grown)', 'byHeat ? seen'],
};
if (process.argv.includes('--plants')) {
  const left = Object.keys(PLANTS);
  const next = () => {
    const name = left.shift();
    if (name === undefined) return;
    const run = spawn(process.execPath, [__filename], { env: { ...process.env, FACE_PLANT: name } });
    let err = '';
    run.stderr.on('data', (d) => (err += d));
    run.on('close', (code) => {
      const said = (err.match(/AssertionError[^\n]*/) || [err.slice(-200)])[0];
      const caught = code !== 0 && said.includes(`: ${PLANTS[name][0]}: `);
      console.log(`${caught ? 'caught' : 'MISSED'}: ${name} (${said.slice(0, 170)})`);
      if (!caught) process.exitCode = 1;
      next();
    });
  };
  for (let k = 0; k < 2; k += 1) next();
  return;
}
const plant = process.env.FACE_PLANT;
const K = load(undefined, 'faces', plant ? PLANTS[plant].slice(1) : null, [], ['engine', 'starfieldplus/bloom', 'starfieldplus/sun-face']);
const F = K.at('starfieldplus/sun-face'), E = K.at('engine');
let claims = 0;
const ok = (cond, what) => { assert.ok(cond, what); claims += 1; };
const on = (part) => !plant || PLANTS[plant][0] === part;
const W = 200, R = 70;
const ways = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 0.94, uz: 0.34, fx: 0, fy: -0.34, fz: 0.94 };
const greys = Uint32Array.from({ length: F.TONES }, (_, n) => (0xff000000 | (n * 16 + 8) * 0x010101) >>> 0);
const draw = (face, clock, { r = R, still = false, inks = greys } = {}) => { const px = new Uint32Array(W * W); F.drawFace(px, W, W, W / 2, W / 2, r, 8, face, inks, clock, 1, [0.1, 1, 0.1], ways, 0, 0, still); return px; };
const apart = (a, b) => a.reduce((n, c, i) => n + (c === b[i] ? 0 : 1), 0) / a.reduce((n, c) => n + (c === 0 ? 0 : 1), 1);
const mean = (px, from, to, r = R) => { let [sum, n] = [0, 0]; for (let y = 0; y < W; y += 1) for (let x = 0; x < W; x += 1) { const d = Math.hypot(x + 0.5 - W / 2, y + 0.5 - W / 2) / r; if (d >= from && d < to) { sum += px[y * W + x] & 255; n += 1; } } return sum / n; };
/** Four others between, so that its kept skin is forgotten. */
const forget = () => { for (let k = 0; k < 6; k += 1) draw(F.faceOf(90_000 + k, 1, 0), 1, { still: true }); };
const ours = F.faceOf(77, 1, 0.1), heavy = F.faceOf(78, 7, 0.1);

if (on('1')) for (const face of [ours, heavy]) {
  const end = 220.4, seen = [60, 25, 11].map((fps, n) => {
    forget();
    let px;
    for (let k = Math.round((9 + 3 * n) * fps); k >= 0; k -= 1) px = draw(face, end - k / fps);
    return px;
  });
  ok(apart(seen[0], seen[1]) === 0 && apart(seen[0], seen[2]) === 0, `1: one moment, one face, at 60, 25 and 11 pictures a second (${seen.map((p) => apart(seen[0], p).toFixed(4))})`);
}
if (on('2')) {
  forget();
  for (let k = 0; k < 200; k += 1) draw(ours, 50 + k / 60);
  const at = 50 + 199 / 60, paused = draw(ours, at);
  ok([1, 2, 3, 4].every(() => apart(paused, draw(ours, at)) === 0), '2: paused, it stands');
  const jumped = draw(ours, 700.3);
  let last = jumped;
  for (let k = 0; k < 120; k += 1) last = draw(ours, 700.3);
  forget();
  let true_;
  for (let k = 400; k >= 0; k -= 1) true_ = draw(ours, 700.3 - k / 60);
  ok(apart(last, true_) < 0.002, `2: two seconds after a jump it is that moment's whole face, though time stands (${apart(last, true_).toFixed(4)})`);
  ok(apart(jumped, true_) < apart(paused, true_), '2: and in the very next picture already nearer to it than to what was');
}
if (on('3')) for (const [say, face] of [['ours', ours], ['a heavy one', heavy]]) {
  const px = [0, 4, 12].map((d) => { forget(); return draw(face, 300 + d, { still: true }); });
  ok(apart(px[0], px[1]) > 0.08 && apart(px[0], px[2]) > 0.2, `3: ${say} moves (${apart(px[0], px[1]).toFixed(2)} of it another after 4 s, ${apart(px[0], px[2]).toFixed(2)} after 12)`);
}
if (on('4')) {
  const many = (weight, old) => Array.from({ length: 200 }, (_, n) => F.faceOf(n * 7919 + 5, weight, old));
  const avg = (list, of) => list.reduce((s, f) => s + of(f), 0) / list.length;
  ok(avg(many(0.2, 0), (f) => f.cell) < 0.65 * avg(many(1, 0), (f) => f.cell), "4: a small sun's cells are smaller than ours");
  const spots = (weight, old) => avg(many(weight, old), (f) => F.pairsOf(f, 500).length);
  const [young, aged, big] = [spots(1, 0), spots(1, 1), spots(5, 0)];
  ok(young > 2 * aged && aged > 0 && big === 0, `4: spots go with boiling gas and with youth (${young.toFixed(1)} young, ${aged.toFixed(1)} old, ${big} on a heavy one)`);
  const lit = many(7, 0.1).slice(0, 12).map((f) => { forget(); return new Set(draw(f, 200, { still: true })).size - 1; });
  ok(Math.min(...lit) >= 7, `4: a heavy sun is never a plain plate (${Math.min(...lit)} tones at least)`);
  ok(many(7, 0.1).some((f) => f.flat > 0.8) && many(7, 0.1).some((f) => f.thrown) && many(7, 0.1).some((f) => f.patches) && !many(1, 0).some((f) => f.flat > 0 || f.thrown || f.patches), '4: and what flattens, rings or patches it is its own, never ours');
  ok(F.pulledBy(1, 1, 0.8, 30) === 0 && F.pulledBy(1, 1, 0.8, 2.4) > 0.9 && F.pulledBy(1, 1, 0.8, 3.4) < F.pulledBy(1, 1, 0.8, 2.9), '4: a partner pulls as far as the sun fills its room');
  const out = new Uint32Array(W * W);
  forget();
  F.drawFace(out, W, W, W / 2, W / 2, R, 8, ours, greys, 90, 1, [0.1, 1, 0.1], ways, 0, 0.9, true);
  const edge = (px, sx) => { let n = 0; while (n < W / 2 - 1 && px[(W / 2) * W + W / 2 + sx * n] !== 0) n += 1; return n; };
  ok(edge(out, 1) > 1.25 * R && edge(out, -1) < 1.06 * R, `4: it is drawn to a point toward its partner, and round on the other side (${edge(out, 1)}, ${edge(out, -1)} of ${R})`);
  for (let n = 0; n < 6; n += 1) { const f = F.faceOf(n * 7919 + 5, 1, 0.1, false, true); forget(); const reds = F.secondInks(f, E.pixel(40, 220, 90), 0xff000000), px = new Uint32Array(W * W); F.drawFace(px, W, W, W / 2, W / 2, R, 8, f, greys, 90, 1, [0.1, 1, 0.1], ways, 0, 0, true, reds); const two = px.reduce((c, v) => c + (v !== 0 && (v & 255) !== ((v >>> 8) & 255) ? 1 : 0), 0) / px.reduce((c, v) => c + (v === 0 ? 0 : 1), 0); ok(two > 0.08 && two < 0.75, `4: a strange one has two colours (${two.toFixed(2)})`); }
  ok(F.secondInks(ours, 1, 0) === null, '4: and ours has one');
  const pics = [0.2, 1, 1, 7, 7].map((w, n) => { forget(); return draw(F.faceOf(n * 104729 + 3, w, 0.2), 200, { still: true }); });
  for (let a = 0; a < pics.length; a += 1) for (let b = 0; b < a; b += 1) ok(apart(pics[a], pics[b]) > 0.25, `4: no two are alike (${a} and ${b}: ${apart(pics[a], pics[b]).toFixed(2)})`);
}
if (on('5')) {
  const seen = E.pixel(255, 214, 170);
  ok(F.grownAt(4, 8) === 0 && F.ownColour(seen, 0.32, true, 0) === seen, '5: small, it has the colour it has from afar');
  let last = null, most = 0;
  for (let r = 4; r < 40; r *= 1.06) { const face = (forget(), draw(ours, 90, { r, still: true })), now = mean(face, 0, 0.6, r); if (last !== null) most = Math.max(most, Math.abs(now / last - 1)); last = now; }
  const small = (forget(), draw(ours, 90, { r: 4.5, still: true }));
  ok(new Set(Array.from(small).filter((c, i) => c !== 0 && Math.hypot((i % W) + 0.5 - W / 2, Math.floor(i / W) + 0.5 - W / 2) < 1.6)).size === 1, '5: and no face yet');
  ok(most < 0.08, `5: from there its light never jumps as you come nearer (${most.toFixed(3)} at most for a sixteenth nearer)`);
}
if (on('6')) {
  for (const [say, f] of [['ours', ours], ['a heavy one', F.faceOf(79, 7, 0.1)]]) { forget(); const px = draw(f, 120, { still: true }); ok(mean(px, 0.88, 0.97) < 0.86 * mean(px, 0, 0.5), `6: ${say}: its rim is darker (${mean(px, 0.88, 0.97).toFixed(0)} against ${mean(px, 0, 0.5).toFixed(0)})`); }
  const rgb = (heat) => { const c = F.ownColour(E.pixel(255, 230, 210), heat, true, 1); return [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]; };
  const [cool, gold, hot] = [0.05, 0.32, 0.95].map(rgb);
  ok(cool[0] > 200 && cool[1] < 80 && gold[0] > 240 && gold[1] > 170 && gold[2] < 70 && hot[2] > 240 && hot[0] < 90, `6: strong colours by heat (${cool} / ${gold} / ${hot})`);
}
console.log(`SUNS UP CLOSE: ${claims} claims held`);
