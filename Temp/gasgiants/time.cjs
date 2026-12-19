// @serial: measures speed (ask it through heavy-step with --alone).
/*
 * GAS GIANTS, what they cost: OMEGA's step and picture at Luke's setup (600 x 323 cells, DETAIL HIGH) at the bottom of a gas giant,
 * a ringed giant and the odd world, the engine as it was (f3dbc642's sim.ts) and as it is, in turn (old, new, old, new, old, new),
 * the middle round of each. Limit 12 minutes.
 *   node Temp/gasgiants/time.cjs
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
setTimeout(() => process.exit(3), 12 * 60_000).unref();
const ROOT = path.join(__dirname, '..', '..');

if (process.argv.includes('--one')) {
  const world = require('./world.cjs');
  const w = world.open(600, 323);
  const list = world.giants(w);
  const views = {
    gas: list.find((one) => one.kind === 'gas' && !one.ring),
    ring: list.find((one) => one.name === 'ENRA DRADAN' && one.ring) ?? list.find((one) => one.ring && one.kind === 'gas'),
    odd: list.find((one) => one.kind === 'anomaly'),
  };
  const state = w.make();
  const out = {};
  for (const [name, one] of Object.entries(views)) {
    world.follow(w, one.k, one.p, state);
    for (let n = 0; n < 80 && world.notch(w, state); n += 1);
    world.run(w, state, 240);
    // (Warmed first: the code's first frames are slow.)
    world.time(w, state, 120);
    out[name] = world.time(w, state, 300).match(/[\d.]+(?= ms)/g).map(Number);
  }
  console.log(JSON.stringify(out));
  process.exit(0);
}

const before = path.join(__dirname, 'before-sim.ts');
fs.writeFileSync(before, execFileSync('git', ['show', 'f3dbc642:app/lib/backdrops/starfieldplus/sim.ts'], { cwd: ROOT, maxBuffer: 1 << 26 }));
const rounds = { old: [], new: [] };
for (let n = 0; n < 3; n += 1) {
  for (const which of ['old', 'new']) {
    const said = execFileSync(process.execPath, [__filename, '--one'], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, ...(which === 'old' ? { SIM_SRC: before } : {}) } });
    rounds[which].push(JSON.parse(said.trim().split('\n').pop()));
  }
}
fs.rmSync(before);
console.log(`machine ${os.hostname()} (${os.cpus()[0].model.trim()} x${os.cpus().length}), node ${process.version}; 600 x 323 cells, 3 rounds of 300 frames each, old and new in turn`);
const middle = (list) => [...list].sort((a, b) => a - b)[1];
for (const view of ['gas', 'ring', 'odd']) {
  const say = (which) => `${middle(rounds[which].map((r) => r[view][0])).toFixed(2)} ms (95% within ${middle(rounds[which].map((r) => r[view][1])).toFixed(2)})`;
  const more = middle(rounds.new.map((r) => r[view][0])) - middle(rounds.old.map((r) => r[view][0]));
  console.log(`${view.padEnd(5)} old ${say('old')}  new ${say('new')}  ${more >= 0 ? '+' : ''}${more.toFixed(2)} ms a frame`);
}
