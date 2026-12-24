/* Several of these commands side by side on one computer: node Temp/WHOLE/many.cjs "make.cjs ..." "make.cjs ..." */
const { spawn } = require('node:child_process');
const path = require('node:path');
for (const line of process.argv.slice(2)) { const [file, ...rest] = line.split(' '); const run = spawn(process.execPath, ['--max-old-space-size=6000', path.join(__dirname, file), ...rest]); let said = ''; run.stdout.on('data', (d) => (said += d)); run.stderr.on('data', (d) => (said += d)); run.on('close', (code) => { console.log(`${code === 0 ? 'ok' : 'FAIL'} ${line}\n${said.trim().split('\n').slice(-8).join('\n')}`); if (code !== 0) process.exitCode = 1; }); }
