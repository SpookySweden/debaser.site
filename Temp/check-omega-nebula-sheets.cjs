/*
 * WHOLE SHEETS GONE OVER BY THEIR KERNEL (starfieldplus/nebula/sheets.ts), beside what `kept.ts` works out cell by cell itself; and the grains (`air.ts`), beside their plain sums:
 *   1 one sheet let into another (`crossOver`): by all rows and by some, from any first one, in any part of the screen, widths of every kind, over any page, by any much: the same cells to the last one
 *   2 the sheet over the picture (`putSheet`): the same      3 both, of sheets that live in the kernel's memory (`sheetIn`), of others, and of one of each; none is lost when the size is another
 *   4 grains and wisps: the same cells, and as many, wherever you are and look      5 switched off, or with no WebAssembly, it is all worked out cell by cell
 * Run: node Temp/check-omega-nebula-sheets.cjs [--plants] (each planted fault must be caught)
 */
'use strict';
const assert = require('node:assert/strict'), { execFile } = require('node:child_process'), { loader, ROOT } = require('./nebula-body/world.cjs');
const SHEETS = 'nebula/sheets.ts', AIR = 'nebula/air.ts', KEPT = 'nebula/kept.ts';
const PLANTS = {
  silent: [SHEETS, 'Uint8Array.from(atob(SHEETS_WASM)', 'Uint8Array.from(atob(SHEETS_WASM.slice(4))'],
  untold: [SHEETS, 'r.told = true;', 'r.told = true; new Uint8Array(r.buffer, k.bayer(), 16)[7] += 90;'],
  faint: [SHEETS, 'i0, i1, page, faint);', 'i0, i1, page, faint + 1);'],
  rows: [KEPT, 'crossedByKernel(sheet, other, w, t, from,', 'crossedByKernel(sheet, other, w, t, first,'],
  pieces: [SHEETS, 'if (k.any(at.byteOffset + from * 4, long) === 0)', 'if (k.any(at.byteOffset, long) === 0)'],
  guest: [SHEETS, '  if (a !== sheet) rows(sheet, a);\n', ''],
  lives: [SHEETS, 'sheet.buffer === r.buffer && sheet.length', 'sheet.length'],
  block: [AIR, 'const SIDE = 80;', 'const SIDE = 60;'],
  past: [AIR, 'spread * sides[q + 3]', '0.3 * spread * sides[q + 3]'],
  full: [AIR, 'over - (over >>> 8)', 'over'],
  airless: [AIR, 'if (it.of !== airs) litBy(', 'if (it.of < 0) litBy('],
  few: [AIR, 'it.asked < GRAINS.dots && it.made < wanted', 'it.asked < 20 && it.made < wanted'],
  minds: [AIR, '    else near.at.fill(0);\n', ''],
};
if (process.argv.includes('--plants')) {
  // (Two at a time.)
  const names = Object.keys(PLANTS);
  let [missed, out] = [0, names.length];
  const next = () => {
    const name = names.shift();
    if (name === undefined) return;
    execFile(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }, (error, said) => { const red = error !== null && /^RED/m.test(said); if (!red) missed += 1; console.log(`${red ? 'caught' : 'MISSED'} ${name}: ${(said.match(/^RED.*/m) ?? [''])[0].slice(0, 150)}`); out -= 1; if (out === 0) process.exit(missed ? 1 : 0); next(); });
  };
  for (let k = 0; k < 2; k += 1) next();
} else {
const at = process.argv.indexOf('--plant'), L = loader(ROOT, at < 0 ? [] : [PLANTS[process.argv[at + 1]]]), of = (n) => L.of(`starfieldplus/nebula/${n}.ts`), K = of('kept'), S = of('sheets'), A = of('air');
let seed = 91;
const luck = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296, between = (a, b) => a + luck() * (b - a), whole = (a, b) => Math.floor(between(a, b + 1)), pick = (...l) => l[Math.floor(luck() * l.length)];
function test(name, f) { try { console.log(`ok   ${name}: ${f()}`); } catch (e) { console.log(`RED  ${name}: ${e.message.split('\n')[0]}`); process.exitCode = 1; } }
const same = (a, b, what) => { let n = 0; for (let k = 0; k < a.length; k += 1) if (a[k] !== b[k]) n += 1; assert.equal(n, 0, `${what}: ${n} cells differ`); };
const MARKS = [0, 0, 0x01000000, 0x02000000, 0x03000000], PAGE = 0x050703;
/** An ink: nothing, one at an end of what there is, one hardly brighter than the page, or any. */
const ink = (page) => { const q = luck(); return q < 0.25 ? 0 : q < 0.3 ? 0xffffff : q < 0.35 ? pick(0xff, 0xff00, 0xff0000, 1, page) : q < 0.6 ? [0, 8, 16].reduce((v, s) => v | (Math.min(255, ((page >> s) & 255) + whole(0, 14)) << s), 0) : Math.floor(luck() * 0x1000000); };
/** A sheet: patches of any inks and marks, empty between (or nowhere), a mark now and then on a cell with no ink. */
function sheetOf(w, h, page, bare = pick(0, 0.3, 0.7, 1)) {
  const s = new Int32Array(w * h), long = pick(3, 40, 3000);
  for (let o = 0; o < s.length;) { const end = Math.min(s.length, o + whole(1, long)); if (luck() < bare) o = end; else for (; o < end; o += 1) s[o] = ink(page) | pick(...MARKS); }
  return s;
}
const like = (s, page) => Int32Array.from(s, (v) => { const q = luck(); return q < 0.4 ? v : q < 0.6 ? (v & 0xffffff) | pick(...MARKS) : ink(page) | pick(...MARKS); });
const by = (kernel, f) => { S.SHEETS.kernel = kernel; S.SHEETS.last = ''; try { f(); return S.SHEETS.last; } finally { S.SHEETS.kernel = true; } };
const SIZES = [[301, 163], [600, 323], [64, 40], [7, 5], [3, 9], [1, 1], [130, 77], [258, 30]];
/** Sheets as they may come: of the page's own, or living in the kernel's memory. */
const placed = (s, n, lives) => { const to = lives ? S.sheetIn(n, s.length) : new Int32Array(s.length); to.set(s); return to; };

function crosses(name, times, homes) {
  test(name, () => {
    let changed = 0;
    for (let n = 0; n < times; n += 1) {
      const [w, h] = SIZES[n % SIZES.length], page = pick(PAGE, PAGE, 0, 0xffffff, 0x2a1a18), a = sheetOf(w, h, page), b = luck() < 0.5 ? like(a, page) : sheetOf(w, h, page);
      const every = pick(1, 2, 3, 4, 16), first = whole(0, every - 1), [i, i_] = [whole(0, w), whole(0, w)].sort((p, q) => p - q), [j, j_] = [whole(0, h), whole(0, h)].sort((p, q) => p - q), box = pick(undefined, [0, w, 0, h], [i, i_, j, j_], [i, i_, j, j_]), much = pick(luck(), luck(), luck(), 1, 0.002, 0.998, 0, 1.5, -1), home = homes();
      const [plain, mine, other] = [a.slice(), placed(a, 0, home[0]), placed(b, whole(1, 8), home[1])], call = (to, from) => K.crossOver(to, from, w, h, much, first, every, page | pick(0, 0xff000000), box);
      const was = by(false, () => call(plain, b)), is = by(true, () => call(mine, other));
      if (Math.round(Math.min(1, much) * 256) > 0) assert.deepEqual([was, is], ['cells', 'kernel'], 'not done the one way and the other');
      const said = `sheet ${n} (${w} x ${h}, every ${every} from ${first}, ${box ?? 'all'}, ${much.toFixed(3)})`;
      same(plain, mine, said);
      same(b, other, `${said}, the other one`);
      if (plain.some((v, k) => v !== a[k])) changed += 1;
    }
    assert.ok(changed > times / 3, `only ${changed} were changed at all`);
    return `${times} sheets, ${changed} of them changed`;
  });
}
function puts(name, times, homes) {
  test(name, () => {
    let changed = 0;
    for (let n = 0; n < times; n += 1) {
      const [w, h] = SIZES[n % SIZES.length], s = sheetOf(w, h, PAGE), back = Uint32Array.from({ length: w * h }, () => (luck() < 0.5 ? pick(0, 0, 0xff000000) : (pick(0xff000000, 0xff000000, 0) | ink(PAGE)) >>> 0)), [plain, mine] = [back.slice(), back.slice()], sheet = placed(s, 0, homes()[0]);
      assert.deepEqual([by(false, () => K.putSheet(plain, s)), by(true, () => K.putSheet(mine, sheet))], ['cells', 'kernel'], 'not done the one way and the other');
      same(plain, mine, `picture ${n} (${w} x ${h})`);
      same(s, sheet, `picture ${n}, its sheet`);
      if (plain.some((v, k) => v !== back[k])) changed += 1;
    }
    assert.ok(changed > times / 3, `only ${changed} were changed at all`);
    return `${times} pictures, ${changed} of them changed`;
  });
}
crosses('1 one sheet let into another', 600, () => [false, false]);
puts('2 the sheet over the picture', 250, () => [false]);
crosses('3 sheets that live there, and others', 600, () => [luck() < 0.7, luck() < 0.7]);
puts('3 ...over the picture', 250, () => [luck() < 0.7]);
test('3 none is lost', () => {
  const one = S.sheetIn(0, 5000).fill(7), two = S.sheetIn(3, 5000).fill(9);
  assert.ok(S.sheetIn(0, 5000) === one && one.buffer === two.buffer && one.length === 5000, 'another one the second time');
  assert.ok(S.sheetIn(40, 5000).length === 5000 && S.sheetIn(40, 5000) === S.sheetIn(40, 5000) && S.sheetIn(40, 5000).buffer !== one.buffer, 'more than live there');
  S.sheetIn(0, 700).fill(1);
  assert.ok(one.length === 5000 && one.every((v) => v === 7) && two.every((v) => v === 9), 'gone when the size was another');
  assert.ok(S.sheetIn(0, 5000) !== one && S.sheetIn(0, 5000).every((v) => v === 0), 'a new one is not empty');
  return 'as they were';
});

const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const airOf = (n, k) => ({ n, cells: Uint16Array.from({ length: n ** 3 * 5 }, (_, o) => (luck() < 0.1 ? 0 : (0.5 + 0.5 * Math.sin(o * 0.0031 * k + (o % 5))) * 65535)), by: Float32Array.from([4e-5, 3e-5, 2e-5, 3e-5, 1.2e-5], (v) => v * k), lamps: [] });
const smooth = (a, b, x) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
const hash = (a, b, c, k) => { let q = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647) + Math.imul(k, 1274126177)) | 0; q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
/** What hangs in a cube, all of it at once, as it was till 2026-12-25. */
function hangsIn(air, a, b, d) {
  const { n, cells, by } = air, HAS = 5, [wide, share, wisps, most_] = [0.03, 0.4, 0.4, 130];
  if (hash(a, b, d, 1) > share) return null;
  const x = (a + hash(a, b, d, 2)) * wide;
  const y = (b + hash(a, b, d, 3)) * wide;
  const z = (d + hash(a, b, d, 4)) * wide;
  const gx = Math.round(((x + 1) * (n - 1)) / 2);
  const gy = Math.round(((y + 1) * (n - 1)) / 2);
  const gz = Math.round(((z + 1) * (n - 1)) / 2);
  if (gx < 0 || gy < 0 || gz < 0 || gx >= n || gy >= n || gz >= n) return null;
  const o = ((gz * n + gy) * n + gx) * HAS;
  const r = cells[o] * by[0];
  const g = cells[o + 1] * by[1];
  const bl = cells[o + 2] * by[2];
  const top = Math.max(r, g, bl);
  if (top * 0.0035 < 0.0006) return null;
  const most = (26 + 130 * Math.min(1, Math.sqrt(top * 0.0035) * 3.2)) / top;
  const all = { x, y, z, r: r * most, g: g * most, b: bl * most, most: top * most, dust: cells[o + 3] * by[3], own: hash(a, b, d, 6) };
  if (hash(a, b, d, 5) >= wisps) return { ...all, dots: null, wide: 0 };
  // (A wisp: a streamer of thin gas, dense along its middle and thinning to nothing on every side: dots, no line.)
  let [vx, vy, vz] = [hash(a, b, d, 7) - 0.5, hash(a, b, d, 8) - 0.5, hash(a, b, d, 9) - 0.5];
  const unit = 1 / Math.sqrt(vx * vx + vy * vy + vz * vz + 1e-9);
  [vx, vy, vz] = [vx * unit, vy * unit, vz * unit];
  const flat = 1 / Math.sqrt(vx * vx + vy * vy + 0.09);
  const [mx, my, mz] = [vy * flat, -vx * flat, 0.3 * flat];
  const [long, broad, bow] = [0.03 + 0.05 * hash(a, b, d, 10), 0.0022 + 0.004 * hash(a, b, d, 14), hash(a, b, d, 11) - 0.5];
  const dots = [];
  for (let q = 0; q < most_; q += 1) {
    const e = hash(a + q, b, d, 15) - 0.5;
    if (hash(a + q, b, d, 12) > (1 - 4 * e * e) * 0.95) continue;
    const r1 = (hash(a, b + q, d, 16) + hash(a, b, d + q, 17) - 1) * broad * 1.6 + (e * e - 0.08) * 1.6 * bow * long;
    const r2 = (hash(a + q, b, d + q, 19) + hash(a, b + q, d + q, 20) - 1) * broad * 1.6;
    dots.push(vx * e * long + mx * r1 + (my * vz - mz * vy) * r2, vy * e * long + my * r1 + (mz * vx - mx * vz) * r2, vz * e * long + mz * r1 + (mx * vy - my * vx) * r2);
  }
  return { ...all, dots: Float32Array.from(dots), wide: long * broad * 0.16 };
}
/** `grainsIn`, by its plain sums: every cube there is about you, and every dot. */
function grains(pixels, w, h, c, air, much, ground, known) {
  const [wide, far] = [0.03, 12], reach = wide * far, { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = c, [ci, cj, ck] = [c.x, c.y, c.z].map((v) => Math.floor(v / wide)), half = w / 2 / focal, up = h / 2 / focal;
  let count = 0;
  const add = (x, y, r, g, b) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const o = y * w + x, was = (pixels[o] & 0xffffff) === 0 ? ground : pixels[o], [p, q, s] = [(was & 255) + r, ((was >>> 8) & 255) + g, ((was >>> 16) & 255) + b].map((v) => Math.min(255, v)); pixels[o] = (0xff000000 | p | (q << 8) | (s << 16)) >>> 0; };
  for (let k = -far; k <= far; k += 1) for (let j = -far; j <= far; j += 1) for (let i = -far; i <= far; i += 1) {
    const left = far * far - k * k - j * j;
    if (left < 0 || Math.abs(i) > Math.ceil(Math.sqrt(left))) continue;
    const [qx, qy, qz] = [(ci + i + 0.5) * wide - c.x, (cj + j + 0.5) * wide - c.y, (ck + k + 0.5) * wide - c.z], ahead = qx * fx + (qy * fy + qz * fz), side = qx * rx + (qy * ry + qz * rz), lift = qx * ux + (qy * uy + qz * uz), room = (ahead + 0.03) * half + 0.05, tall = (ahead + 0.03) * up + 0.05;
    if (ahead < -0.02 || side > room || side < -room || lift > tall || lift < -tall) continue;
    const key = `${ci + i} ${cj + j} ${ck + k}`;
    if (!known.has(key)) known.set(key, hangsIn(air, ci + i, cj + j, ck + k));
    const it = known.get(key);
    if (it === null) continue;
    const [px, py, pz] = [it.x - c.x, it.y - c.y, it.z - c.z], deep = px * fx + py * fy + pz * fz, off = Math.sqrt(px * px + py * py + pz * pz);
    if (deep < 0.006 || off > reach) continue;
    const bright = (much * smooth(0.006, 0.03, deep) * (1 - smooth(reach * (0.45 + 0.35 * it.own), reach, off))) / (1 + it.dust * off * 0.6);
    if (bright * it.most < 5) continue;
    count += 1;
    const near = focal / deep, dim = it.dots === null ? bright : bright * 0.42, rgb = [it.r, it.g, it.b].map((v) => (v * dim) | 0);
    if (it.dots === null) { const sx = Math.round(w / 2 + (px * rx + py * ry + pz * rz) * near), sy = Math.round(h / 2 - (px * ux + py * uy + pz * uz) * near), two = off < 0.05 ? 2 : 1; for (let q = 0; q < two; q += 1) for (let s = 0; s < two; s += 1) add(sx + q, sy + s, ...rgb); continue; }
    for (let q = 0, steps = Math.min(it.dots.length, 3 * Math.max(5, Math.round(it.wide * near * near))); q < steps; q += 3) { const [ex, ey, ez] = [px + it.dots[q], py + it.dots[q + 1], pz + it.dots[q + 2]], depth = ex * fx + ey * fy + ez * fz; if (depth < 0.004) continue; const to = focal / depth; add(Math.round(w / 2 + (ex * rx + ey * ry + ez * rz) * to), Math.round(h / 2 - (ex * ux + ey * uy + ez * uz) * to), ...rgb); }
  }
  return count;
}
test('4 grains and wisps', () => {
  const airs = [airOf(24, 1), airOf(40, 1.6)], known = airs.map(() => new Map());
  let all = 0;
  for (let n = 0; n < 90; n += 1) {
    const [w, h] = pick([301, 163], [600, 323], [130, 77]), a = Math.floor(n / 9) % 2, out = pick(0.2, 0.7, 0.98, 1.1, 1.3), [x, y, z] = unit([between(-1, 1), between(-1, 1), between(-1, 1)]).map((v) => (n % 7 === 0 ? Math.sign(v) * out : v * out)), f = unit([between(-1, 1), between(-0.8, 0.8), between(-1, 1)].map((v, q) => v - (out > 0.9 ? [x, y, z][q] : 0))), r = unit(cross([0, 1, 0.1], f)), u = cross(f, r), focal = w * between(0.4, 0.9);
    const c = { x, y, z, fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal }, back = Uint32Array.from({ length: w * h }, () => (luck() < 0.5 ? 0 : (0xff000000 | ink(PAGE)) >>> 0)), [plain, mine] = [back.slice(), back.slice()], much = pick(1, 1, luck());
    const [was, is] = [grains(plain, w, h, c, airs[a], much, PAGE, known[a]), A.grainsIn(mine, w, h, c, airs[a], much, 1, PAGE)];
    assert.equal(is, was, `picture ${n}: another number of them`);
    same(plain, mine, `picture ${n}`);
    all += was;
  }
  assert.ok(all > 9000, `only ${all} in all`);
  return `90 pictures, ${all} grains and wisps`;
});
test('5 no kernel, cell by cell', () => {
  const own = globalThis.WebAssembly;
  globalThis.WebAssembly = undefined;
  try {
    const bare = loader(ROOT), [k, q] = [bare.of('starfieldplus/nebula/kept.ts'), bare.of('starfieldplus/nebula/sheets.ts')], [w, h] = [301, 163], [a, b] = [sheetOf(w, h, PAGE, 0.3), sheetOf(w, h, PAGE, 0.3)], [one, two] = [q.sheetIn(0, w * h), q.sheetIn(1, w * h)], [mine, plain] = [0, 1].map(() => new Uint32Array(w * h));
    one.set(a); two.set(b);
    k.crossOver(one, two, w, h, 0.4, 0, 1, PAGE);
    k.putSheet(mine, one);
    assert.equal(q.SHEETS.last, 'cells');
    globalThis.WebAssembly = own;
    K.crossOver(a, b, w, h, 0.4, 0, 1, PAGE);
    K.putSheet(plain, a);
    assert.equal(S.SHEETS.last, 'kernel');
    same(a, one, 'the sheet');
    same(plain, mine, 'the picture');
  } finally { globalThis.WebAssembly = own; }
  return 'the same';
});
}
