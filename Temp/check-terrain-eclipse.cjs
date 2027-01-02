// A TRUE ECLIPSE (terrain/eclipse.ts, eclipses.ts): its claims, and the same with a fault planted for each (each must turn its own claim red).
//   node Temp/check-terrain-eclipse.cjs [--claims]
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { makeLoader, ROOT, TERRAIN } = require('./terrain-bake2/loader.cjs');
const SF = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus'), FILES = { 'eclipse.ts': path.join(TERRAIN, 'eclipse.ts'), 'eclipses.ts': path.join(SF, 'eclipses.ts') }, unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
function claims(plant = null) {
  const over = {}; if (plant !== null) { const [file, from, to] = plant, t = fs.readFileSync(FILES[file], 'utf8').replace(/\r\n/g, '\n'); if (t.split(from).length !== 2) throw new Error(`plant not found once: ${from.slice(0, 60)}`); const at = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'eclipse-')), file); fs.writeFileSync(at, t.replace(from, () => to)); over[FILES[file]] = at; }
  const get = makeLoader(over), E = get(FILES['eclipse.ts']), red = [], said = [], claim = (name, ok, text) => { if (!ok) red.push(name); said.push(`${ok ? 'holds' : 'RED  '} ${name}: ${text}`); };
  // 1. THE SHARE: of discs by plain counting of points, the sum's worst miss.
  let worst = 0; for (const b of [0.3, 0.9, 1, 1.4]) for (let c = 0; c <= 2.6; c += 0.13) { let inside = 0, all = 0; for (let x = -0.995; x < 1; x += 0.01) for (let y = -0.995; y < 1; y += 0.01) { if (x * x + y * y > 1) continue; all += 1; if ((x - c) ** 2 + y * y >= b * b) inside += 1; } worst = Math.max(worst, Math.abs(inside / all - E.leaves(1, b, c))); }
  claim('SHARE', worst < 0.006, `at most ${worst.toFixed(4)} off what is counted`);
  // 2. IN LINE ONLY: whole where the three stand in one line, nothing where the moon is well aside or behind the world or behind the sun.
  const sun = { x: 700, y: 0, z: 0, r: 3, share: 1 }, moon = (x, y, z = 0, r = 0.285) => ({ x, y, z, r }), left = (b, at = [1, 0, 0], s = sun) => E.leftAt([{ ...s, before: b }], ...at);
  claim('IN LINE', left([moon(62, 0)]) === 0 && left([moon(62, 3)]) === 1 && left([moon(-62, 0)]) === 1 && left([moon(900, 0, 0, 2)]) === 1, `in line ${left([moon(62, 0)])}, aside ${left([moon(62, 3)])}, behind one ${left([moon(-62, 0)])}, behind the sun ${left([moon(900, 0, 0, 2)])}`);
  // 3. A RING: a moon too far off to cover it leaves a ring, never nothing.
  const ring = left([moon(62, 0, 0, 0.2)]); claim('RING', ring > 0.3 && ring < 0.5, `${ring.toFixed(2)} of it left round a small moon`);
  // 4. A SPOT: from one place on the world to the next the share goes evenly, whole in the middle, with a soft edge, and the far side of the world has lost nothing.
  const over1 = Array.from({ length: 200 }, (_, n) => { const a = (n / 200) * 1.2; return left([moon(62, 0)], [Math.cos(a), Math.sin(a), 0]); }), jump = Math.max(...over1.slice(1).map((v, n) => Math.abs(v - over1[n])));
  claim('SPOT', over1[0] === 0 && over1[199] === 1 && jump < 0.05 && over1.every((v, n) => n === 0 || v >= over1[n - 1] - 1e-9), `from 0 to 1 in steps of at most ${jump.toFixed(3)}`);
  // 5. WHO MAY: `falls` leaves out only what throws no shadow there: every place of the world has the same share with it and without.
  let differ = 0, kept = 0, tried = 0; for (let n = 0; n < 4000; n += 1) { const r = (k) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, b = moon(40 + 40 * r(1), (r(2) - 0.5) * 8, (r(3) - 0.5) * 8, 0.1 + 0.4 * r(4)), s = [{ ...sun, before: [b] }], f = E.falls(s); tried += 1; if (f !== undefined) { kept += 1; continue; } for (let m = 0; m < 6; m += 1) { const at = unit([r(5 + m) + 0.05, r(15 + m) * 2 - 1, r(25 + m) * 2 - 1]); if (E.leftAt(s, ...at) < 1) differ += 1; } }
  claim('WHO MAY', differ === 0 && kept > 100 && kept < tried * 0.9, `${differ} places lost a shadow; ${kept} of ${tried} moons kept`);
  // 6. NIGHT is as dark as it was: on the night side nothing is taken, and no day is there to lose.
  const night = left([moon(62, 0)], [-1, 0, 0]); claim('NIGHT', night === 1 && E.LEFT.day === 0, `left ${night}, day ${E.LEFT.day}`);
  // 7. TWO SUNS: one hidden leaves the other's day.
  const pair = E.leftAt([{ ...sun, before: [moon(62, 0)] }, { x: 500, y: 300, z: 0, r: 3, share: 1, before: [moon(62, 0)] }], 1, 0, 0); claim('TWO SUNS', pair > 0.3 && pair < 0.7, `${pair.toFixed(2)} of the day left`);
  // 8. THE EYE: a day whole is shown whole; less light is never shown brighter; the darkest noon can still be seen; from space the same spot is black.
  let falls = true; for (let a = 1; a > 1e-5; a *= 0.9) if (E.shownAt(a * 0.9, a * 0.9) > E.shownAt(a, a)) falls = false;
  const noon = E.shownAt(6e-5, 6e-5), spot = E.shownAt(6e-5, 1); claim('EYE', E.shownAt(1, 1) === 1 && falls && noon > 0.2 && noon < 0.45 && spot < 0.03, `the darkest noon ${noon.toFixed(2)}, the spot from space ${spot.toFixed(3)}`);
  // 9. TOO QUICK TO SEE: a shadow gone in a tenth of a second is none; one of minutes is whole.
  claim('QUICK', E.followed(0.1) === 0 && E.followed(120) === 1 && E.falls([{ ...sun, before: [{ ...moon(62, 0), seen: 0 }] }]) === undefined, `a tenth of a second ${E.followed(0.1)}, two minutes ${E.followed(120)}`);
  // 10. A PICTURE: the ground below goes dark and never brighter; the sky overhead dark, low down lighter than overhead and redder than it was; a picture far from any shadow is as it was to the cell.
  const W = 160, H = 90, day = (() => { const px = new Uint32Array(W * H); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) px[y * W + x] = y < 60 ? 0xffe0b080 : 0xff4a8a50; return px; })();
  const flat = (b, skyIn = 0.9) => { const px = day.slice(), k = 0.5, e = E.falls([{ ...sun, x: 700 * 0.6, y: 700 * 0.8, before: [b] }]); if (e !== undefined) E.shade(px, e, { cam: [1.006, 0, 0, 0, 0, 1, -1, 0, 0, 0, 1, 0], k, cx: W / 2, cy: 60, r: H / 2, width: W, height: H, x0: 0, y0: 0, x1: W - 1, y1: H - 1, thick: 0.5, airTop: 0.03, skyIn, skyline: () => 60, dusk: 0xff4070e0, white: 0xffffffff, inks: [0xffffffff], behind: null }); return px; };
  const toward = unit([700 * 0.6 - 1, 700 * 0.8, 0]), dark = flat({ x: 1 + toward[0] * 62, y: toward[1] * 62, z: 0, r: 0.273 }), broad = flat({ x: 1 + toward[0] * 62, y: toward[1] * 62, z: 0, r: 0.29 }), none = flat({ x: 1 + toward[0] * 62, y: toward[1] * 62, z: -1, r: 0.29 }), at = (px, x, y) => { const c = px[y * W + x]; return [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]; }, lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  const [up, low, ground, was] = [at(dark, 5, 2), at(dark, 5, 58), at(broad, 80, 88), at(day, 5, 58)];
  claim('PICTURE', lum(up) < 0.5 * lum(at(day, 5, 2)) && lum(ground) < 0.5 * lum(at(day, 80, 88)) && lum(low) > lum(up) * 1.3 && low[0] / (low[2] + 1) > 1.5 * (was[0] / (was[2] + 1)), `overhead ${up}, low ${low}, ground ${ground}`);
  claim('ELSEWHERE', none.every((c, n) => c === day[n]), `${none.filter((c, n) => c !== day[n]).length} cells changed while the shadow lies on another part of the world`);
  // 11. NEVER BACK: as the moon comes in from aside no part of the picture grows lighter again, till the face is whole hidden.
  const means = [4, 2, 1.4, 1, 0.8, 0.6, 0.45, 0.3, 0.2, 0.12, 0.06, 0.02, 0].map((aside) => { const px = flat({ x: 1 + toward[0] * 62, y: toward[1] * 62, z: aside * 0.53, r: 0.273 }); return [[0, 20], [60, 89]].map(([a, b]) => { let t = 0; for (let y = a; y < b; y += 1) for (let x = 0; x < W; x += 1) t += lum(at(px, x, y)); return t / ((b - a) * W); }); }), back = Math.max(...means.slice(1).flatMap((m, n) => m.map((v, c) => v - means[n][c])));
  claim('NEVER BACK', back < 1.5, `overhead ${means.map((m) => m[0].toFixed(0)).join(' ')}; the ground ${means.map((m) => m[1].toFixed(0)).join(' ')}`);
  return { red, said };
}
const PLANTS = [
  ['SHARE', 'eclipse.ts', '- 0.5 * Math.sqrt(', '- 0.3 * Math.sqrt('],
  ['IN LINE', 'eclipse.ts', 'if (near >= far || near <= b.r) continue;', 'if (near <= b.r) continue;'],
  ['RING', 'eclipse.ts', 'return b >= a ? 0 : 1 - (b / a) ** 2;', 'return 0;'],
  ['WHO MAY', 'eclipse.ts', 'return aside < 1.02 + edge;', 'return aside < 0.6 + edge;'],
  ['NIGHT', 'eclipse.ts', 'const up = smooth(-0.12, 0.06, mu)', 'const up = 1'],
  ['TWO SUNS', 'eclipse.ts', 'left += sun.before.length === 0 ? w : w * faceLeft(sun, x, y, z);', 'left += w * faceLeft(e[0], x, y, z);'],
  ['EYE', 'eclipse.ts', 'KEEPS = 0.12,', 'KEEPS = 0,'],
  ['QUICK', 'eclipse.ts', 'smooth(0.3, 2, seconds)', 'smooth(0.01, 2, seconds + 1)'],
  ['PICTURE', 'eclipse.ts', 'if (red > 0) out = mix(out, times(d.dusk, f), 0.8 * red);', ''],
  ['NEVER BACK', 'eclipse.ts', 'Math.min(left ** KEEPS, shownAt(left, eye))', 'Math.min(1, shownAt(left, eye))'],
  ['ELSEWHERE', 'eclipse.ts', 'if (c >= a + b) return 1;', 'if (c >= a + b) return 0.9;'],
];
const { red, said } = claims(); console.log(said.join('\n')); let bad = red.length;
if (!process.argv.includes('--claims')) for (const [name, ...plant] of PLANTS) { let got; try { got = claims(plant).red; } catch (e) { got = [`threw: ${e.message}`]; } const ok = got.includes(name); if (!ok) bad += 1; console.log(`${ok ? 'caught' : 'MISSED'} the plant for ${name} (red: ${got.join(', ') || 'none'})`); }
console.log(bad === 0 ? 'ALL HOLD, every plant caught' : `${bad} wrong`); process.exitCode = bad === 0 ? 0 : 1;
