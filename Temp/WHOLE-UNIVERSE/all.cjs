/* All in one step: the run (unless it is here), the file, the pictures; the run's large sheets are let go after. node Temp/WHOLE-UNIVERSE/all.cjs --n 674 [--side 256] [--look 1] [--public 1: the file put on a shelf for a test: OMEGA_WHOLE_DIR=<repo>/Temp/WHOLE-UNIVERSE/shelf] */
'use strict';
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const n = opt('n', '674'), out = path.join(__dirname, 'out'), run = (file, ...args) => { const r = spawnSync(process.execPath, ['--max-old-space-size=12000', path.join(__dirname, file), '--n', n, ...args], { stdio: 'inherit' }); if (r.status !== 0) process.exit(r.status ?? 1); };
if (![1, 3, 5, 7].every((k) => fs.existsSync(path.join(out, `${n}-${k}.sheet`)))) run('make.cjs', '--side', opt('side', '256'), '--out', out);
run('pack.cjs', '--in', out); if (opt('look', '1') === '1') run('see.cjs', '--file', path.join(out, `${n}.whole`));
if (opt('public', '0') === '1') { const to = path.join(__dirname, 'shelf/4'); fs.mkdirSync(to, { recursive: true }); fs.copyFileSync(path.join(out, `${n}.whole`), path.join(to, `${n}.whole`)); }
if (opt('keep', '0') !== '1') for (const f of fs.readdirSync(out)) if (/\.(sheet|hot|dots)$/.test(f)) fs.rmSync(path.join(out, f));
