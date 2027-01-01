/*
 * HOLD THE DRAWER (terrain/globe.ts `held`): the functions a picture of the ground was drawn with are held until the next one's are there, so a great clearing of memory between two pictures leaves the engine
 * its fast code; and they are let go with the world, or the galaxy, they belong to.
 *   node Temp/check-terrain-held-drawer.cjs                the claims, each in a process of its own
 *   node Temp/check-terrain-held-drawer.cjs --plants       each planted fault, which must turn its claim red
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process');
const SLOWEST = 2.3; // (A picture after a clearing takes under so many times its neighbours'. Held: 1.5. Nothing held: 4, sampleRow alone left out: 3.)
const FILL = '    held = { ts, key: w.key, drawer: [\n', LET = 'let-go.ts';
const PLANTS = {
  never: ['slow', 'the drawer is never held', [['globe.ts', FILL, '    void { ts, key: w.key, drawer: [\n']]],
  short: ['slow', 'sampleRow is left out of it', [['globe.ts', ' gridRay, sampleRow, sunMix,', ' gridRay, sunMix,']]],
  early: ['slow', 'let go as soon as the picture is drawn', [['globe.ts', '    ] };\n  }\n  return { cells: drawn,', '    ] };\n    held = null;\n  }\n  return { cells: drawn,']]],
  world: ['world', 'not let go with its world', [[LET, '  dropDrawer(ts, w.key);\n', '']]],
  galaxy: ['galaxy', 'not let go with its galaxy', [[LET, '  dropDrawer(ts, w.key);\n', ''], [LET, '      dropDrawer(old);\n', '']]],
};
/** Every function of drawOnce's own scope stands in the list (its own shape, read off the code: a new one is easily forgotten). */
function all(plants = []) {
  const ts = require('typescript'); let code = fs.readFileSync(path.join(__dirname, '../app/lib/backdrops/starfieldplus/terrain/globe.ts'), 'utf8').replace(/\r\n/g, '\n');
  for (const [f, a, b] of plants) if (f === 'globe.ts') code = code.replace(a, () => b);
  const file = ts.createSourceFile('globe.ts', code, ts.ScriptTarget.Latest, true), made = []; let list = null;
  const draw = file.statements.find((s) => ts.isFunctionDeclaration(s) && s.name?.text === 'drawOnce');
  for (const s of draw.body.statements) if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) if (d.initializer && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer))) made.push(d.name.getText());
  const find = (n) => { if (ts.isPropertyAssignment(n) && n.name.getText() === 'drawer') list = n.initializer.elements.map((e) => e.getText()); ts.forEachChild(n, find); }; find(draw);
  const gone = made.filter((n) => !(list ?? []).includes(n));
  return [gone.length === 0 && made.length > 50, `${made.length} functions made for every picture, ${gone.length === 0 ? 'all held' : `not held: ${gone.join(', ')}`}`];
}
const SAYS = {
  slow: (r) => [r.n > 10 && r.after < SLOWEST * r.others, `a picture after a clearing takes ${r.after.toFixed(1)} ms, the others ${r.others.toFixed(1)}: ${(r.after / r.others).toFixed(1)} times (${r.n} of them, under ${SLOWEST} asked)`],
  world: (r) => [r.went && !r.held, r.went ? `its world let go, the ground last drawn is ${r.held ? 'STILL HELD' : 'cleared away'}` : 'its world never went: nothing tested'],
  galaxy: (r) => [r.went && !r.held, r.went ? `its galaxy left, the ground last drawn is ${r.held ? 'STILL HELD' : 'cleared away'}` : 'its galaxy never went: nothing tested'],
};
if (process.argv[2] === '--one') {
  const [claim, plant] = process.argv.slice(3), B = require('./held-drawer/one.cjs'), plants = plant ? PLANTS[plant][2] : [];
  (claim === 'slow' ? B.slow({ which: 'new', plants }) : B.free({ which: 'new', plants, left: claim === 'galaxy' })).then((r) => process.stdout.write(JSON.stringify(r), () => process.exit(0)), (e) => { console.error(e); process.exit(1); });
} else (async () => {
  const planted = process.argv.includes('--plants');
  const ask = (claim, plant) => new Promise((done) => { const c = spawn(process.execPath, ['--expose-gc', __filename, '--one', claim, ...(plant ? [plant] : [])], { stdio: ['ignore', 'pipe', 'inherit'] }); let o = ''; c.stdout.on('data', (d) => (o += d)); c.on('exit', (code) => { try { done(code === 0 ? SAYS[claim](JSON.parse(o)) : [null, 'broke off']); } catch (e) { done([null, String(e)]); } }); });
  let bad = 0; const say = (name, [ok, words], note = '') => { if (ok === null || ok === planted) bad += 1; console.log(`${ok === null ? 'BROKE' : ok ? 'green' : 'RED  '} ${name}: ${words}${note}`); };
  // (What is timed runs alone, one after another.)
  if (planted) { for (const [plant, [claim, says]] of Object.entries(PLANTS)) say(claim, await ask(claim, plant), `   <- planted: ${says}`); say('all', all(PLANTS.short[2]), `   <- planted: ${PLANTS.short[1]}`); }
  else { say('all', all()); for (const claim of Object.keys(SAYS)) say(claim, await ask(claim)); }
  console.log(bad === 0 ? (planted ? 'EVERY PLANT WAS CAUGHT' : 'ALL GREEN') : `${bad} ${planted ? 'PLANTS WERE NOT CAUGHT' : 'CLAIMS RED'}`);
  process.exit(bad === 0 ? 0 : 1);
})();
