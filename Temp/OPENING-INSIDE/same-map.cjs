/*
 * What must not have moved, cell for cell: the map through its end, its turn and its opening, touched or looked at in WEIGHT, soup or none, and a galaxy gone into.
 *   node Temp/OPENING-INSIDE/same-map.cjs <a copy of the commit before>     (this copy with both its switches off; `--on`: with OPENING_INSIDE on, for whoever is on the map by their own hand)
 */
'use strict';
const path = require('node:path');
const { createHash } = require('node:crypto');
const { spawn } = require('node:child_process');
const [, , root, scene] = process.argv;
const SCENES = ['plain', 'soup', 'weight', 'still', 'rolled', 'untouched', 'galaxy', 'theme-off'];
if (scene === undefined || scene === '--on') {
  const here = path.join(__dirname, '..', '..');
  const say = (where, name, on) => new Promise((done) => {
    const run = spawn(process.execPath, [__filename, where, name, on]);
    let text = '';
    for (const s of [run.stdout, run.stderr]) s.on('data', (d) => (text += d));
    run.on('exit', () => done(text));
  });
  const todo = SCENES.filter((name) => scene !== '--on' || name !== 'untouched');
  let bad = 0;
  const one = async () => {
    for (let name = todo.shift(); name !== undefined; name = todo.shift()) {
      const [a, b] = await Promise.all([say(path.resolve(root), name, 'off'), say(here, name, scene === '--on' ? 'on' : 'off')]);
      const [x, y] = [a, b].map((t) => t.trim().split('\n'));
      const off = x.filter((line, n) => line !== y[n]);
      if (off.length > 0 || x.length < 5) bad += 1;
      console.log(`${off.length === 0 && x.length >= 5 ? 'same' : 'NOT THE SAME'} ${name}: ${x.length} pictures${off.length ? `, first off: ${off[0]} | ${y[x.indexOf(off[0])]}` : ''}`);
    }
  };
  Promise.all([one(), one()]).then(() => { process.exitCode = bad > 0 ? 1 : 0; });
} else {
  const { engine, random } = require(path.join(root, 'Temp/SOUP-2/load.cjs'));
  const e = engine();
  const [w, h, N] = [320, 180, 40];
  // (A copy from before has neither.)
  const has = require('node:fs').existsSync(path.join(root, 'app/lib/backdrops/cyclical/opening-inside.ts'));
  if (has) e.lib('cyclical/opening-inside.ts').OPENING_INSIDE.on = process.argv[4] === 'on';
  if (e.D.COAST) e.D.COAST.on = false;
  e.lib('cyclical/soup.ts').SOUP.on = scene === 'soup' || scene === 'rolled';
  // (Made whole at once: what is made by the real clock would be here in one and not yet in the other.)
  Object.assign(e.D.OPENING, { spare: Infinity, late: Infinity });
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: scene === 'theme-off' ? 0 : e.lib('theme.ts').themeGround('signal', true), still: scene === 'still' };
  const values = { ...e.values(), ...(scene === 'weight' ? { layer: 'weight' } : {}) };
  const E = e.O.omegaEngine;
  const at = scene === 'galaxy' ? [0.3, 0.301, 0.5] : [0.8, 0.86, 0.93, 0.975, 0.985, 0.993, 0.9965, 0.998, 0.9999, 1.0001, 1.0005, 1.001, 1.002, 1.003, 1.0039, 1.0045, 1.01, 1.018, 1.025, 1.035, 1.045, 1.0495, 1.0505, 1.055, 1.065, 1.075, 1.082, 1.1, 1.2, 1.3];
  e.clock.now = e.moment(N, scene === 'untouched' ? 0.8 : at[0] - 0.001);
  const state = E.init(env, values);
  E.step(state, values, env);
  if (scene === 'galaxy' || scene === 'untouched') {
    const { cycle } = state.cosmos;
    let dot = 0;
    while (!(cycle.ignite[dot] < 0.28 && cycle.swallow[dot] > 0.82 && cycle.swallow[dot] < 0.84)) dot += 1;
    e.O.dive(state, dot, values, env);
  }
  if (scene === 'rolled') { E.action(state, 'wheel-in', values, env); E.action(state, 'wheel-in', values, env); E.action(state, 'right', values, env); }
  const say = (f) => {
    const px = new Uint32Array(w * h);
    E.render(state, values, px, e.palette, env);
    console.log(`${f} ${state.rung} ${createHash('md5').update(Buffer.from(px.buffer)).digest('hex')}`);
  };
  for (const f of scene === 'galaxy' ? [...at, 0.51, 0.52] : at) {
    const to = e.moment(N, f);
    for (let k = 0; k < 40; k += 1) { e.clock.now += (to - e.clock.now) / (40 - k); E.step(state, values, env); }
    say(f);
  }
}
