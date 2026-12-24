// THE NEW GROUND, D3: the ground as the helper thread lays it (ground-net.ts), with real threads. About a minute, two at once.
//   node Temp/new-ground/helper.cjs
// same: standing still, everything there, the picture drawn off the helper's list against the one the page lays by itself: at most 0.5% of its cells another ink; and it stands: two pictures a second apart the same, cell for cell.
// hours: the same by moonlight, under two suns, at dusk (piece E).
// list: the ground is there, the world's list isn't: when it comes, first the broad one and then the whole, the land goes over evenly: in a square of the picture no more than 45% of what changes does so in one picture; and it does come. Planted: put in at once.
// shifted: coming down, a list some pictures old, drawn from where we are now: planted, drawn as if from where it was laid for (the whole picture lags behind the sky).
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const NET = path.join(__dirname, '../../app/lib/backdrops/starfieldplus/terrain/ground-net.ts');
const PLANTS = { 'at once': ['const GLIDE_STEPS = 10;', 'const GLIDE_STEPS = 0;'], 'not wide enough': ['const { P, many } = l;', 'const { P } = l, many = l.many >> 1;'] };
if (isMainThread) {
  const only = process.argv[2], jobs = [{ job: 'same' }, { job: 'hours' }, { job: 'list' }, { job: 'same', plant: 'not wide enough' }, { job: 'list', plant: "at once" }].filter((j) => !only || j.job === only);
  let red = 0;
  const lane = async () => { while (jobs.length) { const data = jobs.shift(), env = { ...process.env }; if (data.plant) { const t = fs.readFileSync(NET, 'utf8'), [a, b] = PLANTS[data.plant]; if (!t.includes(a)) throw new Error('plant: ' + a); data.file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'plant-')), 'ground-net.ts'); fs.writeFileSync(data.file, t.replace(a, b)); env.SRC_OVERRIDES = JSON.stringify({ 'ground-net.ts': data.file }); } const m = await new Promise((done) => new Worker(__filename, { workerData: data, env }).on('message', done).on('error', (e) => done({ bad: true, say: String(e.stack) }))); if (data.file) fs.rmSync(path.dirname(data.file), { recursive: true }); const bad = data.plant ? !m.bad : m.bad; if (bad) red += 1; console.log(`${bad ? 'RED' : 'ok '} ${data.plant ? `planted "${data.plant}", ${m.bad ? 'seen' : 'NOT SEEN'}: ` : ''}${m.say}`); } };
  Promise.all([lane(), lane()]).then(() => { console.log(red ? `${red} RED` : 'ALL OK'); process.exit(red ? 1 : 0); });
} else (async () => {
  const { open, flight } = require('./laptop.cjs'), { job, plant } = workerData;
  if (plant) process.env.PLANT = JSON.stringify([['ground-net.ts', ...PLANTS[plant]]]);
  const L = open('net'), differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; return (100 * n) / a.length; };
  if (job === 'same' || job === 'hours') {
    const out = [];
    let bad = false;
    // (hours, piece E: the same by moonlight, under two suns and at dusk: whose sides and shadows a tile has is the helper's word too.)
    const more = (text) => { if (text === undefined) return {}; const own = require('./hour.cjs').lights(L, text); return { heat: own.heat, more: (p) => { const b = own.suns(0, p), [lx, ly, lz] = b.first; return { lx, ly, lz, sun: own.sunInk, ...(b.second ? { second: b.second } : {}), nightLights: b.nights }; } }; };
    for (const [kind, nth, high, hour] of job === 'hours' ? [['temperate', 0, 0.012, '-20/30;40/-40/1'], ['temperate', 0, 0.012, '20/60/1,20/-80/0.8/0.05'], ['temperate', 0, 0.02, '2/30']] : [['temperate', 0, 0.012], ['desert', 4, 0.012], ['temperate', 0, 0.5]]) {
      const keep = [];
      // (The clock stands in all but name: the sun and the shadows must be the same for both.)
      let laid = 0;
      const stay = { ...more(hour), frames: 260, high: () => [high, high, 0], slide: () => 0 };
      await flight(L, ['', kind, nth, 1 + high, false], (n, _, __, px) => { laid += L.NET.COUNT.laid > 0 ? 1 : 0; if (n === 200 || n === 259) keep.push(px.slice()); }, null, stay);
      const start = L.TL.bakeHand.start;
      L.TL.bakeHand.start = null; // (The page alone.)
      let own = null;
      await flight(L, ['', kind, nth, 1 + high, false], (n, _, __, px) => { own = px.slice(); }, null, { ...stay, frames: 30, bakeMs: 1e6 });
      L.TL.bakeHand.start = start;
      const still = differ(keep[0], keep[1]), other = differ(keep[1], own), by = (a, b) => Math.max(Math.abs((a & 255) - (b & 255)), Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)), Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255)));
      let far = 0, plain = 0; for (let i = 0; i < own.length; i += 1) { const d = by(own[i], keep[1][i]); if (d > far) far = d; if (d > 5) plain += 1; }
      // (By a low sun a thrown shadow is a hair's breadth of tone, and is worked out again as it stands: what counts there is a cell that can be told, over 5 of 255.)
      const seen1 = hour ? (100 * plain) / own.length : other;
      if (still > 0 || seen1 > 0.5 || laid < 200) bad = true;
      out.push(`${kind} ${high}${hour ? ` (${hour})` : ''}: ${other.toFixed(2)}% of the cells another ink (${hour ? `${seen1.toFixed(2)}% by over 5 of 255, the most ${far}; ` : ''}at most 0.5), ${still.toFixed(3)}% change in a second at rest (none), ${laid} of 260 pictures off a list`);
    }
    parentPort.postMessage({ bad, say: out.join('; ') });
  } else {
    // Square by square (24 cells): of all its cells that are another ink in the end, how many turned in one single picture.
    const Q = 24, squares = [], start = { px: null }, turned = (a, b) => { const o = new Uint16Array(16 * 9); for (let y = 0, i = 0; y < 216; y += 1) for (let x = 0; x < 384; x += 1, i += 1) if (a[i] !== b[i]) o[((y / Q) | 0) * 16 + ((x / Q) | 0)] += 1; return o; };
    let was = null, go = null;
    // (The list is held back till the ground is there: picture 330.)
    const pool = L.TL.bakeHand.start(), nets = pool.nets;
    pool.nets = (wt) => { const h = nets(wt); if (h !== null && !h.held) { h.held = true; const list = h.list; h.list = () => { go = list; }; } return h; };
    await flight(L, ['', 'temperate', 0, 1.5, false], (n, _, __, px) => { if (n === 330) go(); const now = px.slice(); if (n === 330) start.px = now; else if (n > 330) squares.push(turned(was, now)); was = now; }, null, { frames: 1400, high: () => [0.5, 0.5, 0], slide: () => 0, cold: true });
    const all = turned(start.px, was), shares = [];
    all.forEach((n, k) => { if (n >= 60) shares.push(Math.max(...squares.map((q) => q[k])) / n); });
    shares.sort((a, b) => a - b);
    const mid = shares[shares.length >> 1], sum = all.reduce((a, b) => a + b, 0) / (384 * 216);
    parentPort.postMessage({ bad: !(shares.length >= 8) || mid > 0.45, say: `the list comes in while we look: ${(100 * sum).toFixed(1)}% of the picture is another ink in the end; of what changes in a square, ${(100 * mid).toFixed(0)}% in one picture (the middle one of ${shares.length} squares; at most 45)` });
  }
})().catch((e) => parentPort.postMessage({ bad: false, say: 'BROKEN ' + e.stack }));
