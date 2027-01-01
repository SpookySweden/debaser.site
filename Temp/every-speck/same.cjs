/** OFF = MAIN, cell for cell: the same rides in two trees, every picture hashed. node Temp/every-speck/same.cjs <the other tree>      (`--one <root> <on>`: one tree's, printed) */
const { createHash } = require('node:crypto'), { execFileSync } = require('node:child_process'), path = require('node:path');
if (process.argv[2] === '--one') {
  const { stand } = require('./kit.cjs'), out = [];
  for (const which of ['young', 'middle', 'old']) { const T = stand(which, { on: process.argv[4] === 'on', root: process.argv[3] }); for (const ly of [40000, 8000, 3000, 1000, 300, 100, 20, 2]) { T.off(ly, 24); for (let k = 0; k < 4; k += 1) { T.go(1); out.push(createHash('sha1').update(Buffer.from(T.pixels.buffer)).digest('hex').slice(0, 12)); } } }
  console.log(JSON.stringify(out));
} else {
  const mine = path.join(__dirname, '..', '..'), run = (root, on) => JSON.parse(execFileSync(process.execPath, [__filename, '--one', root, on], { encoding: 'utf8', maxBuffer: 1 << 26, env: { ...process.env, NODE_PATH: path.join(mine, 'node_modules') } }).trim().split('\n').pop());
  const main = run(path.resolve(process.argv[2]), 'off'), off = run(mine, 'off'), on = run(mine, 'on'), differ = (a, b) => a.filter((v, k) => v !== b[k]).length;
  const a = differ(main, off), b = differ(off, on); console.log(`off against main: ${a} of ${main.length} pictures differ; switched on: ${b} differ (it must be many, or this check sees nothing)`);
  process.exit(a === 0 && b > main.length / 3 ? 0 : 1);
}
