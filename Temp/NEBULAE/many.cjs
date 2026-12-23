/* Runs fly.cjs several times, one after another: node Temp/NEBULAE/many.cjs "out name=a nth=0" "out name=b nth=1" ... */
const { spawnSync } = require('node:child_process');
const path = require('node:path');
for (const line of process.argv.slice(2)) { console.log('\n' + line); const [script, ...rest] = line.startsWith('@') ? line.slice(1).split('~') : ['fly.cjs', ...line.split('~')]; spawnSync(process.execPath, [path.join(__dirname, script), ...rest], { stdio: 'inherit' }); }
