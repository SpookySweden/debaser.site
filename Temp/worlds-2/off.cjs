/**
 * What the code in a folder draws with every switch as it is written: the fifty from orbit (240 cells) and ten of them from near, a hash each; and every body there is. Two folders that print the same draw the same, cell for cell.
 *   node Temp/worlds-2/off.cjs <repository folder> <part> <parts>
 */
const path = require('node:path'); const { createHash } = require('node:crypto'); const [root, part = '0', parts = '1'] = process.argv.slice(2); const { load, fly } = require(path.resolve(root, 'Temp/terrain-readable/lib.cjs'));
const L = load(); if (L.FIN.READ !== undefined) L.FIN.READ.on = false; const all = L.Bo.makeBodies(L.systems).flatMap((s) => s.bodies); const ground = all.filter((b) => b.kind !== 'gas' && b.kind !== 'anomaly' && b.moon === -1 && b.planet >= 0);
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }; const g = unit([0.62, 0.34, 0.71]), t = unit([g[2], 0, -g[0]]);
const jobs = Array.from({ length: 50 }, (_, n) => { const b = ground[Math.floor(((n + 0.5) * ground.length) / 50)]; return [{ id: b.id, away: 1.75, W: 240, H: 240, sunHigh: 0.74 }, ...(n % 5 === 2 ? [{ id: b.id, away: 1.03, W: 240, H: 135, sunHigh: 0.4 }] : [])]; }).flat();
jobs.forEach((j, n) => { if (n % +parts !== +part) return; let px = null; fly(L, { ...j, path: 'still', frames: 1, over: { g, t } }, (f) => { px = f.px; }); console.log(j.id, j.away, createHash('sha1').update(Buffer.from(px.buffer, px.byteOffset, px.byteLength)).digest('hex').slice(0, 16)); });
if (+part === 0) console.log('bodies', createHash('sha1').update(JSON.stringify(all.map(({ tide, ...b }) => b))).digest('hex').slice(0, 16));
