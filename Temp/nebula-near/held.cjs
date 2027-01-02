/*
 * WHAT THE PAGE HOLDS at some stops of a ride (`four.cjs`), kept in a file to be laid again by itself (`look-at.cjs` `heldAt`): each picture made ahead and what stands, and the page's own cells.
 *   node Temp/nebula-near/held.cjs <galaxy> <rolls: 32,33> <out file> [tree]
 */
const fs = require('node:fs'), v8 = require('node:v8'), path = require('node:path'), { ride } = require('./ride.cjs'), [g, at, out, tree] = process.argv.slice(2), want = at.split(',').map(Number), all = {};
const most = Math.max(...want), LAST = { 0: 34, 1: 33, 2: 33, 3: 33 };
ride({ told: '0', galaxy: g, stop: '0.3', past: '99', thin: 5, met: 'near,inside', rolls: String(Math.min(most, LAST[g])), ...(most > 100 ? { out: String(most - 100) } : {}), ...(tree ? { tree: path.resolve(tree) } : {}), swaps: [['nebula/live.ts', 'let helper: Helper | null = null;', "export const HELD_OF = (name: string): unknown => { const c = held?.clouds.get(name); if (c === undefined) return null; const plain = (s: Stage | null): unknown => (s === null ? null : { ...s, tiles: s.tiles.map((t) => ({ ...t, levels: undefined })) }); return { stages: c.stages.map(plain), on: c.stages.indexOf(c.stands.on as Stage), to: c.stands.to === null ? -1 : c.stages.indexOf(c.stands.to), much: c.stands.much, share: c.stands.share }; };\nlet helper: Helper | null = null;"]] }, (p, i) => {
  if (want.includes(i.n)) all[i.n] = { ...p.Y.HELD_OF(p.it.name), eye: p.eyeAt(), px: Uint32Array.from(p.px) };
});
fs.writeFileSync(out, v8.serialize(all));
process.exit(0);
