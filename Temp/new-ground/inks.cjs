// THE NEW GROUND, piece D: the inks (FITS.md, 2 and 8) and a lake is a lake at every height. About a minute, four at once.
//   node Temp/new-ground/inks.cjs [--only table,suns,land,list]
// table: over every living world there is, and a hundred suns: fresh water at least 1.6 times lighter or darker than all that lives, always blue; grass, broadleaf and needle wood a step apart; the borders between what doesn't live. suns: leaves turn with the sun as the brief says.
// land: coming down, no large piece of ground is lost or comes from nowhere (three at the most: `LAND`). list: in the list itself (ground-kinds.ts) every piece of a map is there on the next two finer ones, and none comes: not one.
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const { spawnSync } = require('node:child_process');
const path = require('node:path'), os = require('node:os'), fs = require('node:fs');
const PLANTS = require('./plants.cjs');
const LAND = 3; // (Of a world's four hundred to a thousand pieces so many may be lost, and so many come: a piece half behind a hill is counted now and then.)
if (isMainThread) {
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : ['table', 'suns', 'land', 'list'];
  const jobs = [{ job: 'land', world: 'temperate:0' }, { job: 'land', world: 'temperate:2' }, { job: 'land', world: 'desert:4' }, { job: 'land', world: 'temperate:9' }, { job: 'list', world: 'temperate:0' }, { job: 'list', world: 'temperate:0', plant: 'broad maps ask by themselves' }, { job: 'land', world: 'temperate:9', plant: 'no list' }, { job: 'table' }, { job: 'table', plant: 'one water for all' }, { job: 'suns' }, { job: 'suns', plant: 'one sun for all' }].filter((j) => only.includes(j.job));
  let red = 0;
  const lane = async () => { while (jobs.length) { const data = jobs.shift(); const m = await new Promise((done) => new Worker(__filename, { workerData: data }).on('message', done).on('error', (e) => done({ bad: true, say: String(e.stack) }))); const bad = data.plant ? !m.bad : m.bad; if (bad) red += 1; console.log(`${bad ? 'RED' : 'ok '} ${data.plant ? `planted "${data.plant}", ${m.bad ? 'seen' : 'NOT SEEN'}: ` : ''}${m.say}`); } };
  Promise.all([lane(), lane(), lane(), lane()]).then(() => { console.log(red ? `${red} RED` : 'ALL OK'); process.exit(red ? 1 : 0); });
} else if (workerData.job === 'land') {
  const { world, plant } = workerData, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kept-'));
  const out = spawnSync(process.execPath, [path.join(__dirname, 'kept.cjs'), dir, world, plant ?? ''], { encoding: 'utf8' }).stdout;
  fs.rmSync(dir, { recursive: true, force: true });
  let lost = 0, of = 0, came = 0, big = 0;
  for (const line of out.split('\n')) {
    const a = [...line.matchAll(/'(\d+) of (\d+) lost/g)], b = [...line.matchAll(/'(\d+) of (\d+)'/g)];
    if (a.length === 0) continue;
    for (const m of a.slice(0, 2)) { lost += Number(m[1]); of += Number(m[2]); } // (Land and water; cliffs are great.cjs's.)
    for (const m of b) { came += Number(m[1]); big += Number(m[2]); }
  }
  parentPort.postMessage({ bad: of < 50 || lost > LAND || came > LAND, say: `coming down on ${world}: ${lost} of ${of} large pieces of land and water lost (at most ${LAND}), ${came} of ${big} come from nowhere (at most ${LAND})` });
} else if (workerData.job === 'list') {
  const { load, worldOf } = require('../terrain-readable/lib.cjs');
  const L = load({ bare: true, plants: [...(PLANTS[workerData.plant] ?? []), ['ground-net.ts', "import { hueOf, shareAt } from './hue';", "import { hueOf, shareAt } from './hue';\nexport { listSteps, across } from './ground-kinds';"]] });
  const [kind, nth] = workerData.world.split(':'), { w } = worldOf(L, kind, Number(nth)), wt = L.TL.makeWorldTiles(w, true), from = performance.now(), steps = L.NET.listSteps(w, wt.rivers);
  let step; do step = steps.next(); while (!step.done);
  const ms = performance.now() - from, { maps } = step.value, id = (b) => (b <= L.G_BIOME.SHELF ? 0 : b);
  const pieces = (A, m) => { const seen = new Uint8Array(m * m), out = []; for (let i = 0; i < m * m; i += 1) { if (seen[i]) continue; const cells = [], pile = [i]; seen[i] = 1; while (pile.length) { const q = pile.pop(), x = q % m; cells.push(q); for (const o of [x ? q - 1 : -1, x < m - 1 ? q + 1 : -1, q - m, q + m]) if (o >= 0 && o < m * m && !seen[o] && id(A[o]) === id(A[i])) { seen[o] = 1; pile.push(o); } } out.push({ b: id(A[i]), cells }); } return out; };
  /** The share of a piece's places (each `by` as fine on the other map) whose kind lies there, give or take a sample. */
  const there = (p, m, B, M, by) => { let ok = 0; for (const c of p.cells) { const x = Math.round((c % m) * by), y = Math.round(((c / m) | 0) * by); let is = 0; for (let v = -1; v <= 1 && !is; v += 1) for (let u = -1; u <= 1; u += 1) if (x + u >= 0 && y + v >= 0 && x + u < M && y + v < M && id(B[(y + v) * M + x + u]) === p.b) { is = 1; break; } ok += is; } return ok / p.cells.length; };
  let of = 0, lost = 0, big = 0, came = 0;
  for (let l = 1; l < maps.length - 1; l += 1) for (let d = 1; d <= 2 && l + d < maps.length; d += 1) for (let f = 0; f < 6; f += 1) {
    const m = L.NET.across(l), M = L.NET.across(l + d), A = maps[l][f], B = maps[l + d][f];
    for (const p of pieces(A, m)) if (p.cells.length >= 4) { of += 1; if (there(p, m, B, M, 2 ** d) < 0.5) lost += 1; }
    for (const p of pieces(B, M)) if (p.cells.length >= 4 * 4 ** d) { big += 1; if (there(p, M, A, m, 0.5 ** d) < 0.1) came += 1; }
  }
  parentPort.postMessage({ bad: of < 1000 || lost > 0 || came > big * 0.001, say: `the list of ${workerData.world}: ${lost} of ${of} pieces gone on the finer maps, ${came} of ${big} from nowhere; made in ${(ms / 1000).toFixed(1)} s on one thread, beside three others` });
} else {
  const { load, paletteOf } = require('../terrain-readable/lib.cjs');
  const L = load({ plants: [...(PLANTS[workerData.plant] ?? []), ['ground-net.ts', "import { hueOf, shareAt } from './hue';", "import { hueOf, shareAt } from './hue';\nexport { inksOf, under, contrast, lightOf, FRESH_AT } from './ground-inks';\nexport { paletteOf as ownPalette } from './palette';"]] });
  const { inksOf, under, contrast, lightOf, FRESH_AT } = L.NET, B = L.G_BIOME;
  const rgb = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  if (workerData.job === 'table') {
    const worst = {}, say = (name, x, least, where) => { if (worst[name] === undefined || x < worst[name].x) worst[name] = { x, least, where }; };
    const LIVING = ['GRASS', 'FOREST', 'BOREAL', 'TUNDRA', 'WETLAND', 'SAVANNA'];
    const judge = (ink, where) => {
      const fresh = ink(FRESH_AT);
      for (const k of LIVING) say(`fresh water, ${k.toLowerCase()}`, contrast(fresh, ink(B[k])), 1.6, where);
      if (!(fresh[2] > fresh[1] && fresh[1] > fresh[0])) say('fresh water is blue', 0, 1, where);
      say('grass, broadleaf', contrast(ink(B.GRASS), ink(B.FOREST)), 1.45, where);
      say('broadleaf, needle', contrast(ink(B.FOREST), ink(B.BOREAL)), 1.25, where);
      for (const [a, b, least] of [['ROCK', 'SNOW', 1.5], ['ROCK', 'ICE', 1.5], ['ROCK', 'SAND', 1.5], ['SAND', 'COLD_DESERT', 1.25], ['ICE', 'SNOW', 1.35], ['DEEP', 'SEA', 1.4], ['SEA', 'SHELF', 3]]) say(`${a}, ${b}`.toLowerCase(), contrast(ink(B[a]), ink(B[b])), least, where);
      say('fresh water, sand', contrast(fresh, ink(B.SAND)), 1.6, where);
      say('fresh water, snow', contrast(fresh, ink(B.SNOW)), 1.6, where);
    };
    let worlds = 0;
    const palette = paletteOf(L), all = L.Bo.makeBodies(L.systems);
    for (let k = 0; k < all.length && worlds < 400; k += 1) for (const b of all[k].bodies) {
      if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue;
      const w = L.T.makeWorld(b, all[k].suns[0]);
      if (!['temperate', 'ocean', 'ice', 'desert', 'eye'].includes(w.kind)) continue;
      const pal = L.G.huedPaletteOf?.(w, palette, { world: 0xffa0c0c0, sun: 0xffe0f0ff }) ?? (() => { const p = L.NET.ownPalette(w, palette, { world: 0xffa0c0c0, sun: 0xffe0f0ff }), o = new Uint32Array(p.length * 2); o.set(p, 0); o.set(p, p.length); return o; })();
      const inks = inksOf(w, pal, pal.length / 2 / Object.keys(B).length);
      judge((n) => rgb(inks[n]), `${w.kind}, sun ${w.sunHeat.toFixed(2)}`);
      worlds += 1;
    }
    const low = Object.entries(worst).filter(([, v]) => v.x < v.least - 0.02);
    const least = Object.entries(worst).filter(([n]) => n.startsWith('fresh water, ') && !/sand|snow/.test(n)).sort((p, q) => p[1].x - q[1].x)[0];
    parentPort.postMessage({ bad: low.length > 0 || worlds < 60, say: `${worlds} worlds; fresh water's worst neighbour among what lives: ${least[0]} ${least[1].x.toFixed(2)} (${least[1].where})${low.length ? `; TOO CLOSE: ${low.map(([n, v]) => `${n} ${v.x.toFixed(2)} under ${v.least} (${v.where})`).join('; ')}` : ''}` });
  } else {
    const hue = (c) => { const m = Math.max(...c), n = Math.min(...c), d = m - n || 1; const h = m === c[0] ? ((c[1] - c[2]) / d + 6) % 6 : m === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4; return h * 60; };
    const red = under(0.03).grass, orange = under(0.12).grass, ours = under(0.4).grass, hot = under(0.85).grass, bad = [];
    if (!(lightOf(red) < 0.08 && (hue(red) > 320 || hue(red) < 20))) bad.push('red sun');
    if (!(hue(orange) > 38 && hue(orange) < 62 && lightOf(orange) < 0.25)) bad.push('orange sun');
    if (!(hue(ours) > 80 && hue(ours) < 140)) bad.push('a sun like ours');
    if (!(hue(hot) > 50 && hue(hot) < 80 && lightOf(hot) > 0.4)) bad.push('hot sun');
    let jump = 0;
    for (let h = 0; h < 1; h += 0.01) for (const k of ['grass', 'broad', 'needle', 'fresh', 'rock']) { const a = under(h)[k], b = under(h + 0.01)[k]; jump = Math.max(jump, contrast(a, b)); }
    parentPort.postMessage({ bad: bad.length > 0, say: `leaves by their sun: red ${red}, orange ${orange}, ours ${ours}, hot ${hot}${bad.length ? `; NOT AS SAID: ${bad.join(', ')}` : ''}; two suns a hundredth apart differ by at most ${jump.toFixed(2)} times` });
  }
}
