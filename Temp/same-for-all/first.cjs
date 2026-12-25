/*
 * SAME FOR ALL: what the FIRST picture of the map costs (all that has to be there as a page opens), the code of a commit and the code here, by the processor's own time (so
 * other work on the machine hardly counts), three times each, each in a process of its own.   node Temp/same-for-all/first.cjs --old <commit> [--at 32]
 */
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const arg = (n, or) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : or);
if (process.argv.includes('--one')) {
  const kit = require('../no-hitch/kit.cjs');
  const me = kit.side(arg('--one'), { meet: false, f: Number(arg('--at', 32)) / 60, w: 600, h: 323 });
  const cpu = () => { const { user, system } = process.cpuUsage(); return (user + system) / 1000; };
  const a = cpu(); me.picture(); const b = cpu(); me.picture(); const c = cpu();
  console.log(JSON.stringify([b - a, c - b]));
} else for (const [name, root] of [['before', arg('--old')], ['now', path.join(__dirname, '..', '..')]]) {
  const runs = [0, 1, 2].map(() => JSON.parse(execFileSync(process.execPath, [__filename, '--one', root, '--at', arg('--at', 32)], { encoding: 'utf8' })));
  console.log(`${arg('--at', 32)}:00 ${name.padEnd(7)} first picture ${runs.map((r) => r[0].toFixed(0)).join(' / ')} ms, the second ${runs.map((r) => r[1].toFixed(0)).join(' / ')}`);
}
