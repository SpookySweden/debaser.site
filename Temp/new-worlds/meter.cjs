// The ground's meter (Temp/terrain-readable/flicker.cjs) on the three new kinds beside the others: % of the ground that is another colour in the next
// picture, over the same six ways.  node Temp/new-worlds/meter.cjs [--ids s12p0,s203p0,...]   Three at a time.
// (What this asks about is behind switches that are off: they are turned on in memory here, in every process it starts.)
{ const S = require('../terrain-bake2/loader.cjs'); S.switchOn(...S.KINDS_ON, 'READ.on'); }
const { spawn } = require('node:child_process');
const { load } = require('../terrain-readable/lib.cjs');
const { measure, PATHS } = require('../terrain-readable/flicker.cjs');
const args = process.argv.slice(2);
if (args[0] === '--task') { process.stdout.write(JSON.stringify(PATHS.map((p) => measure(load(), { ...JSON.parse(args[1]), ...p })))); process.exit(0); }
const ids = args[0] === '--ids' ? args[1].split(',').map((id) => ({ id })) : [{ id: 's199p0', as: 'drowned' }, { id: 's203p0', as: 'salt' }, { id: 's12p0', as: 'shattered' }, { kind: 'ice', nth: 1 }, { kind: 'temperate' }, { kind: 'desert' }, { kind: 'ocean' }, { kind: 'volcanic' }];
const table = {};
const one = async () => {
  for (let t = ids.shift(); t !== undefined; t = ids.shift()) {
    const { as, ...conf } = t;
    const got = await new Promise((done) => { let out = ''; const c = spawn(process.execPath, [__filename, '--task', JSON.stringify(conf)], { stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.on('data', (d) => (out += d)); c.on('close', () => done(JSON.parse(out))); });
    table[as ?? conf.id ?? conf.kind] = Object.fromEntries(PATHS.map((p, k) => [`${p.path} ${p.away}`, got[k].change]));
  }
};
Promise.all([one(), one(), one()]).then(() => console.table(table));
