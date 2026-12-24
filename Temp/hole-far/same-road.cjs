/*
 * THE HOLE IS FAR: is the jump `check-omega-rolls` finds on its third road (seed 3) made by this lane, or only come upon? The road is rolled with this tree's code and every
 * hand's movement kept; then it is played again, and at picture 3258 the living sky is handed to another tree's code (`main`'s), which goes on along the same road.
 *   node Temp/hole-far/same-road.cjs <this tree compiled> <main compiled>      half a minute; each compiled by the check's own first step (its `npx tsc` line, another --outDir)
 * It cuts the check itself up, so the two can't come apart.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const [ours, mains, at = '3258'] = process.argv.slice(2);
if (!ours || !mains) throw new Error('two compiled trees: this one, main');
let text = fs.readFileSync(path.join(__dirname, '..', 'check-omega-rolls.cjs'), 'utf8').replace(/\r\n/g, '\n');
const put = (from, to) => { if (text.split(from).length !== 2) throw new Error(`the check has changed: ${from}`); text = text.replace(from, () => to); };
text = `${text.slice(0, text.indexOf('/* ---- 8, 9, 10: three journeys'))}\nprocess.exit(0);\n`; // (The roads only.)
put("        if (jump > 2.7 && settling === 0) fail(", "        if (jump > 2.7 && settling === 0) console.log(`picture ${frames}: ${inside ? 'going in' : 'coming out'}, ${jump.toFixed(2)} cells off its way`);\n        if (jump > 2.7 && settling === 0) fail(");
put('  const story = [];\n', `  const story = [];
  let now = engine;
  if (process.env.TAPE_OUT) {
    const tape = [], own = { ...engine }, snap = () => [t, env.pointer.x, env.pointer.y, env.pointer.down, env.w, env.h];
    engine.step = (...r) => { tape.push(['step', ...snap()]); return own.step.apply(engine, r); };
    engine.action = (st, how, ...r) => { tape.push(['action', ...snap(), how]); return own.action.call(engine, st, how, ...r); };
    engine.press = (st, x, y, vv, e, again) => { tape.push(['press', ...snap(), x, y, again]); return own.press.call(engine, st, x, y, vv, e, again); };
    process.on('exit', () => require('node:fs').writeFileSync(process.env.TAPE_OUT, JSON.stringify(tape)));
  }
`);
put('  run(4);\n  for (let a = 0;', `  if (process.env.TAPE_IN) {
    const to = path.join(process.env.MAINS, 'backdrops'), theirs = require(path.join(to, 'cyclical/dive.js')).omegaEngine, map = require(path.join(to, 'cyclical/sim.js'));
    map.AUTO.on = false;
    map.CYCLICAL_CLOCK.now = () => t;
    theirs.init(env, v);
    for (const e of JSON.parse(require('node:fs').readFileSync(process.env.TAPE_IN, 'utf8'))) {
      if (now !== theirs && frames >= Number(process.env.AT)) { now = theirs; console.log('picture ' + frames + ': handed to main, rung ' + state.rung); }
      t = e[1];
      Object.assign(env, { w: e[5], h: e[6] });
      Object.assign(env.pointer, { x: e[2], y: e[3], down: e[4] });
      if (e[0] === 'step') { now.step(state, v, env); look(); } else if (e[0] === 'action') now.action(state, e[7], v, env); else now.press(state, e[7], e[8], v, env, e[9]);
      if (frames > 3300) break;
    }
    continue;
  }
  run(4);
  for (let a = 0;`);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'same-road-'));
const file = path.join(dir, 'rolls.cjs');
fs.writeFileSync(file, text);
const env = { ...process.env, OMEGA_ROLLS_OUT: path.resolve(ours), OMEGA_ROLLS_FROM: '2', OMEGA_ROLLS_SEEDS: '1', NODE_PATH: path.join(__dirname, '../../node_modules') };
const say = (what, more) => { const r = spawnSync(process.execPath, [file], { encoding: 'utf8', env: { ...env, ...more } }); console.log(`${what}\n  ${(r.stdout.trim() || r.stderr.slice(0, 500) || 'no jump').replace(/\n/g, '\n  ')}`); };
say('this tree, the whole road:', { TAPE_OUT: path.join(dir, 'tape.json') });
say(`the same road, main's code from picture ${at} on:`, { TAPE_IN: path.join(dir, 'tape.json'), MAINS: path.resolve(mains), AT: at });
fs.rmSync(dir, { recursive: true, force: true });
