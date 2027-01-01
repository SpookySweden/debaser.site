/*
 * THE APPROACH (`cyclical/cloth-*.ts`), on a small cloth woven here. In plain node:
 *  1. file:  a tile unpacked is the tile that was packed, number for number, at the rim too; galaxies the same; a tile cut short is refused;
 *  2. hand:  the eye stands where the film's road has it; rolled in by notches it never stands still on the way and comes to the same place at
 *     30 pictures a second as at 144; past neither end; a drag keeps it as far from the rope and looking at it, all the way round;
 *  3. sight: whatever has come and whatever hasn't, every block in sight is laid exactly once (its parts add up to one), and from one
 *     picture to the next, as finer tiles come, no block goes over faster than the law allows;
 *  4. floor: the plain kernel lays all the matter there is, at half the fineness as at the whole, in pieces broad and thinner than a square;
 *     a thread stands out; where the eye turns away nothing lies;
 *  5b. card: the drawing thread itself, with a card of made-up speed and a clock of our own: at thirty never two pictures at the card, at sixty never three, his hand answered in
 *     time, sixty kept where a picture now and then takes longer than a beat; larger dots asked for once where thirty isn't held, and only there
 *  5. pace:  on a card that can't hold sixty webs a second they come an even thirty, on screens of 60, 75 and 144 beats; it doesn't go to and fro
 *     between the two; sixty is tried again at rest only, less and less often, and what was found is kept for each size; a quick card never leaves sixty;
 *  6. apart: no other part of the site loads it; its address hands out the cloth's own files and nothing else.
 *  7. page:  drawn on the server it says that the web is coming, and there is a way back, explained. (Needs the component compiled first:
 *   npx tsc app/components/omega/Approach.tsx --rootDir app --outDir Temp/approach-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-omega-approach.cjs     `npm run checks` does both.)
 * The pictures themselves are held against the film's by Temp/WEB-LIVE/proof.cjs, where the real cloth is.
 *   --only file,hand    --plants    --plant <name>: signs, rim, still, rate, behind, leap, twice, thin, uneven, flaps, held, forgets, door
 */
'use strict';
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const CYCLICAL = path.join(ROOT, 'app/lib/backdrops/cyclical');
const PLANTS = {
  signs: ['file', 'cloth-file', '(z >>> 1) ^ -(z & 1)', '(z >>> 1)'],
  rim: ['file', 'cloth-file', 'for (let y = rows; y < DOTS; y += 1) numbers.copyWithin', 'for (let y = DOTS; y < DOTS; y += 1) numbers.copyWithin'],
  still: ['hand', 'cloth-hand', 'this.along.go(seconds);', 'this.along.go(seconds * (Math.abs(this.second - 3) < 0.25 ? 0.15 : 1));'],
  rate: ['hand', 'cloth-hand', 'this.at = this.goal + (off + c) * e;', 'this.at = this.goal + off * 0.9;'],
  behind: ['hand', 'cloth-hand', 'const back: V3 = [-o[0], -o[1], -o[2]];', 'const back: V3 = [o[0], o[1], o[2]]; a[0] = -a[0]; a[1] = -a[1]; a[2] = -a[2];'],
  leap: ['sight', 'cloth-sight', 'now = Math.max(goal, now - GLIDE * seconds);', 'now = goal;'],
  twice: ['sight', 'cloth-sight', 'this.add(shelf, level, one, i, j, 1 - f);', 'this.add(shelf, level, one, i, j, 1);'],
  thin: ['floor', 'cloth-laws', 'export const HIDDEN = 2e-5;', 'export const HIDDEN = 5;'],
  uneven: ['pace', 'cloth-pace', 'since >= this.goal - Math.min(this.beat, this.goal) / 2', 'since >= QUICK / 2'],
  flaps: ['pace', 'cloth-pace', 'now - v.since < WAIT * LONGER ** (v.failed - 1)', 'false'],
  held: ['pace', 'cloth-pace', 'v.slow = false;', 'return;'],
  forgets: ['pace', 'cloth-pace', 'this.goal = known.slow ? EVEN : QUICK;', ''],
  queues: ['card', 'cloth.worker', 'if (full()) held = true; else make(now);', 'make(now);'],
  tardy: ['card', 'cloth.worker', 'if (held && !full()', 'if (false && held && !full()'],
  alone: ['card', 'cloth.worker', 'pace.goal === QUICK ? 2 : 1', '1'],
  pair: ['card', 'cloth.worker', 'pace.goal === QUICK ? 2 : 1', '2'],
  blames: ['card', 'cloth-pace', 'if (this.beside > 0 && !this.verdict.spared)', 'if (false)'],
  never: ['card', 'cloth-pace', 'const BORNE = 4;', 'const BORNE = 1e9;'],
  touchy: ['card', 'cloth-pace', 'const FORGIVES = 100;', 'const FORGIVES = 1e9;'],
  boasts: ['file', 'cloth-file', 'tell(Math.min(1, here / all))', 'tell(1)'],
  sleepy: ['card', 'cloth.worker', 'took.length < 3 || (took.length < 14 && performance.now() - began < 500)', 'took.length < 14 && performance.now() - began < 500'],
  naps: ['card', 'cloth.worker', 'for (let n = 0; n < 3; n += 1) { const now', 'for (let n = 0; n < 1; n += 1) { const now'],
  keeps: ['card', 'cloth.worker', "{ kind: 'larger', seen: false }", "{ kind: 'larger', seen: true }"],
  hasty: ['card', 'cloth.worker', 'if (first > HEAVY)', 'if (false)'],
  nags: ['card', 'cloth.worker', 'pace.tooFine && !was', 'pace.tooFine'],
  door: ['apart', 'cloth-shelf', 'CLOTH.test(cloth) && FILE.test(name)', 'CLOTH.test(cloth)'],
};
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1]; };
const plant = opt('--plant');
const only = plant ? [PLANTS[plant][0]] : (opt('--only') ?? 'file,hand,sight,floor,pace,card,apart,page').split(',');

if (args.includes('--plants')) {
  let blind = 0;
  for (const name of Object.keys(PLANTS)) {
    const got = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' });
    const seen = got.status === 1 && got.stdout.includes('RED');
    console.log(`${seen ? 'ok   seen' : 'FAIL NOT SEEN'}: ${name}  ${(got.stdout.match(/RED.*/) ?? [got.stderr.slice(0, 200)])[0].slice(0, 150)}`);
    if (!seen) blind += 1;
  }
  process.exit(blind ? 1 : 0);
}

const held = {};
function load(file) {
  const full = path.resolve(file);
  if (held[full]) return held[full].exports;
  let text = fs.readFileSync(full, 'utf8');
  const p = PLANTS[plant];
  if (p && path.basename(full, '.ts') === p[1]) { assert.equal(text.split(p[2]).length, 2, `the plant ${plant} no longer fits`); text = text.replace(p[2], () => p[3]); }
  const m = (held[full] = { exports: {} });
  new Function('module', 'exports', 'require', ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText)(m, m.exports, (n) => (n.startsWith('.') ? load(`${path.resolve(path.dirname(full), n)}.ts`) : require(n)));
  return m.exports;
}
const cloth = (name) => load(path.join(CYCLICAL, `${name}.ts`));

// ---- a small cloth: threads every so far, drawn together; a finer one in its middle -----------------------------------------------------
const R = 0.0007;
const GAPS = [0.0011, 0.00045];
const SIZES = [[260, 321], [200, 262]];
const at = (level, i, j) => { const g = GAPS[level]; const u = (j - (SIZES[level][1] - 1) / 2) * g; const v = (i - (SIZES[level][0] - 1) / 2) * g; return [u - 0.0075 * Math.sin(u / 0.0085), v + 0.004 * Math.sin(u / 0.03), 0.006 * Math.cos(u / 0.02) * Math.sin(v / 0.03)]; };
const speed = (level, i, j) => { const u = j * GAPS[level]; return [0.02 * Math.sin(u / 0.0085), -0.03, 0.01]; };
function pack(numbers, rows, cols, channels) {
  const d = new Int32Array(numbers);
  const at2 = (y, x, c) => (y < 0 || x < 0 ? 0 : d[(y * cols + x) * channels + c]);
  const out = Buffer.alloc(rows * cols * channels * 2);
  const many = rows * cols;
  for (let c = 0; c < channels; c += 1) for (let y = 0, n = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1, n += 1) { const e = at2(y, x, c) - at2(y - 1, x, c) - at2(y, x - 1, c) + at2(y - 1, x - 1, c); const z = ((e << 1) ^ (e >> 31)) & 0xffff; out[c * many * 2 + n] = z & 255; out[c * many * 2 + many + n] = z >> 8; }
  return zlib.deflateRawSync(out);
}
function tile(level, s, i, j) {
  const [ny, nx] = SIZES[level]; const n = 64 << s; const I = []; const J = [];
  for (let k = 0; k <= 64; k += 1) { const y = Math.min(i * n + (k << s), ny - 1); const x = Math.min(j * n + (k << s), nx - 1); if (I.at(-1) !== y) I.push(y); if (J.at(-1) !== x) J.push(x); }
  const channels = level === 0 ? 7 : 14; const step = (GAPS[level] * 2 ** s) / 16; const mid = at(level, I[I.length >> 1], J[J.length >> 1]); const numbers = [];
  for (const y of I) for (const x of J) for (let half = 0; half < channels / 7; half += 1) { const p = at(level, y, x); numbers.push(...p.map((v, c) => Math.round((v - mid[c]) / step) + 0), 12, ...speed(level, y, x).map((v) => Math.round(v / 0.004) + 0)); }
  const head = Buffer.alloc(24); head.writeInt16LE(I.length, 0); head.writeInt16LE(J.length, 2); head.writeInt16LE(channels, 4); mid.forEach((v, c) => head.writeFloatLE(v, 8 + c * 4)); head.writeFloatLE(step, 20);
  return { bytes: new Uint8Array(Buffer.concat([head, pack(numbers, I.length, J.length, channels)])), numbers, rows: I.length, cols: J.length, channels };
}
const index = { version: 1, block: 64, vs: 0.004, hs: 0.003, levels: [], start: [], rows: 48, R, et: [0, 1, 0], en: [0, 0, 1], lean: 14, lens: 0.8, way: [] };
const balls = [];
SIZES.forEach(([ny, nx], level) => {
  const blocks = [Math.ceil((ny - 1) / 64), Math.ceil((nx - 1) / 64)];
  index.levels.push({ k: level + 1, rows: ny, cols: nx, gap: GAPS[level], unit: 4 ** level, blocks, ...(level === 0 ? { hole: [((SIZES[1][1] - 1) / 2) * GAPS[1], ((SIZES[1][0] - 1) / 2) * GAPS[1]] } : {}) });
  for (let i = 0; i < blocks[0]; i += 1) for (let j = 0; j < blocks[1]; j += 1) { const low = [9, 9, 9]; const high = [-9, -9, -9]; for (let y = i * 64; y <= Math.min(ny - 1, i * 64 + 64); y += 1) for (let x = j * 64; x <= Math.min(nx - 1, j * 64 + 64); x += 1) at(level, y, x).forEach((v, c) => { low[c] = Math.min(low[c], v); high[c] = Math.max(high[c], v); }); balls.push(...low.map((v, c) => (v + high[c]) / 2), Math.hypot(...low.map((v, c) => high[c] - v)) / 2); }
});
// The film's rows, as its maker writes them: in from 140 to 5 half widths, at rest only at the two ends.
for (let n = 0; n <= 10.5 * 48; n += 1) { const t = n / 48; const x = Math.min(1, t / 11); const e = x * x * (3 - 2 * x); const off = R * 140 * (4 / 140) ** e; index.way.push([R * (14 - 10 * e), 0, 0, -1, 0, 0, off, 70 - 49 * e, 360 - 35 * Math.max(0, e - 0.7), (off ** 4 + (2.1 * R) ** 4) ** 0.25, 2.5 + 1.5 * e]); }

let red = 0;
const say = (name, f) => Promise.resolve().then(f).then((more) => console.log(`ok   ${name}${more ? `: ${more}` : ''}`), (e) => { red += 1; console.log(`RED  ${name}: ${String(e.message).split('\n')[0]}`); });
const length = (a) => Math.hypot(...a);

const TOLD = {
  async file() {
    const { readTile, readStars, DOTS, NUMBERS } = cloth('cloth-file');
    for (const [level, s, i, j] of [[0, 0, 0, 0], [0, 0, 4, 5], [1, 0, 1, 2], [1, 1, 1, 2], [0, 3, 0, 0], [1, 5, 0, 0]]) {
      const made = tile(level, s, i, j);
      const got = await readTile(made.bytes);
      for (let y = 0; y < DOTS; y += 1) for (let x = 0; x < DOTS; x += 1) for (let c = 0; c < 7; c += 1) {
        const from = (Math.min(y, made.rows - 1) * made.cols + Math.min(x, made.cols - 1)) * made.channels + c;
        const to = (y * DOTS + x) * NUMBERS + c;
        assert.equal(got.numbers[to], made.numbers[from], `tile ${level + 1}-${s}-${i}-${j}, dot ${y} ${x}, number ${c}`);
        assert.equal(got.numbers[to + 8], made.numbers[made.channels === 14 ? from + 7 : from], `its place in the coarser cloth, tile ${level + 1}-${s}-${i}-${j}`);
      }
      await assert.rejects(readTile(made.bytes.slice(0, made.bytes.length - 40)), 'a tile cut short was taken');
    }
    // What the visitor is told of a file on its way is what has come of it.
    { const { readAsItComes } = cloth('cloth-file'); const parts = []; const bits = [3, 5, 2, 10]; let n = 0; const answer = { body: { getReader: () => ({ read: async () => (n < bits.length ? { done: false, value: new Uint8Array(bits[n]).fill(n += 1) } : { done: true }) }) } };
      const whole = Promise.resolve(20); await whole; const got = await readAsItComes(answer, whole, (x) => parts.push(x)); assert.equal(Buffer.from(got).toString('hex'), Buffer.from(bits.flatMap((many, k) => Array(many).fill(k + 1))).toString('hex'), 'a file read bit by bit is another'); assert.deepEqual(parts, [0.15, 0.4, 0.5, 1], `of a file on its way it was told ${parts}`); }
    const many = 50; const w = new Uint16Array(many * 10); for (let n = 0; n < w.length; n += 1) w[n] = (n * 7919) & 0xffff;
    const planes = Buffer.alloc(w.length * 2); for (let c = 0; c < 10; c += 1) for (let n = 0; n < many; n += 1) { planes[c * many * 2 + n] = w[n * 10 + c] & 255; planes[c * many * 2 + many + n] = w[n * 10 + c] >> 8; }
    const head = Buffer.alloc(24); head.writeInt32LE(many, 0); head.writeFloatLE(0.5, 20);
    const stars = await readStars(new Uint8Array(Buffer.concat([head, zlib.deflateRawSync(planes)])));
    for (let n = 0; n < w.length; n += 1) assert.equal(stars.numbers[n] & 0xffff, w[n], 'a galaxy came out otherwise');
    return '6 tiles, 50 galaxies';
  },
  hand() {
    const { ClothHand, viewAt, END } = cloth('cloth-hand');
    const hand = new ClothHand(index);
    for (const t of [0, 3, 5.5, 8, 9.5]) { hand.put(t); assert.ok(length(hand.view.eye.map((v, c) => v - viewAt(index, t).eye[c])) < 1e-6 * R + 1e-7, `second ${t}: not where the film has it`); }
    const ride = (rate) => {
      const h = new ClothHand(index); const moved = []; const under = []; let was = h.view;
      for (let n = 0, sent = 0; n < rate * 6; n += 1) {
        for (; sent < 90 && sent * 0.05 <= n / rate; sent += 1) h.wheel(-100);
        h.go(1 / rate); const now = h.view; moved.push((length(now.eye.map((v, c) => v - was.eye[c])) / now.wide) * rate); under.push(n > rate * 0.8 && h.along.goal < h.far.at(-1)); was = now;
      }
      return { h, moved: moved.filter((_, n) => under[n]) }; // (once under way, and while the wheel still has way to go: it sets out and lands softly, as it should)
    };
    const slow = ride(30); const quick = ride(144);
    assert.ok(Math.abs(slow.h.second - END) < 1e-3, `90 notches end at ${slow.h.second.toFixed(2)} s, not at the end`);
    const on = slow.moved;
    const middle = [...on].sort((a, b) => a - b)[on.length >> 1];
    assert.ok(Math.min(...on) > middle * 0.25, `it all but stands still on the way: ${Math.min(...on).toFixed(3)} of a picture a second where the middle is ${middle.toFixed(3)}`);
    const a = new ClothHand(index); const b = new ClothHand(index); a.wheel(-700); b.wheel(-700); for (let n = 0; n < 6; n += 1) a.go(1 / 30); for (let n = 0; n < 24; n += 1) b.go(1 / 120);
    assert.ok(Math.abs(a.second - b.second) < 1e-3, `after a fifth of a second it is at ${a.second.toFixed(3)} with 30 pictures a second, at ${b.second.toFixed(3)} with 120`);
    quick.h.wheel(1e6); for (let n = 0; n < 400; n += 1) quick.h.go(0.02); assert.equal(quick.h.second, 0, 'rolled far out it is not at the beginning');
    for (const t of [0, 5.5, 9.5]) for (let round = 0; round < 360; round += 24) {
      const v = viewAt(index, t, round); const row = index.way[Math.round(t * 48)]; const to = [0, 1, 2].map((c) => row[c] - v.eye[c]);
      assert.ok(Math.abs(length(to) / row[6] - 1) < 1e-6, `${round} degrees round at ${t} s: not as far from the rope`);
      const ahead = (to[0] * v.a[0] + to[1] * v.a[1] + to[2] * v.a[2]) / length(to);
      assert.ok(ahead > 0.3, `${round} degrees round at ${t} s: the rope lies ${ahead > 0 ? 'beside' : 'behind'} him (${ahead.toFixed(2)})`);
      for (const [p, q] of [[v.r, v.d], [v.r, v.a], [v.d, v.a]]) assert.ok(Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) < 1e-9, 'his right, down and ahead are not square');
    }
    const d = new ClothHand(index); d.press(0.5, 0.5, 0); for (let n = 1; n <= 20; n += 1) { d.drag(0.5, 0.5 + n * 0.01, n * 16); d.go(0.016); } d.release(20 * 16 + 200); for (let n = 0; n < 100; n += 1) d.go(0.016);
    assert.ok(Math.abs(d.round) > 20 && Math.abs(d.round) < 45 && d.second === 0, `a drag of a fifth of the picture went ${d.round.toFixed(0)} degrees round, to second ${d.second}`);
    return `slowest on the way ${(Math.min(...on) / middle).toFixed(2)} of the middle`;
  },
  sight() {
    const { ClothSight, PART } = cloth('cloth-sight'); const { viewAt } = cloth('cloth-hand');
    const sight = new ClothSight(index, new Float32Array(balls)); const have = new Map(); const shelf = { at: (id) => have.get(id) ?? -1 };
    index.levels.forEach((l, level) => { for (let s = 3; s < 6; s += 1) for (let i = 0; i < Math.ceil((l.rows - 1) / (64 << s)); i += 1) for (let j = 0; j < Math.ceil((l.cols - 1) / (64 << s)); j += 1) have.set(sight.tile(level, s, i, j), have.size); });
    for (const id of have.keys()) { const [level, s, i, j] = sight.name(id); assert.equal(sight.tile(level, s, i, j), id, 'a tile\'s name is another\'s'); }
    let seed = 7; const luck = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    let most = 0; let was = new Map(); let pictures = 0; let fine = 0;
    for (let n = 0; n < 500; n += 1) {
      const second = 9.5 * Math.min(1, n / 300); const seconds = 1 / 60; sight.look(viewAt(index, second), 384, 216, 1.5, seconds, shelf);
      const sums = new Map(); const mean = new Map();
      for (let k = 0; k < sight.count; k += 1) { const p = sight.parts.subarray(k * PART, k * PART + PART); const block = `${p[3]}:${p[6]}:${p[7]}`; assert.ok(p[0] >= 0 && p[10] === 64 / p[4] && p[1] + p[10] <= 64 && p[2] + p[10] <= 64, 'a part lies beside its tile'); sums.set(block, (sums.get(block) ?? 0) + p[5]); mean.set(block, (mean.get(block) ?? 0) + p[5] * p[8]); if (p[8] < 2) fine += 1; }
      assert.equal(sums.size, sight.blocks, `picture ${n}: ${sight.blocks - sums.size} blocks in sight are not laid`);
      for (const [block, s] of sums) { assert.ok(Math.abs(s - 1) < 1e-6, `picture ${n}: block ${block} is laid ${s.toFixed(2)} times`); const before = was.get(block); if (before !== undefined) most = Math.max(most, Math.abs(before - mean.get(block))); }
      assert.ok(most <= 5 * seconds + 1 / 1024, `picture ${n}: a block went over by ${most.toFixed(2)} of a fineness in one picture`);
      was = mean; pictures += 1;
      for (const id of sight.wants) if (luck() < 0.08) have.set(id, have.size);
    }
    assert.ok(fine > 100, 'it never came to the finer tiles: this proves nothing');
    return `${pictures} pictures, at most ${most.toFixed(3)} of a fineness from one to the next`;
  },
  async floor() {
    const { ClothLive, openStart } = cloth('cloth-live'); const { tileName } = cloth('cloth-file');
    const parts = []; let from = 0; index.start = [];
    index.levels.forEach((l, level) => { for (let s = 3; s < 6; s += 1) for (let i = 0; i < Math.ceil((l.rows - 1) / (64 << s)); i += 1) for (let j = 0; j < Math.ceil((l.cols - 1) / (64 << s)); j += 1) { const { bytes } = tile(level, s, i, j); index.start.push([l.k, s, i, j, from, bytes.length]); parts.push(bytes); from += bytes.length; } });
    const start = new Uint8Array(Buffer.concat(parts)); const { readTile } = cloth('cloth-file');
    const draw = async (near, second, round) => {
      const asked = []; const live = new ClothLive(index, new Float32Array(balls), null, 'kernel', (names) => asked.push(...names), 200);
      live.size(192, 108); live.begin(await openStart(index, start)); live.near = near;
      const got = await live.still(second, round, async () => { for (const name of asked.splice(0)) { const [k, s, i, j] = name.split('-').map(Number); assert.equal(name, tileName(k, s, i, j)); live.arrived(name, await readTile(tile(k - 1, s, i, j).bytes)); } });
      const k = live.drawer; const s = k.sized; const much = new Float32Array(k.x.memory.buffer, s.much, 192 * 108).slice(); return { px: got.px, much, tally: [...new Int32Array(k.x.memory.buffer, s.tally, 8)], live };
    };
    const sum = (a) => a.reduce((p, v) => p + v, 0);
    const notes = [];
    for (const second of [0, 5]) {
      const whole = await draw(0.75, second, 0); const half = await draw(1.5, second, 0);
      const a = sum(whole.much); const b = sum(half.much);
      assert.ok(a > 0, 'nothing lies there'); assert.ok(Math.abs(b / a - 1) < 0.03, `second ${second}: at half the fineness ${(100 * b / a).toFixed(1)} in 100 of the matter lies there`);
      assert.ok(whole.tally[1] > 50 && whole.tally[2] + half.tally[2] > 50 && half.tally[3] > 50, `points ${whole.tally[1]}, lines ${whole.tally[2] + half.tally[2]}, broad ones ${half.tally[3]}: not all kinds were there to be tried`);
      const sorted = [...half.much].sort((p, q) => p - q); const thread = sorted[Math.floor(sorted.length * 0.995)]; const middle = sorted[sorted.length >> 1]; assert.ok(thread > 4 * middle, 'no thread stands out'); notes.push((100 * b / a).toFixed(1));
    }
    return `of the matter at the whole fineness, at half of it: ${notes.join(', ')} in 100`;
  },
  pace() {
    const { ClothPace, EVEN, QUICK } = cloth('cloth-pace');
    /** A screen of so many beats a second and a computer that needs cost(second, goal) ms a web, as the worker runs them; moves(second): whether the eye is under way. Each web, and when the pace changed. */
    const run = (hz, cost, long, moves = () => true, size = () => 600) => {
      const pace = new ClothPace(); const beat = 1000 / hz; const webs = []; const turns = []; let last = -1; let before = -1; let busy = 0; let moved = false; let wide = 0; let goal = pace.goal;
      for (let n = 0; n * beat < long * 1000; n += 1) {
        const now = n * beat; const s = now / 1000; if (size(s) !== wide) { wide = size(s); pace.size(wide, 323); goal = pace.goal; }
        if (busy > now + 0.01) continue;
        if (before >= 0) pace.tick(now - before); before = now;
        if (last >= 0 && !pace.due(now - last)) continue;
        if (moves(s)) { busy = now + cost(s, pace.goal); if (moved) { pace.came(now, now - last); webs.push({ s, since: now - last }); } moved = true; } else { pace.still(now); moved = false; }
        last = now; if (pace.goal !== goal) { turns.push(s); goal = pace.goal; }
      }
      return { webs, turns, goal };
    };
    const spread = (a) => Math.max(...a) - Math.min(...a); const after = (r, from, to = 1e9) => r.webs.filter((w) => w.s > from && w.s < to).map((w) => w.since);
    const wave = (t) => (Math.sin(t * 40) > 0 ? 12 : 22);
    for (const hz of [60, 75, 144]) {
      const quick = run(hz, () => 5, 10); assert.ok(quick.turns.length === 0 && spread(after(quick, 1)) < 0.1, `${hz} beats, a quick card: it left the quick pace`);
      const webs = after(run(hz, wave, 20), 1.5);
      assert.ok(spread(webs) < 0.1, `${hz} beats, a slow card: from web to web between ${Math.min(...webs).toFixed(1)} and ${Math.max(...webs).toFixed(1)} ms`);
      assert.ok(webs[0] > 24 && webs[0] < 42, `${hz} beats: a web every ${webs[0].toFixed(1)} ms`);
    }
    const edge = run(60, (t) => (Math.floor(t) % 2 ? 11 : 20), 60); assert.ok(edge.turns.length === 1, `a card at the edge: in one long move the pace changed ${edge.turns.length} times`);
    // Too slow only at first (tiles coming in); and a chip that slows its own clock at thirty must not be held there for it.
    const eased = run(60, (t, goal) => (t < 2 ? 24 : goal > 20 ? 19 : 11), 40, (t) => t % 8 < 6); assert.ok(eased.turns.length === 2 && eased.goal === QUICK, `with room to spare it did not go back to sixty at his next rest (${eased.turns.map((s) => s.toFixed(1))})`);
    assert.ok(eased.turns[1] % 8 > 6, `it went back to sixty in the middle of a move, at ${eased.turns[1].toFixed(2)} s`);
    // One that can't is asked less and less, and each time the uneven stretch is short.
    const slow = run(60, wave, 300, (t) => t % 4 < 3); const tried = slow.turns.length; assert.ok(tried <= 7 && slow.goal === EVEN, `a slow card: sixty was tried ${(tried - 1) / 2} times in five minutes`);
    // What was found for a size is kept for that size.
    const sizes = run(60, (t) => (t < 4 || t > 8 ? 22 : 8), 9, () => true, (t) => (t < 4 || t > 8 ? 600 : 384)); const small = after(sizes, 4.1, 7.9); const large = after(sizes, 8.1);
    assert.ok(Math.max(...small) < 20 && Math.min(...large) > 30, `the small picture every ${Math.max(...small).toFixed(0)} ms, the large one again every ${Math.min(...large).toFixed(0)}`);
    return `even at 60, 75 and 144 beats; a slow card was tried at sixty ${(tried - 1) / 2} times in five minutes`;
  },
  async card() {
    /** The drawing thread as it is, on a screen of 60 beats; cost(second, n): what the card needs for its n-th picture; lag: so much later comes its word that it is done; tiles(second): on their way; moves(second). */
    const run = async (long, cost, { tiles = () => 0, moves = () => true, lag = 0 } = {}) => {
      let now = 0; const V = 1000 / 60; const coming = []; const pics = []; const asks = []; const said = []; let frames = []; let size = 600; let two = 0; let live = null; const timers = [];
      const self = { onmessage: null, postMessage: (m) => said.push({ ...m, at: now }), requestAnimationFrame: (f) => frames.push(f) };
      class ClothLive {
        constructor() { live = this; this.hand = { wheel: () => { for (const a of asks) if (a.at === now) a.seen = true; }, second: 0, round: 0 }; this.wantsTiles = 0; this.lost = false; this.sizes = []; }
        begin() {} again() {} grow() {} size(c) { this.sizes.push(c); } cardTook() { return []; } paint() { return null; }
        picture() { this.wantsTiles = tiles(now / 1000); if (!moves(now / 1000)) return null; if (coming.length > (beat.goal < 20 ? 1 : 0)) two += 1; const from = Math.max(now, coming.at(-1)?.at ?? 0); const p = { at: from + cost(now / 1000, pics.length, size), made: now }; coming.push(p); pics.push(p); for (const a of asks) if (a.done === undefined) a.done = p.at; return { parts: 0, pieces: 0, galaxies: 0 }; }
        done() { const p = coming.at(-1); return new Promise((word) => { p.word = word; }); }
      }
      let beat = null; const own = cloth('cloth-pace'); const pace = { ...own, ClothPace: class extends own.ClothPace { constructor() { super(); beat = this; } } }; const given = { './cloth-live': { ClothLive, openStart: async () => new Map() }, './cloth-compute': { ClothCompute: { make: async () => ({ onto() {}, dispose() {} }) } }, './cloth-card': { cardGood: () => '' }, './cloth-file': cloth('cloth-file'), './cloth-pace': pace };
      let text = fs.readFileSync(path.join(CYCLICAL, 'cloth.worker.ts'), 'utf8'); const p = PLANTS[plant]; if (p && p[1] === 'cloth.worker') { assert.equal(text.split(p[2]).length, 2, `the plant ${plant} no longer fits`); text = text.replace(p[2], () => p[3]); }
      new Function('exports', 'require', 'self', 'performance', 'setTimeout', 'fetch', ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)({}, (n) => given[n], self, { now: () => now }, (f, ms) => { timers.push([now + ms, f]); }, async () => ({ ok: true, json: async () => ({ start: [[0, 0, 0, 0, 0, 8]] }), arrayBuffer: async () => new ArrayBuffer(8) }));
      const settle = async () => { for (let k = 0; k < 12; k += 1) await null; };
      self.onmessage({ data: { kind: 'open', canvas: {}, base: 'x', post: { postMessage() {} }, cells: 600, high: 323, by: 'compute', after: null } }); await settle(); assert.ok(live, 'the thread did not open');
      for (let n = 1; n * V < long * 1000; n += 1) {
        const tick = n * V;
        while (coming.length && coming[0].at + lag <= tick) { const c = coming.shift(); now = Math.max(now, c.at + lag); c.word(); await settle(); }
        now = tick; for (const one of timers.splice(0)) if (one[0] <= now) one[1](); else timers.push(one); await settle(); const f = frames; frames = []; for (const one of f) one(now); await settle();
        if (n % 5 === 0) { now = tick + 3; if (!(coming.length && coming[0].at + lag <= now)) { asks.push({ at: now }); self.onmessage({ data: { kind: 'wheel', by: 1 } }); } }
      }
      const on = pics.map((q) => Math.ceil(q.at / V)); const gaps = (from, to = 1e9) => pics.slice(1).map((q, k) => [q.made / 1000, Math.floor(q.made / V + 1e-6) - Math.floor(pics[k].made / V + 1e-6)]).filter(([s]) => s > from && s < to).map(([, g]) => g);
      return { two, pics, gaps, on, said, live, hand: asks.filter((a) => a.done !== undefined).map((a) => a.done - a.at).sort((a, b) => a - b), larger: said.filter((m) => m.kind === 'larger') };
    };
    const at = (a, q) => a[Math.min(a.length - 1, Math.floor(a.length * q))];
    // (As the laptop's card did at 600 x 323 by the rope: 19 ms in the middle, one in eight over 33, in rows of up to thirty.)
    // (The first fourteen are those before the web is seen: here they give nothing away.)
    const laptop = (s, n) => (n < 14 ? 10 : n % 240 > 210 ? 37 : n % 50 === 49 ? 51 : 19);
    const tired = await run(20, laptop); assert.equal(tired.two, 0, `${tired.two} of ${tired.pics.length} pictures were handed over while the card had its fill`);
    assert.ok(at(tired.hand, 0.95) < 84, `from hand to the card's being done one in twenty took ${at(tired.hand, 0.95).toFixed(0)} ms`);
    assert.equal(tired.larger.length, 1, `on a card that doesn't hold thirty larger dots were asked for ${tired.larger.length} times`);
    const brisk = await run(20, (s, n) => (n % 10 === 9 ? 19 : 12)); const missed = brisk.gaps(1).filter((g) => g !== 1).length; assert.ok(missed < brisk.gaps(1).length / 200, `a picture in ten of 19 ms, and sixty was missed ${missed} times of ${brisk.gaps(1).length}`); assert.equal(brisk.two, 0);
    // (As it did at 360 x 194: 16 ms in the middle, one in two a little over a beat.)
    const close = await run(20, (s, n) => [12, 18, 14, 19][n % 4], { lag: 3 }); assert.ok(close.gaps(1).filter((g) => g !== 1).length < 6, `on a card that just holds sixty it was missed ${close.gaps(1).filter((g) => g !== 1).length} times of ${close.gaps(1).length}`); assert.equal(close.two, 0); assert.ok(at(close.hand, 0.95) < 67, `hand to card ${at(close.hand, 0.95).toFixed(0)} ms at sixty`);
    const even = await run(60, (s, n) => (n < 14 ? 10 : 26)); assert.equal(even.larger.length, 0, 'larger dots were asked for though thirty was held');
    const hiccup = await run(120, (s, n) => (n < 14 ? 10 : n % 200 === 199 ? 60 : 26)); assert.equal(hiccup.larger.length, 0, 'one late in two hundred, and larger dots were asked for');
    // A heavy card is known before the web is seen; a good one with a slow start is not taken for one.
    const heavy = await run(3, (s, n) => (n < 4 ? 50 : 17)); assert.ok(heavy.said.findIndex((m) => m.kind === 'larger') === 0 && heavy.said.some((m) => m.kind === 'open'), 'on a heavy card the web was seen before its dots were right'); const wakes = await run(3, (s, n) => (n < 4 ? 50 : 8)); assert.ok(wakes.larger.length === 0 && wakes.said[0].at < 400, 'a good card that woke slowly was taken for a heavy one'); const cold = await run(4, (s, n) => (n < 1 ? 700 : 8)); assert.equal(cold.larger.length, 0, 'a first picture of 0.7 s alone made the dots large');
    // A strong card that sleeps at first is not taken for a weak one; and what was found before the web was seen is not for keeping.
    const naps = await run(4, (s, n) => (n < 18 ? 14 : 6)); assert.equal(naps.larger.length, 0, 'a strong card that still slept was given large dots');
    assert.deepEqual([heavy.larger[0].seen, tired.larger[0].seen], [false, true], 'what was found before the web was seen is kept as if it had been found under the hand');
    // Tiles came in while sixty was tried: at his next rest it is tried again, not ten seconds later.
    const coming = await run(13, (s, n) => (n < 14 ? 8 : s < 1.5 ? 24 : 10), { tiles: (s) => (s < 1.5 ? 9 : 0), moves: (s) => s % 4 < 3 }); const back = coming.gaps(4.1, 6.9); assert.ok(back.length > 100, `sixty was lost to tiles coming, and after his next rest it still had ${back.length} pictures in 2.8 s`);
    return `hand to card ${at(tired.hand, 0.5).toFixed(0)} / one in twenty ${at(tired.hand, 0.95).toFixed(0)} / worst ${at(tired.hand, 1).toFixed(0)} ms on the laptop's card; larger dots after ${(tired.larger[0].at / 1000).toFixed(1)} s`;
  },
  apart() {
    const files = execFileSync('git', ['-C', ROOT, 'ls-files', 'app'], { encoding: 'utf8' }).split('\n').filter((f) => /\.tsx?$/.test(f) && fs.existsSync(path.join(ROOT, f)));
    const mine = (f) => /cyclical\/cloth[-.]|components\/omega\/Approach|app\/omega\/approach|api\/omega\/cloth/.test(f);
    const users = files.filter((f) => !mine(f) && /cyclical\/cloth[-.]|\.\/cloth[-.]|omega\/Approach|omega\/approach/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
    assert.deepEqual(users, [], `loaded elsewhere: ${users.join(', ')}`);
    const { clothFile } = cloth('cloth-shelf');
    for (const name of ['cloth.json', 'start.bin', 'blocks.bin', '3-0-12-7.bin', '4-stars-3-2.bin']) assert.ok(clothFile('90-1', name, '/x')?.endsWith(name), `${name} isn't handed out`);
    for (const [c, name] of [['90-1', '../secret'], ['90-1', '..%2fcloth.json'], ['..', 'cloth.json'], ['90-1', 'cloth.json.bak'], ['90-1', 'x.bin'], ['90-1/..', 'start.bin'], ['90-1', '3-0-1-2.bin\n']]) assert.equal(clothFile(c, name, '/x'), null, `handed out: ${c}/${name}`);
    return `${files.length} files looked through`;
  },
  page() {
    if (!fs.existsSync(path.join(__dirname, 'approach-out/components/omega/Approach.js'))) return 'not compiled, so not looked at (run it through npm run checks)';
    const Approach = require('./approach-out/components/omega/Approach.js').default;
    const html = require('react-dom/server').renderToStaticMarkup(require('react').createElement(Approach, { threads: () => { throw new Error('no thread on the server'); } }));
    const holds = (text) => { assert.match(text, /THE WEB IS COMING\.\.\./); assert.match(text, /<a(?=[^>]* href="\/")(?=[^>]* data-explain="[^"]{20,})[^>]*>\[ BACK \]<\/a>/, 'no way back, or not explained'); assert.match(text, /role="progressbar"[^>]*aria-valuenow="0"/); assert.match(text, /0 OF 100/); assert.match(text, /aria-label="The approach to a great rope/); };
    holds(html); assert.throws(() => holds(html.replace('href="/"', 'href="/x"')));
    return 'its words, and the way back';
  },
};
(async () => {
  for (const name of only) await say(name, TOLD[name]);
  process.exit(red ? 1 : 0);
})();
