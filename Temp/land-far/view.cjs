/* eslint-disable */
// ONE VIEW OF ONE VARIANT of the land (?land=1), by the page's own camera over the prepared landing: a tree of files, a few lines of it changed by name, one height. One computer each, so many go side by side.
//   node Temp/land-far/view.cjs <variant> <view> <out folder>        writes <view>--<variant>.png and .json (faces, pieces by level, how wide a step is)
// `old...`: the land before the line was joined (OLD). `line...`: the line as it stood on 1 January, before the far land's mend (LINE). All others: this tree. The pictures are judged by side.cjs.
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync } = require('node:child_process'), C = require('../check-fly-the-land.cjs'), { open } = require('../fly-the-land/see.cjs'), { png } = require('../world-ladder/lib.cjs');
const OLD = 'd072b1f95160c97663eb6e28c352e61b0961a063', LINE = '1c7cb380a', R = 'app/lib/backdrops/starfieldplus/terrain/round/';
const VIEWS = { ball: 8.9e6, map: 1.8e6, coast: 1.6e5, country: 15000, three: 3000, mountains: 700, valley: 160, seventeen: 17, bank: 1.7, forty: 40 };
const WANT = '{ land: 0.85, map: 0.96, skin: 0.647, mapSkin: 0.573, shape: 0.847, mapShape: 0.75 }', want = (to) => ['squares.ts', `WANT = ${WANT}`, `WANT = ${to}`];
const FAR = '{ land: 0.96, map: 0.96, skin: 0.573, mapSkin: 0.573, shape: 0.75, mapShape: 0.75 }', room = ['round.ts', 'LAYERS = 360', 'LAYERS = 400'];
/** From which level on the land goes by its own law (0.85): all coarser ones by the map's (0.96). `wide`: between the widths of the pieces of the level before it and its own. */
const upTo = (level, wide) => [['squares.ts', 'MAPWIDE = 70_000', `MAPWIDE = ${wide}`], ['squares.ts', 'whole = level < 4 ?', `whole = level < ${level} ?`], ['words.ts', 'iHow.z < 31.5 ? ${WANT.mapShape}', `iHow.z < ${level * 8}.0 - 0.5 ? \${WANT.mapShape}`], ['words.ts', 'iHow.z < 31.5 ? ${WANT.mapSkin}', `iHow.z < ${level * 8}.0 - 0.5 ? \${WANT.mapSkin}`]];
const VARIANTS = {
  old: [],
  /* (The pieces' edges as short as they were until 2 January.) */ thin: [['round.ts', 'SKIRT = 0.05', 'SKIRT = 0.012']],
  // The reverse proof: the old land, its squares asked for from 0.85 of the distance and whole where they were.
  'old-from-085': [['squares.ts', 'unit = STEPS * stepCells * eye.cell,', 'unit = (STEPS * stepCells * eye.cell) / 0.85,'], ['squares.ts', 'number => wide / STEPS / (stepCells * cell);', 'number => (0.85 * wide) / STEPS / (stepCells * cell);'], ['words.ts', 'smoothstep(0.72, 0.96, far / iUp.w)', 'smoothstep(0.847, 1.0, far / iUp.w)'], ['words.ts', 'iHow.w > 0.5 ? min(iHow.y, 1.0 - smoothstep(0.55, 0.96,', 'iHow.w > 0.5 ? min(iHow.y, 1.0 - smoothstep(0.647, 1.0,'], ['words.ts', ': 1.0 - smoothstep(0.55, 0.96,', ': 1.0 - smoothstep(0.647, 1.0,']],
  line: [],
  'line-from-096': [want(FAR), room],
  'line-from-096-in-360': [want(FAR)],
  'line-room-400': [room],
  'line-things-off': [['things-switch.ts', 'ANYWHERE: boolean = true', 'ANYWHERE: boolean = false']],
  // Asked for as now, but whole sooner after it comes.
  'line-quick': [want('{ land: 0.85, map: 0.96, skin: 0.8, mapSkin: 0.573, shape: 0.9, mapShape: 0.75 }')],
  // The map's law down to squares 780 m wide (level 7), and to 195 m (level 8).
  'line-from-096-to-7': [...upTo(8, 150), room],
  'line-from-096-to-8': [...upTo(9, 70), room],
  mend: [], 'mend-400': [room],
};
const [name, view, out] = process.argv.slice(2);
if (!VARIANTS[name] || !VIEWS[view] || !out) { console.error(`view.cjs <${Object.keys(VARIANTS).join('|')}> <${Object.keys(VIEWS).join('|')}> <out>`); process.exit(2); }
(async () => {
  const t0 = Date.now(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'land-far-')); fs.mkdirSync(out, { recursive: true });
  const base = name.startsWith('old') ? OLD : name.startsWith('line') ? LINE : null; if (base) { if (base === OLD) execFileSync('git', ['fetch', '-q', '--depth', '1', 'origin', OLD], { cwd: C.ROOT }); const tar = execFileSync('git', ['archive', base, 'app/lib'], { cwd: C.ROOT, maxBuffer: 1 << 30 }); execFileSync('tar', ['-x', '-C', dir], { input: tar }); } else fs.cpSync(path.join(C.ROOT, 'app/lib'), path.join(dir, 'app/lib'), { recursive: true });
  for (const [file, from, to] of VARIANTS[name]) { const f = path.join(dir, R, file), t = fs.readFileSync(f, 'utf8'); if (t.split(from).length !== 2) throw new Error(`not once in ${file}: ${from}`); fs.writeFileSync(f, t.replace(from, () => to)); }
  const S = await C.serve({ it: dir }), B = await C.browser(), T = await open({ w: 600, h: 323, tree: 'it', S, B, hour: 20000 }), up = VIEWS[view];
  const r = await T.ask('ready', { things: true }); if (!r.land) throw new Error(`no land: ${r.words.at(-1)}`);
  await T.ask('at', { up }); const w = await T.ask('whole', { most: 300 }); await T.ask('steps', { n: up < 400 ? 90 : 60, hold: 0.1 }); const s = await T.ask('say'); if (!s.land) throw new Error('the land is gone');
  const px = await T.cells(), told = await T.ask('run', { code: 'return JSON.parse(JSON.stringify({ ...S.round.told, skins: S.round.skins.size, free: S.round.free.length }));' });
  png(path.join(out, `${view}--${name}.png`), px, 600, 323); fs.writeFileSync(path.join(out, `${view}--${name}.json`), JSON.stringify(told));
  console.log(`${view} ${name}: faces ${told.faces}, pieces ${told.nodes}, step ${told.step.toFixed(2)}, faint ${told.faint.toFixed(2)}, skins ${told.skins}, by level ${told.levels.map((n) => n ?? 0).join(' ')}, turns ${w.turns}, waiting ${s.waiting}, ${Math.round((Date.now() - t0) / 1000)} s ${w.failed ?? ''}`);
  fs.rmSync(dir, { recursive: true, force: true }); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
