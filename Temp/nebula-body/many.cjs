/*
 * NEBULA BODY: several runs of a script here side by side, their words one after the other.
 *   node Temp/nebula-body/many.cjs [most=8] -- <args of body.cjs> [-- <args>]...
 */
const { spawn } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');
const argv = process.argv.slice(2), first = argv.indexOf('--');
const most = Number((argv.slice(0, first).find((a) => a.startsWith('most=')) ?? `most=${Math.max(2, os.cpus().length - 4)}`).slice(5));
const jobs = argv.slice(first + 1).join('\u0001').split('\u0001--\u0001').map((j) => j.split('\u0001'));
let bad = 0;
const said = [];
const run = async (args, n) => new Promise((done) => {
  const script = args[0].endsWith('.cjs') ? args.shift() : 'body.cjs', c = spawn(process.execPath, [path.join(__dirname, script), ...args]);
  said[n] = `\n######## ${args.join(' ')}\n`;
  for (const s of [c.stdout, c.stderr]) s.on('data', (d) => (said[n] += d));
  c.on('close', (code) => { if (code !== 0) { bad += 1; said[n] += `\n(ended ${code})`; } done(); });
});
(async () => {
  const left = jobs.map((j, n) => [j, n]);
  await Promise.all(Array.from({ length: Math.min(most, jobs.length) }, async () => { while (left.length > 0) await run(...left.shift()); }));
  console.log(said.join('\n'));
  process.exit(bad > 0 ? 1 : 0);
})();
