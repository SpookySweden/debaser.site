// THE NEW GROUND, piece A (docs/lanes/new-ground/BRIEF.md part 7): the net draws film 4's three flights calmly, stands still at rest, and stays within its number of pieces. Under a minute.
//   node Temp/check-new-ground.cjs            the net as it is (three flights, at rest, the pieces)
//   node Temp/check-new-ground.cjs --plants   ...and each planted fault (Temp/new-ground/plants.cjs), which must be seen red
// POP and BLINK in % of the land, WALKED in % of the edges, by STEADY's meter (Temp/new-ground/meter.cjs). `ALLOWED`: where the net misses the brief's limit today; written in REPORT-B.md, and here so that it gets no worse.
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const path = require('node:path');
const PLANTED = process.argv.includes('--plants');
const LIMIT = [[0.9, 0.05, 3.5], [1.0, 0.1, 4], [0.8, 0.1, 2], [0.25, 0.03, 2]];
const ALLOWED = require('./new-ground/allowed.json');
// (And no worse than it was when this was written: `now.json`, from `--mark`; the drawing is the same every time. By a tenth, at least a tenth of a point.)
const NOW = require('./new-ground/now.json');
// (Since B no level line is drawn: A had 13 and 11 on green, 7 and 8.5 on sand, half of it rings.)
const DRAWN = { green: [5.5, 3.7], sand: [1.2, 0.7] }; // (Near the ground, moving and sliding: an empty picture must not pass.)
const MOST_PIECES = 12000;
const LINE = 18; // (Rows: a line one cell wide on the ground longer than this is a seam. A cliff seen from its edge gives 15; the planted seam 70.)
// (Since B: the plants of walls and of steps that split are gone with the steps; the light's own plants are in new-ground/crumbs.cjs.)
const FLIGHTS = { 'gap closed at once': 'green', 'maps swapped at once': 'green', 'night by a switch': 'evening' };
if (!isMainThread) {
  const { load, fly } = require('./terrain-readable/lib.cjs');
  const L = load();
  L.FIN.READ.on = true;
  L.GROUND.on = true;
  if (workerData.job === 'rest') {
    const out = [];
    for (const [kind, nth, away] of [['temperate', 0, 1.012], ['desert', 4, 1.5]]) {
      let first = null, moved = 0;
      fly(L, { kind, nth, away, path: 'still', frames: 241, every: 60, W: 384, H: 216, clouds: false }, (f) => { if (f.n < 180) return; if (first === null) { first = f.px.slice(); return; } for (let i = 0; i < first.length; i += 1) if (f.px[i] !== first[i]) moved += 1; });
      out.push(`${kind} ${away}: ${moved}`);
      if (moved > 0) out.bad = true;
    }
    parentPort.postMessage({ bad: out.bad === true, say: `at rest, cells that change in a second: ${out.join(', ')}` });
  } else {
    let most = 0, where = '';
    for (const [kind, nth, away] of [['temperate', 0, 1.012], ['temperate', 0, 1.05], ['temperate', 0, 2.2], ['desert', 4, 1.012], ['desert', 4, 1.5]]) fly(L, { kind, nth, away, path: 'drag', frames: 1, skip: 40, W: 384, H: 216, clouds: false }, () => { if (L.NET.COUNT.pieces > most) { most = L.NET.COUNT.pieces; where = `${kind} ${away}`; } });
    parentPort.postMessage({ bad: most > MOST_PIECES || most < 1000, say: `the most pieces in a picture: ${most} (${where}; at most ${MOST_PIECES})` });
  }
} else {
  const { spawn } = require('node:child_process');
  const fs = require('node:fs'), os = require('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'new-ground-'));
  const num = (s) => s.split(' / ').map(Number);
  const flown = (clips, plant, name) => new Promise((done) => { const c = spawn(process.execPath, [path.join(__dirname, 'new-ground', 'run.cjs'), dir, '--clips', clips, '--plants', plant, '--name', name], { stdio: ['ignore', 'ignore', 'inherit'] }); c.on('close', () => done(JSON.parse(fs.readFileSync(path.join(dir, `rows-${name}.json`), 'utf8')))); });
  /** What a flight breaks: every limit it goes over. */
  const broken = ({ row, all }) => {
    const parts = [row['orbit to 0.3'], row['0.3 to 0.05'], row['under 0.05, moving down or up'], row['slide low down']].map(num), walk = [row['walked: >0.3'], row['0.3-0.05'], row['<0.05'], row['slide']].map((s) => parseFloat(s));
    const out = [];
    parts.forEach((p, n) => { const own = ALLOWED[row.clip]?.[n] ?? LIMIT[n]; [p[0], p[1], walk[n]].forEach((x, k) => { if (x > Math.max(own[k], LIMIT[n][k])) out.push(`${['pop', 'blink', 'walked'][k]} ${x} over ${Math.max(own[k], LIMIT[n][k])} (${['orbit', '0.3 to 0.05', 'under 0.05', 'sliding'][n]})`); }); if (n > 1 && DRAWN[row.clip] && p[3] < DRAWN[row.clip][n - 2]) out.push(`only ${p[3]}% drawn (${n === 2 ? 'under 0.05' : 'sliding'})`); });
    const line = all.reduce((a, x) => (x.line > a.line ? x : a), { line: 0 });
    if (line.line > LINE) out.push(`a line one cell wide, ${line.line} rows long (picture ${line.n})`);
    const now = NOW[row.clip];
    if (now !== undefined && !process.argv.includes('--mark')) marks({ row, all }).forEach((x, k) => { if (x > now[k] * 1.1 + 0.1) out.push(`${MARKS[k]}: ${x}, was ${now[k]}`); });
    return out;
  };
  /** A flight's own marks: each limit's number, the worst single picture, and the most columns left open in one. */
  const MARKS = [...['orbit', '0.3 to 0.05', 'under 0.05', 'sliding'].flatMap((h) => [`pop ${h}`, `walked ${h}`]), 'the worst picture', 'columns left open'];
  const marks = ({ row, all }) => [
    ...[['orbit to 0.3', 'walked: >0.3'], ['0.3 to 0.05', '0.3-0.05'], ['under 0.05, moving down or up', '<0.05'], ['slide low down', 'slide']].flatMap(([p, w]) => [num(row[p])[0], parseFloat(row[w])]),
    +Math.max(...all.map((x) => (100 * x.pop) / Math.max(1, x.ground))).toFixed(2), Math.max(...all.map((x) => x.missed)),
  ];
  const by = (job) => new Promise((done) => new Worker(__filename, { workerData: { job } }).on('message', done).on('error', (e) => done({ bad: true, say: String(e) })));
  (async () => {
    let red = 0;
    const say = (bad, text) => { if (bad) red += 1; console.log(`${bad ? 'RED' : 'ok '} ${text}`); };
    if (!PLANTED) {
      const [rows, rest, pieces] = await Promise.all([flown('green,sand,evening', 'new', 'new'), by('rest'), by('pieces')]);
      for (const r of rows) { const b = broken(r); say(b.length > 0, `${r.row.clip}: ${b.length ? b.join('; ') : 'inside its limits'}  [${Object.values(r.row).slice(2).join(' | ')}]`); }
      if (process.argv.includes('--mark')) fs.writeFileSync(path.join(__dirname, 'new-ground', 'now.json'), JSON.stringify(Object.fromEntries(rows.map((r) => [r.row.clip, marks(r)])), null, 1) + '\n');
      say(rest.bad, rest.say);
      say(pieces.bad, pieces.say);
    } else {
      const names = Object.keys(FLIGHTS), jobs = names.map((n) => async () => { const rows = await flown(FLIGHTS[n], n, n.replace(/\W+/g, '-')); const b = broken(rows[0]); say(b.length === 0, `planted "${n}" (${FLIGHTS[n]}): ${b.length ? 'seen: ' + b.join('; ') : 'NOT SEEN  [' + Object.values(rows[0].row).slice(2).join(' | ') + ']'}`); });
      const lane = async () => { while (jobs.length) await jobs.shift()(); };
      await Promise.all([lane(), lane(), lane(), lane()]);
    }
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(red ? `${red} RED` : 'ALL OK');
    process.exit(red ? 1 : 0);
  })();
}
