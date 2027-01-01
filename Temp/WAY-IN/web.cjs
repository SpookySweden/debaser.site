/* THE COARSE WEB, for the cloths: the page's own runs (`web-zoom.ts`) about a place, and what they push with and how they flow at every step, written out for `cloth.py`.
   node --max-old-space-size=9000 web.cjs <out> --deep 3 [--places a:b:c/a:b:c/...] [--steps 24] */
'use strict';
const fs = require('node:fs'), path = require('node:path'), VIEW = require('../THE-VIEW/load.cjs');
const file = path.join(VIEW.REPO, 'app/lib/backdrops/cyclical/web-zoom.ts');
let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const line = '    if (FALL.stick > 0) {\n'; if (text.split(line).length !== 2) throw Error('web-zoom.ts has changed: where does it meet?');
text = text.replace(line, `    if (onward && above !== null && ((globalThis as any).KEEP ?? 99) <= 1) (low[low.length - 1] as any).flow = F().slice(flow2 / 4, flow2 / 4 + cells * 4);\n${line}`);
VIEW.borrow('cyclical/web-zoom.ts', text);
const { lib, opt, ripples } = require('../WEB-DEPTH/kit.cjs'), L = (n) => lib(`cyclical/${n}`), Z = L('web-zoom.ts'), A = L('web-zoom-law.ts'), R = L('rails.ts'), { movesAt } = L('web-cloth.ts');
const out = process.argv[2], deep = +opt('deep', 3), n = 456, minute = 27, steps = +opt('steps', 24), tiles = +opt('tiles', deep + 4); fs.mkdirSync(out, { recursive: true });
const where = JSON.parse(fs.readFileSync(opt('places', path.join(__dirname, 'places.json')), 'utf8')), places = where.places;
const r = ripples(n), room = Z.newRoom(1024), law = Z.lawOf(r.at[2], r.amp, (k) => R.hash(R.CYCLICAL_SEED, 53, 0, n, k), room), top = movesAt(minute);
const gs = Array.from({ length: steps + 1 }, (_, s) => top * 0.06 ** (1 - s / steps));
const say = (s) => console.log(`${(performance.now() / 1000).toFixed(1)} s  ${s}`), put = (name, a) => fs.writeFileSync(path.join(out, name), Buffer.from(a.buffer, a.byteOffset, a.byteLength));
let run = Z.wholeRun(law, gs, 128, [128, 64, 64]); say('the block');
const meta = { gs, amp: r.amp, runs: [], tiles: [] };
const write = (run, k) => meta.runs.push({ k, round: k === 1, dim: run.dim, middle: run.middle, d: run.d, count: run.count, low: run.low.map((l, s) => { put(`low-${k}-${s}.f32`, l.at); if (l.flow) put(`flow-${k}-${s}.f32`, l.flow); return { from: l.from, cell: l.cell }; }) });
if (deep <= 2) write(run, 1);
for (let k = 2; k <= deep; k += 1) {
  globalThis.KEEP = k === deep ? 1 : 99;
  const goal = places[k - 1]; if (!goal) { say(`no place for ${k} yet`); break; }
  run = Z.nearer(law, run, goal, 0.68 * 4 ** (1 - k), gs, 900000, [128, 128, 128], true);
  say(`run ${k}: ${run.count} dots, a cell ${(run.low.at(-1).cell * 4 ** (k - 1)).toFixed(4)} of the picture`);
  if (k < deep - (deep > 5 ? 2 : 1)) continue;      // (the sixth cloth reaches past the fifth's mesh: the fourth's goes along)
  write(run, k);
}
const q = new Float32Array(run.count * 3); for (let i = 0, o = 0; i < run.q.length; i += 3) for (let z = 0; z < run.r; z += 1) for (let y = 0; y < run.r; y += 1) for (let x = 0; x < run.r; x += 1, o += 3) { q[o] = (run.q[i] * run.r + x + 0.5) * run.d - run.middle[0]; q[o + 1] = (run.q[i + 1] * run.r + y + 0.5) * run.d - run.middle[1]; q[o + 2] = (run.q[i + 2] * run.r + z + 0.5) * run.d - run.middle[2]; }
put('q.f32', q); put('dots.f32', run.dots);
for (let k = 0; k < tiles; k += 1) { const it = k === 0 ? law.tiles[0] : law.tiles[k] ?? (() => { const tile = A.tileOf(k, law.seed(k)); return { tile, slope: Z.slopeOf(room, tile) }; })(); put(`tile-${k}.f32`, it.slope); meta.tiles.push({ dim: it.tile.dim, cell: it.tile.cell }); }
fs.writeFileSync(path.join(out, 'web.json'), JSON.stringify(meta)); say('written');
