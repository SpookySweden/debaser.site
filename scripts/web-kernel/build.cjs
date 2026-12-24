/* Builds kernel.c into app/lib/backdrops/cyclical/web-kernel.ts. Needs clang and wasm-ld (Ubuntu: apt install clang lld): only for whoever changes the kernel. node scripts/web-kernel/build.cjs */
'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const out = path.join(os.tmpdir(), `web-kernel-${process.pid}.wasm`), from = path.join(__dirname, 'kernel.c');
execFileSync('clang', ['--target=wasm32', '-msimd128', '-mbulk-memory', '-O3', '-ffp-contract=off', '-nostdlib', '-fvisibility=hidden', '-Wl,--no-entry', '-Wl,--export-dynamic', '-Wl,--import-memory', '-Wl,-z,stack-size=8192', '-Wl,--global-base=16384', '-Wl,--strip-all', '-o', out, from], { stdio: 'inherit' });
const code = fs.readFileSync(out); fs.rmSync(out);
const sum = require('node:crypto').createHash('sha256').update(fs.readFileSync(from, 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 16);
const lines = code.toString('base64').match(/.{1,160}/g).map((l) => `  '${l}',`).join('\n');
fs.writeFileSync(path.join(__dirname, '../../app/lib/backdrops/cyclical/web-kernel.ts'), `/**\n * THE WEB IN DEPTH, the kernel of its picture (${code.length} bytes). MADE, not written: from \`scripts/web-kernel/kernel.c\` by \`node scripts/web-kernel/build.cjs\`.\n * What it does is \`web-paint.ts\`'s own \`lay\` and \`ink\`, four sums at a time.\n */\nexport const KERNEL_OF = '${sum}';\nexport const KERNEL = [\n${lines}\n].join('');\n`);
console.log(`${code.length} bytes`);
