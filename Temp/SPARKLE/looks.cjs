/* node Temp/SPARKLE/looks.cjs <folder> "view zoom minutes nth pitch his" (his: at the shape of his own screen) ...: several looks, one process each, as many at once as there are processors. */
const { spawn } = require('node:child_process'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const [folder, ...list] = process.argv.slice(2);
fs.mkdirSync(folder, { recursive: true });
let bad = 0;
const next = () => {
  const one = list.shift();
  if (one === undefined) return;
  const [view, zoom, minutes, nth = '0', pitch = '-0.95', his = ''] = one.split(' ');
  const run = spawn(process.execPath, [path.join(__dirname, 'still.cjs'), path.join(folder, `${view}-z${zoom}-m${minutes}-n${nth}-t${pitch}${his}.png`), view, zoom, minutes, pitch], { env: { ...process.env, NTH: nth, HIS: his }, stdio: 'inherit' });
  run.on('close', (code) => { if (code !== 0) bad = process.exitCode = 1; next(); });
};
for (let k = 0; k < os.cpus().length; k += 1) next();
