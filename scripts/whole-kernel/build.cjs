/* Builds THE WHOLE's kernel, lay.c, into app/lib/backdrops/cyclical/whole-kernel.ts. Needs clang and wasm-ld (Ubuntu: apt install clang lld): only for whoever changes it. node scripts/whole-kernel/build.cjs [--out file] */
'use strict';
const { execFileSync } = require('node:child_process'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const from = path.join(__dirname, 'lay.c'), made = path.join(os.tmpdir(), `whole-kernel-${process.pid}.wasm`), i = process.argv.indexOf('--out'), to = i < 0 ? path.join(__dirname, '../../app/lib/backdrops/cyclical/whole-kernel.ts') : process.argv[i + 1];
execFileSync('clang', ['--target=wasm32', '-msimd128', '-mbulk-memory', '-mnontrapping-fptoint', '-O3', '-ffp-contract=off', '-nostdlib', '-fvisibility=hidden', '-Wl,--no-entry', '-Wl,--export-dynamic', '-Wl,--import-memory', '-Wl,-z,stack-size=8192', '-Wl,--global-base=16384', '-Wl,--strip-all', '-Wl,--export=__heap_base', '-o', made, from], { stdio: 'inherit' });
const code = fs.readFileSync(made); fs.rmSync(made);
const sum = require('node:crypto').createHash('sha256').update(fs.readFileSync(from, 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 16), lines = code.toString('base64').match(/.{1,160}/g).map((l) => `  '${l}',`).join('\n');
fs.mkdirSync(path.dirname(to), { recursive: true });
fs.writeFileSync(to, `/**\n * THE WHOLE, its kernel (${code.length} bytes). MADE, not written: from \`scripts/whole-kernel/lay.c\` by \`node scripts/whole-kernel/build.cjs\`.\n * What it does is \`whole-paint.ts\`'s own \`layPlain\`, four points at a time.\n */\nexport const WHOLE_KERNEL_OF = '${sum}';\nexport const WHOLE_KERNEL = [\n${lines}\n].join('');\n`);
console.log(`lay.c: ${code.length} bytes`);
