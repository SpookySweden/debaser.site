// THE NEW GROUND, piece C: the great steps (NEAR.md). Four claims, each with its planted fault; about a minute, four at once.
//   node Temp/new-ground/great.cjs [--only maps,share,kept,flat]
// maps: two tiles that share a side say the same of every step on it. share: how much of a world's dry land carries a step, and how much of it is cut in rock (at most 5% of a green world, 15% of a sand one).
// walls: none is a slab, none ends cut off. joints: no band in the rock runs on for more than 0.02 radii. rock: steep ground is bare, and how much of it there is.
// flat: none stands where the land lies level (the broad slope under 2.1). kept: no cliff that is large enough to see (60 cells) is gone from half as high.
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const { spawnSync } = require('node:child_process');
const path = require('node:path'), os = require('node:os'), fs = require('node:fs');
const PLANTS = require('./plants.cjs');
if (isMainThread) {
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : ['maps', 'share', 'kept', 'flat', 'walls', 'joints', 'rock'];
  const jobs = [
    { job: 'maps' }, { job: 'maps', plant: 'maps alone' }, { job: 'share', kind: 'temperate' }, { job: 'share', kind: 'desert' }, { job: 'share', kind: 'ice' }, { job: 'flat' }, { job: 'flat', plant: 'steps everywhere' },
    { job: 'kept', world: 'temperate:0' }, { job: 'kept', world: 'desert:4' }, { job: 'kept', world: 'temperate:0', plant: 'steps by the slant' },
    { job: 'walls' }, { job: 'walls', plant: 'every wall whole' }, { job: 'walls', plant: 'ends cut off' }, { job: 'joints' }, { job: 'joints', plant: 'no joints' }, { job: 'rock' }, { job: 'rock', plant: 'grass on cliffs' },
  ].filter((j) => only.includes(j.job));
  let red = 0;
  const lane = async () => { while (jobs.length) { const data = jobs.shift(); const m = await new Promise((done) => new Worker(__filename, { workerData: data }).on('message', done).on('error', (e) => done({ bad: true, say: String(e.stack) }))); const bad = data.plant ? !m.bad : m.bad; if (bad) red += 1; console.log(`${bad ? 'RED' : 'ok '} ${data.plant ? `planted "${data.plant}", ${m.bad ? 'seen' : 'NOT SEEN'}: ` : ''}${m.say}`); } };
  Promise.all([lane(), lane(), lane(), lane()]).then(() => { console.log(red ? `${red} RED` : 'ALL OK'); process.exit(red ? 1 : 0); });
} else {
  const { job, plant, kind, world } = workerData;
  if (job === 'kept') {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kept-'));
    const out = spawnSync(process.execPath, [path.join(__dirname, 'kept.cjs'), dir, world, plant ?? ''], { encoding: 'utf8' }).stdout;
    fs.rmSync(dir, { recursive: true, force: true });
    let lost = 0, of = 0;
    for (const line of out.split('\n')) { const all = [...line.matchAll(/'(\d+) of (\d+) lost, ([\d.]+)% kept'/g)], w = line.trimEnd().endsWith("kept' │") || /kept'\s+│$/.test(line.trimEnd()) ? all[all.length - 1] : null; if (w && all.length === 3) { lost += Number(w[1]); of += Number(w[2]); } }
    parentPort.postMessage({ bad: lost > 0 || of < 3, say: `cliffs gone from half as high, ${world}: ${lost} of ${of}` });
  } else {
    const { load, worldOf, TERRAIN } = require('../terrain-readable/lib.cjs');
    const L = load({ plants: [...(PLANTS[plant] ?? []), ['ground-net.ts', "import { hueOf, shareAt } from './hue';", "import { hueOf, shareAt } from './hue';\nexport * from './ground-great';\nexport { middleOf, kindsOf, SETTLE as SETTLING } from './ground-kinds';"]] });
    const { TL, NET, PAPERS } = L, { GREAT, GREAT_LEVEL: G, SAYS, WIDE, greatOf, middleOf } = NET, REACH = (WIDE - TL.TILE) / 2;
    /** One map of a world, with the ground round it baked. */
    const open = (w) => {
      const wt = TL.makeWorldTiles(w, true);
      const bake = () => { for (let n = 0; n < 400 && (wt.wanted.length > 0 || !wt.rivers.baked || wt.stale.length > 0); n += 1) TL.bakeSome(wt, 1, 1e6, () => 0, 1); };
      return (face, i, j, tileToo = false) => {
        for (let turn = 0; turn < G + 2; turn += 1) { for (let y = -2; y <= 2; y += 1) for (let x = -2; x <= 2; x += 1) { const a = -1 + (i + x + 0.5) * 2 / 2 ** G, b = -1 + (j + y + 0.5) * 2 / 2 ** G; if (Math.abs(a) < 1 && Math.abs(b) < 1) TL.finest(wt, face, a, b, G, 1); } bake(); }
        const t = TL.finest(wt, face, -1 + (i + 0.5) * 2 / 2 ** G, -1 + (j + 0.5) * 2 / 2 ** G, G, 1);
        return tileToo ? { t, wt } : greatOf(wt, t, PAPERS.FAMILY, 1, 1);
      };
    };
    NET.GREATS.whole = true;
    PAPERS.FAMILY.set(PAPERS.FAMILY.map((_, k) => k));
    const SPOTS = [['temperate', 0], ['temperate', 9], ['desert', 4], ['ice', 0]], places = [];
    for (let m = 0; m < 14; m += 1) places.push([m % 6, 6 + ((m * 37) % 52), 6 + ((m * 23) % 52)]);
    if (job === 'walls') {
      // NO SLAB: a wall's lip lies no higher than the land it leads to (the highest within 0.024 radii), its foot no lower than the land before it. NO CUT END: from one sample of a wall to the next (0.002 radii) it loses no more than so much of a step.
      let of = 0, slabs = 0, cut = 0, ends = 0;
      for (const [k, n] of SPOTS) { const map = open(worldOf(L, k, n).w); for (const p of [...places, ...places.map(([f, i, j]) => [(f + 3) % 6, j, i]), ...places.map(([f, i, j]) => [(f + 1) % 6, 63 - j, i]), [4, 30, 30], [4, 49, 52]]) {
        const A = map(...p).of, at = (x, y, c) => A[(y * WIDE + x) * SAYS + c], step = (h) => Math.floor(h / GREAT + 0.5);
        for (let y = REACH; y < REACH + 16; y += 1) for (let x = REACH; x < REACH + 16; x += 1) for (const [u, v] of [[1, 0], [0, 1]]) {
          const a = at(x, y, 0), b = at(x + u, y + v, 0), s = Math.max(step(a), step(b));
          if (step(a) === step(b) || at(x, y, 5) > 0 || at(x + u, y + v, 5) > 0) continue;
          const up = at(x, y, 1), down = at(x, y, 2), tall = (up + down) / 2, wall = (s - 0.5) * GREAT;
          if (tall < 0.05) continue;
          of += 1;
          let high = -9, low = 9, near = false;
          for (let q = -12; q <= 12; q += 1) for (let r = -12; r <= 12; r += 1) if (q * q + r * r <= 144) { const h = at(x + r, y + q, 0); if (at(x + r, y + q, 5) > 0) near = true; if (h > high) high = h; if (h < low) low = h; }
          if (!near && (wall + (up * GREAT) / 2 > high + 0.03 || wall - (down * GREAT) / 2 < low - 0.03)) slabs += 1;
          // (The next place of the same wall: across the way it is crossed here.)
          for (const w of [-1, 1]) { const X = x + v * w, Y = y + u * w; if (near || at(X, Y, 5) > 0 || step(at(X, Y, 0)) === step(at(X + u, Y + v, 0))) continue; ends += 1; if (tall - (at(X, Y, 1) + at(X, Y, 2)) / 2 > 0.25) cut += 1; }
        }
      } }
      parentPort.postMessage({ bad: of < 100 || slabs > of * 0.02 || cut > ends * 0.01, say: `${of} places of walls: ${slabs} stand taller than the land climbs there; of ${ends} steps along a wall ${cut} lose over a quarter of a step at once` });
    } else if (job === 'joints') {
      let most = 0;
      for (let line = 0; line < 200; line += 1) { const a = line * 2.4, z = 1 - (2 * line + 1) / 200, r = Math.sqrt(1 - z * z); let run = 0, was = NaN; for (let s = 0; s < 400; s += 1) { const b = a + (s * 0.0005) / r, id = NET.blockAt(Math.cos(b) * r, Math.sin(b) * r, z); if (id === was) { run += 0.0005; if (run > most) most = run; } else run = 0; was = id; } }
      parentPort.postMessage({ bad: most > 0.02, say: `the longest way through one block of rock, where a band runs on unbroken: ${most.toFixed(4)} radii (at most 0.02)` });
    } else if (job === 'rock') {
      NET.SETTLING.on = true;
      const out = []; let bad = false;
      for (const [k, n] of SPOTS) { const { w } = worldOf(L, k, n), map = open(w), most = Math.max(12, 2.8 * middleOf(w)); let land = 0, rock = 0, steep = 0, soft = 0;
        for (const p of [...places, [4, 30, 30], [4, 49, 52]]) { const { t, wt } = map(...p, true), K = (NET.SETTLING.is = 1, NET.kindsOf(wt, t, 1, 1)); for (let q = 0; q < 289; q += 1) { const b = K[q], B = L.G_BIOME; if (b <= B.SEA_ICE) continue; land += 1; if (b === B.ROCK) rock += 1; if (b === B.SNOW || b === B.ICE || b === B.DUNES) continue; if (Math.hypot(t.slope[q * 3], t.slope[q * 3 + 1], t.slope[q * 3 + 2]) > most) { steep += 1; if (b !== B.ROCK) soft += 1; } } }
        out.push(`${k} ${n}: ${((100 * rock) / land).toFixed(1)}% of the land is bare rock; of ${steep} steep places ${soft} are soft`); if (soft > steep * 0.05) bad = true; }
      parentPort.postMessage({ bad, say: out.join('; ') });
    } else if (job === 'maps') {
      let worst = 0, sides = 0, stand = 0;
      for (const [k, n] of [['temperate', 0], ['temperate', 3], ['desert', 4], ['ice', 0]]) {
        const map = open(worldOf(L, k, n).w);
        for (const [f, i, j] of [[4, 30, 30], [4, 49, 52], [2, 20, 40], [0, 33, 12], [5, 10, 31]]) {
          const A = map(f, i, j).of, B = map(f, i + 1, j).of;
          sides += 1;
          for (let y = REACH - 1; y < REACH + TL.TILE + 1; y += 1) for (const x of [-1, 0, 1]) for (const c of [0, 1, 2]) { const p = (y * WIDE + REACH + TL.TILE - 1 + x) * SAYS + c, q = (y * WIDE + REACH + x) * SAYS + c; if (c === 1 && A[p] > 0.5) stand += 1; worst = Math.max(worst, Math.abs(Math.max(0, A[p]) - Math.max(0, B[q]))); }
        }
      }
      parentPort.postMessage({ bad: worst > 0.02 || stand < 50, say: `two maps along the side they share differ by at most ${worst.toFixed(4)} (${sides} sides, ${stand} places on them where steps stand)` });
    } else {
      const rows = [], worlds = kind ? [0, 1, 2, 3].map((n) => [kind, n]) : [['temperate', 0], ['temperate', 1], ['desert', 4]];
      let level = 0, flat = 0;
      for (const [k, n] of worlds) {
        let w;
        try { w = worldOf(L, k, n).w; } catch { continue; }
        const map = open(w);
        let land = 0, stands = 0, rock = 0, soil = 0;
        for (let m = 0; m < 14; m += 1) {
          const A = map(m % 6, 6 + ((m * 37) % 52), 6 + ((m * 23) % 52)).of;
          for (let y = REACH; y < REACH + TL.TILE - 1; y += 1) for (let x = REACH; x < REACH + TL.TILE - 1; x += 1) {
            const o = (y * WIDE + x) * SAYS, h = A[o];
            if (h <= 0.001 || A[o + 5] > 0) continue;
            land += 1;
            let slope = 0; // (The same five by five the map itself reads.)
            for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) slope += A[((y + b) * WIDE + x + a) * SAYS + 4] / 25;
            if (slope < 2.1) { level += 1; if (A[o + 1] > 0.02) flat += 1; }
            if (A[o + 1] < 0.5) continue;
            stands += 1;
            const s = (v) => Math.floor(v / GREAT + 0.5);
            if (s(h) !== s(A[o + SAYS]) || s(h) !== s(A[o + WIDE * SAYS])) { if (A[o + 3] > 0.45) rock += 1; else soil += 1; }
          }
        }
        rows.push({ k, n, middle: middleOf(w), stands: (100 * stands) / Math.max(1, land), rock: (100 * rock) / Math.max(1, land), soil: (100 * soil) / Math.max(1, land) });
      }
      const most = kind === 'desert' ? 15 : kind === 'ice' ? 100 : 5;
      if (job === 'share') parentPort.postMessage({ bad: rows.some((r) => r.rock > most) || rows.every((r) => r.stands < 0.5), say: `${kind}, % of the dry land: ${rows.map((r) => `world ${r.n} (middle slope ${r.middle.toFixed(1)}): carries steps ${r.stands.toFixed(0)}, a rock wall within 0.002 of it ${r.rock.toFixed(1)}, a grassed bank ${r.soil.toFixed(1)}`).join('; ')}${kind === 'ice' ? ' (no limit set)' : ` (rock at most ${most})`}` });
      else parentPort.postMessage({ bad: flat > level * 0.005 || level < 500, say: `level ground that carries a step: ${flat} of ${level} places` });
    }
  }
}
