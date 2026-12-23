/** Suns' lives: its checks and every fault planted in them, side by side. node Temp/SUNS-LIVES/prove.cjs */
const { spawn } = require('node:child_process'), path = require('node:path');
const jobs = ['book', 'suns-live', 'sparkle', 'purse'].flatMap((c) => [[c], [c, '--plants']]);
let bad = 0;
Promise.all(jobs.map(([c, ...more]) => new Promise((done) => { const run = spawn(process.execPath, [path.join(__dirname, '..', `check-omega-${c}.cjs`), ...more]); let said = ''; for (const s of [run.stdout, run.stderr]) s.on('data', (d) => (said += d)); run.on('close', (code) => { const lines = said.split('\n'); if (code !== 0) bad += 1; console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${c} ${more.join(' ')}: ${lines.filter((l) => /^\s*caught/.test(l)).length} caught; ${lines.filter((l) => /MISSED|claims|hold\b|AssertionError/.test(l)).slice(0, 6).join(' | ').slice(0, 700)}`); done(); }); }))).then(() => { process.exitCode = bad ? 1 : 0; });
