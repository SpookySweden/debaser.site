// One job of the fleet: the place grown, then its posts drawn. node Temp/one-land/go.cjs town|dry <posts> [what posts2.cjs takes]
const { spawnSync } = require('node:child_process'), path = require('node:path'), fs = require('node:fs'), PLACES = { town: ['temperate:8', '-0.8617041/-0.2555291/0.438373'], desert: ['desert:5', '-0.1882491/0.7672322/-0.6131208'] };
const [name, posts, ...rest] = process.argv.slice(2), dir = path.join(__dirname, '..', 'paper-fits', 'out', name), run = (a) => { const r = spawnSync(process.execPath, ['--max-old-space-size=12000', ...a], { stdio: 'inherit' }); if (r.status !== 0) process.exit(r.status ?? 1); };
if (!fs.existsSync(path.join(dir, 'ball.json'))) run([path.join(__dirname, '..', 'geography', 'record.cjs'), '--world', PLACES[name][0], '--at', PLACES[name][1], '--name', name]);
run([path.join(__dirname, 'posts2.cjs'), dir, posts, '--name', name, ...rest]);
