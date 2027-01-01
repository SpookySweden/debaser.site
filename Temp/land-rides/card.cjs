/* eslint-disable */
// @serial: a stopwatch on a REAL graphics card. The new land (?land=1), main beside this tree, by the page's own camera over the prepared landing: one fall from orbit to the ground, each picture timed, and stills at ten heights side by side.
//   node Temp/land-rides/card.cjs [--was origin/main] [--pictures 900] --shots Temp/land-rides/card-out      Nothing beside it.
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync } = require('node:child_process');
const C = require('../check-fly-the-land.cjs'), { open } = require('../fly-the-land/see.cjs'), { png } = require('../world-ladder/lib.cjs'), chrome = require('../round-ground/player.cjs').chromium, { findChrome } = require('../../scripts/browser.cjs');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const was = arg('--was', 'origin/main'), pictures = +arg('--pictures', 900), out = path.resolve(arg('--shots', 'Temp/land-rides/card-out')), W = 600, H = 323;
const VIEWS = [['ball', 8.9e6], ['map', 1.8e6], ['coast', 1.6e5], ['country', 15000], ['three', 3000], ['mountains', 700], ['valley', 160], ['seventeen', 17], ['bank', 1.7], ['forty', 40]];
const FALL = `const took = [], waited = []; S.dt = 1 / 60;
for (let i = 0; i < more.n; i += 1) { await DO.at({ up: more.from * Math.pow(more.to / more.from, i / (more.n - 1)) }); S.dt = 1 / 60; const t = performance.now(); step(); took.push(performance.now() - t); await rest(1); waited.push(S.round ? S.round.told.waiting : 0); }
return { took, waiting: waited.filter((x) => x > 0).length };`;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  // (The other tree's own files, by git alone.)
  const old = fs.mkdtempSync(path.join(os.tmpdir(), 'land-card-was-')), git = (a, input) => execFileSync('git', ['-C', C.ROOT, ...a], { input, maxBuffer: 1 << 30 });
  const names = git(['ls-tree', '-r', '--name-only', was, '--', 'app', 'public/land']).toString().split('\n').filter(Boolean), all = git(['cat-file', '--batch'], names.map((n) => `${was}:${n}\n`).join(''));
  for (let o = 0, i = 0; i < names.length; i += 1) { const end = all.indexOf(10, o), bytes = Number(all.subarray(o, end).toString().split(' ')[2]), to = path.join(old, names[i]); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, all.subarray(end + 1, end + 1 + bytes)); o = end + 2 + bytes; }
  const S = await C.serve({ was: old, now: C.ROOT }), got = {};
  try {
    for (const tree of ['was', 'now']) {
      const B = await chrome.launch({ executablePath: findChrome(), args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
      const page = await B.newPage(); await page.goto('about:blank');
      const card = await page.evaluate(() => { const g = new OffscreenCanvas(4, 4).getContext('webgl2'); if (!g) return 'none'; const e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unnamed'; });
      await page.close();
      console.log(`${tree}: the card is ${card}`);
      if (/swiftshader|basic render|none/i.test(card)) throw new Error('this is no real card: nothing here is worth timing');
      const T = await open({ w: W, h: H, tree, S, B, hour: 20000, land: 'card' }), r = await T.ask('ready', { things: true, most: 200000 });
      if (!r.land) throw new Error(`${tree}: no land: ${r.words.at(-1)}`);
      await T.ask('at', { up: 8.9e6 }); await T.ask('whole', { most: 300 });
      const fall = await T.ask('run', { code: FALL, with: { n: pictures, from: 8.9e6, to: 40 } });
      const t = [...fall.took].sort((a, b) => a - b), at = (q) => t[Math.min(t.length - 1, Math.floor(t.length * q))];
      console.log(`${tree}: FALL ${pictures} pictures: middle ${at(0.5).toFixed(1)} ms, one in twenty ${at(0.95).toFixed(1)}, the most ${at(1).toFixed(0)}, over 35 ms ${t.filter((x) => x > 35).length}, over 100 ms ${t.filter((x) => x > 100).length}; pictures with land still waited for ${fall.waiting}`);
      for (const [name, up] of VIEWS) { await T.ask('at', { up }); const w = await T.ask('whole', { most: 300 }); await T.ask('steps', { n: up < 400 ? 90 : 12, hold: 0.1 }); const s = await T.ask('say'); if (!s.land) throw new Error(`${tree} ${name}: the land is gone`); (got[name] ??= {})[tree] = await T.cells(); console.log(`${tree}: ${name}, faces ${s.faces}, waiting ${s.waiting}${w.failed ? `, FAILED ${w.failed}` : ''}`); }
      if (T.wrong.length) console.log(`${tree}: the page said: ${T.wrong.slice(0, 3).join(' | ').slice(0, 600)}`);
      await T.close(); await B.close();
    }
    // Side by side: main left, this tree right.
    for (const [name, both] of Object.entries(got)) { const gap = 6, wide = W * 2 + gap, px = Buffer.alloc(wide * H * 3, 255); for (let y = 0; y < H; y += 1) { both.was.copy(px, y * wide * 3, y * W * 3, (y + 1) * W * 3); both.now.copy(px, (y * wide + W + gap) * 3, y * W * 3, (y + 1) * W * 3); } png(path.join(out, `${name}.png`), px, wide, H); }
    console.log(`stills: ${out} (left main, right this tree)`);
  } finally { S.close(); fs.rmSync(old, { recursive: true, force: true }); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
