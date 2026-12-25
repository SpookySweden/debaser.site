/*
 * THE SEAM: where the web under the map hands over to the way to one galaxy, and back (`toward-*.ts`, `under-pane.ts`, `web-throw.ts`; docs/lanes/the-seam/REPORT.md), in plain node, the page's own code at the journey's own place (cycle 500, minute 24, galaxy 8813), helpers' times set.
 * From one picture to the next, thirty a second, each held against the one before AS THE WHEEL CARRIED IT:
 *  two, five: from 100 million light-years in to 1.5 and out again, at two rolls a second and at five: the light by no more than 10 in 100 (five: 15), the threads where they were (at least 0.6 alike, nine tenths of them within 3 cells), never less than 20 in 100 cells lit;
 *  there: the same with the galaxy's row all made before one sets out, so that the hand-over is by width and not for want of pictures;
 *  long: four minutes of the hour gone by among its stars, and out: never a picture without web, light and threads as above;
 *  one: the two webs, each alone, where the one hands over to the other: the same cloth, at least 0.4 alike (0.07 to 0.1 as it was), a thread allowed a cell or two, and the light of neither over 1.5 times the other's;
 *  matter: leaves drawn in parts or afresh from their dots lay the same matter, within 6 in 100, wherever it lies thin or thick.
 *   node Temp/check-omega-seam.cjs [--only a,b] [--plant name] [--plants: each fault in turn]
 */
'use strict';
const { spawn } = require('node:child_process'), opt = (n, d = null) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
/** What is left out or put back (Temp/THE-SEAM/left.cjs), and the claim that has to see it. */
const PLANTS = { twice: 'matter', bend: 'one', own: 'one', widest: 'one', cuts: 'there', hurry: 'five', bare: 'five', leaps: 'two', sooner: 'long' };
const run = (args) => new Promise((done) => { let said = ''; const p = spawn(process.execPath, ['--max-old-space-size=4500', __filename, ...args]); p.stdout.on('data', (d) => { said += d; }); p.stderr.on('data', (d) => { said += d; }); p.on('close', (code) => done({ code, said })); });
/** Three at a time: each holds the web's runs. */
async function queue(list, each) { const todo = [...list]; await Promise.all([0, 1, 2].map(async () => { for (let it = todo.shift(); it !== undefined; it = todo.shift()) await each(it); })); }
if (process.argv.includes('--plants')) (async () => { let red = 0; await queue((opt('plants-only') ?? Object.keys(PLANTS).join()).split(','), async (n) => { const { code, said } = await run(['--only', PLANTS[n], '--plant', n]), seen = code === 1 && /RED/.test(said) && !/Error/.test(said); if (!seen) red += 1; console.log(`  ${seen ? 'ok  ' : 'NOT SEEN'} ${n} (${PLANTS[n]}): ${seen ? said.split('\n').filter((l) => /RED/.test(l)).map((l) => l.trim().slice(4, 200)).slice(0, 2).join(' | ') : said.slice(-500)}`); }); process.exit(red ? 1 : 0); })();
else if (opt('only') === null) (async () => { const t = Date.now(); let red = 0; await queue(['there', 'two', 'five', 'long', 'one', 'matter'], async (n) => { const { code, said } = await run(['--only', n]); console.log(said.trimEnd()); if (code !== 0) red += 1; }); console.log(red ? 'RED' : `all of it holds (${Math.round((Date.now() - t) / 1000)} s)`); process.exit(red ? 1 : 0); })();
else {
  let red = 0; const plant = opt('plant'), leave = plant === null ? [] : [plant], ok = (t, s) => { if (!t) red += 1; console.log(`  ${t ? 'ok  ' : 'RED '} ${s}`); };
  const judged = (name, rows, light = 10) => { for (const [way, whats] of [['in', ['in', 'deep', 'on in']], ['out', ['out', 'end']]]) { const l = rows.filter((r) => whats.includes(r.what) && r.wide >= 1.4); if (l.length === 0) continue; const most = (key, sign = 1) => l.reduce((a, b) => (sign * b[key] > sign * a[key] ? b : a)), at = (r) => `${r.wide.toFixed(1)} million wide`, [a, b, c, d] = [most('light'), most('same', -1), most('off'), most('lit', -1)];
    ok(a.light <= light, `${name}, ${way}: the light changes by ${a.light.toFixed(1)} in 100 at the most (${at(a)}; bar ${light})`); ok(b.same >= 0.6 && c.off <= 3.2, `${name}, ${way}: the same threads: the least alike ${b.same.toFixed(2)} (${at(b)}), nine tenths within ${c.off.toFixed(1)} cells (${at(c)})`); ok(d.lit >= 20, `${name}, ${way}: web in every picture: ${d.lit.toFixed(0)} in 100 cells at the least (${at(d)})`); } };
  const ride = (o) => require('./THE-SEAM/seam.cjs').ride({ leave, ...o });
  const does = { two: async () => judged('two rolls a second', (await ride({ rate: 2 })).rows), five: async () => judged('five rolls a second', (await ride({ rate: 5 })).rows, 15), there: async () => judged('all made before', (await ride({ rate: 2, row: true, from: 12 })).rows), long: async () => judged('four minutes at the galaxy', (await ride({ rate: 2, from: 12, rest: 20, dwell: 40, gone: 4 })).rows.filter((r) => r.what === 'out' || r.what === 'end')),
    one: async () => { const { pairs } = await require('./THE-SEAM/beside.cjs').beside({ wides: [10.2], leave }); for (const { wide, one, light } of pairs) ok(one >= 0.4 && light < 1.5, `one cloth at ${wide.toFixed(1)} million light-years: the two webs ${one.toFixed(2)} alike, the one ${light.toFixed(2)} times as bright as the other`); },
    matter: () => { for (const { near, by } of require('./THE-SEAM/light.cjs').matter({ nears: [1.6, 4], leave })) ok(by.every((v) => Math.abs(v - 1) < 0.06), `matter, seen ${near} times nearer: afresh against in parts, thinnest fifth to thickest: ${by.map((v) => v.toFixed(2)).join(' ')}`); } };
  (async () => { for (const n of opt('only').split(',')) await does[n](); process.exit(red ? 1 : 0); })();
}
