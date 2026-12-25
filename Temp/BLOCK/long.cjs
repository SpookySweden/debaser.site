/* The longest pictures, with the helper on a thread of its own as on the page: the sky without the block, and the block at rest, slid and turning; each with its number. Runs on live as well.
 * [--size 600x323] [--skies 3] [--only sky,slid] */
'use strict';
const os = require('node:os'); if (os.hostname().toUpperCase() === 'SERVER') process.exit(2);
const path = require('node:path'), { Worker, isMainThread, parentPort } = require('node:worker_threads'), { block, sky } = require('./run.cjs');
if (!isMainThread) { const e = block(), handle = e.T.makeBlockHelper(); parentPort.on('message', (asked) => { const { reply, transfer } = handle(asked); parentPort.postMessage(reply, transfer); }); return; }
const { PerformanceObserver } = require('node:perf_hooks'), opt = (k, o) => (process.argv.includes(`--${k}`) ? process.argv[process.argv.indexOf(`--${k}`) + 1] : o), [w, h] = opt('size', '600x323').split('x').map(Number), ms = () => performance.now(), only = opt('only', 'sky,rest,slid,turning').split(',');
globalThis.MADE = []; const tag = (name) => `globalThis.MADE.push('${name}');`;
const tags = { 'block-room.ts': [['function layList(', 'laid'], ['function goOver(', 'set going'], ['export function depthOf(', 'depth read'], ['function sortList(', 'sorted'], ['function growList(', 'grown'], ['function dyeSheet(', 'dyed'], ['export function makeReady(', 'made ready']], 'block-slid.ts': [['export function newSlid(', 'ROOM FOR THE SLIDE']] };
const e = block((file, s) => { for (const [from, name] of tags[path.basename(file)] ?? []) { const i = s.indexOf(from); if (i < 0) continue; const j = s.indexOf('{\n', s.indexOf('): ', i)); s = s.slice(0, j + 2) + tag(name) + s.slice(j + 2); } return s; });
const { B, V, BLOCK } = e, gcs = []; new PerformanceObserver((list) => { for (const g of list.getEntries()) gcs.push([g.startTime, g.duration]); }).observe({ entryTypes: ['gc'] });
let workers = 0; e.T.registerBlockThread(() => { workers += 1; const real = new Worker(__filename); real.unref(); const like = { onmessage: null, onerror: null, terminate: () => real.terminate(), postMessage: (asked) => real.postMessage(asked) }; real.on('message', (data) => like.onmessage?.({ data })); real.on('error', (err) => { console.log('## HELPER', String(err)); process.exit(1); }); return like; });
const tick = () => new Promise((go) => setImmediate(go)), rest = (t) => new Promise((go) => setTimeout(go, t));
(async () => {
  for (const what of only) { const long = [], all = [];
    for (let s = 0; s < Number(opt('skies', 3)); s += 1) {
      const run = sky(e, { f: 0.3 + s * 0.1, n: 463 + s, w, h, solids: [{ x0: 0, y0: h - 23, x1: w, y1: h }], ...(what === 'sky' ? { engine: V.surveyEngine } : {}) }); run.step(2); run.act(what === 'sky' ? 'survey' : BLOCK.on); const b = B.blockOf(run.state);
      for (let k = 0; k < 4000 && b !== undefined && b.places === null; k += 1) { run.step(1); await rest(5); }
      // (Sixty pictures a second, as the clock of the bench has it: the thread gets the time it would have.)
      for (let k = 0; k < 500; k += 1) { run.step(1); run.draw(); if (k % 4 === 0) await rest(4); else await tick(); }
      if (what === 'turning') run.act(BLOCK.turn);
      for (let k = 0; k < 1700; k += 1) { if (what === 'slid' || what === 'sky') run.env.pointer = { x: 60 + (k % 200), y: 80 + ((k * 7) % 60), down: k % 200 !== 199 }; const places = b?.places; globalThis.MADE.length = 0; const t = ms(); run.step(1); run.draw(); const t2 = ms(); if (k >= 100) { all.push(t2 - t); long.push({ s, k, t, t2, ms: t2 - t, comes: b?.places !== places, made: [...globalThis.MADE] }); } if (k % 4 === 0) await rest(4); else await tick(); }
    }
    await rest(20); all.sort((a, c) => a - c); const at = (q) => all[Math.min(all.length - 1, Math.floor(all.length * q))].toFixed(1);
    console.log(`## ${what}: middle ${at(0.5)}, one in twenty ${at(0.95)}, one in a hundred ${at(0.99)}, one in a thousand ${at(0.999)}, longest ${at(1)}`);
    for (const r of long.sort((a, c) => c.ms - a.ms).slice(0, 9)) { const g = gcs.filter(([a, d]) => a + d > r.t && a < r.t2).reduce((a, [, d]) => a + d, 0); console.log(`##   ${r.ms.toFixed(1)}: sky ${r.s}, picture ${r.k} (${r.k % 200} of the pull)${g > 0.3 ? `, clearing up ${g.toFixed(1)}` : ''}${r.comes ? ', next answer in use' : ''}; ${[...new Set(r.made)].join(', ')}`); }
  }
  console.log(`## (${workers} helpers)`); process.exit(0);
})();
