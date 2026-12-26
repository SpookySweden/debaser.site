// WHAT A VISITOR WITH THE KEY SEES, another tree beside this one: the page's own camera over the prepared landing at ten heights, those of the land's board and 40 m (it can't look down as the board's last one does). node Temp/fly-the-land/landing.cjs <the other tree> <out folder> [views, by name]
// Two files a view (was, now) and their cells held against each other; side by side, with the hour held: a sixtieth of a second a picture up to twenty seconds, so sky and clouds are the same too.
const fs = require('node:fs'), path = require('node:path'), C = require('../check-fly-the-land.cjs'), { open } = require('./see.cjs'), { png } = require('../world-ladder/lib.cjs'), [other, out, ...only] = process.argv.slice(2);
const VIEWS = [['ball', 8.9e6], ['map', 1.8e6], ['coast', 1.6e5], ['country', 15000], ['three', 3000], ['mountains', 700], ['valley', 160], ['seventeen', 17], ['bank', 1.7], ['forty', 40]].filter(([n]) => only.length === 0 || only.includes(n));
(async () => {
  fs.mkdirSync(out, { recursive: true }); const S = await C.serve({ was: path.resolve(other), now: C.ROOT }), got = {};
  await Promise.all(['was', 'now'].map(async (tree) => {
    const B = await C.browser();
    const T = await open({ w: 600, h: 323, tree, S, B, hour: 20000 }); const r = await T.ask('ready', { things: true }); if (!r.land) throw new Error(`${tree}: no land: ${r.words.at(-1)}`);
    for (const [name, up, turn = 0] of VIEWS) { await T.ask('at', { up, turn }); const w = await T.ask('whole', { most: 300 }); await T.ask('steps', { n: up < 400 ? 90 : 12, hold: 0.1 }); const s = await T.ask('say'); if (!s.land) throw new Error(`${tree} ${name}: the land is gone`); const px = await T.cells(); (got[name] ??= {})[tree] = px; png(path.join(out, `${name}-${tree}.png`), px, 600, 323); console.log(tree, name, 'up', s.up?.toFixed(1), 'looking', (await T.ask('eye')).eye.ahead.map((v) => v.toFixed(2)).join(' '), 'faces', s.faces, 'waiting', s.waiting, w.failed ?? '', T.wrong.slice(0, 1).join('')); }
    await T.close(); await B.close();
  }));
  for (const [n, { was, now }] of Object.entries(got)) { let six = 0, any = 0, most = 0; for (let k = 0; k < was.length; k += 3) { const d = Math.max(Math.abs(was[k] - now[k]), Math.abs(was[k + 1] - now[k + 1]), Math.abs(was[k + 2] - now[k + 2])); if (d > 0) any += 1; if (d > 6) six += 1; most = Math.max(most, d); } console.log(`${n}: ${any} cells of ${was.length / 3} differ, ${six} by more than 6 steps, the most ${most}`); }
  S.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
